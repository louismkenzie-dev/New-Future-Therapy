import { after } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { sendEmailTo } from "@/lib/email";
import { passwordChangedEmail } from "@/lib/emails/templates";
import { MAX, clean } from "@/lib/limits";
import { LIMITS, TOO_MANY, rateLimit } from "@/lib/rateLimit";
import { siteUrl } from "@/lib/siteUrl";
import { getCoupleState } from "@/lib/dal/couples";
import { getEntitlement, type Entitlement } from "@/lib/dal/entitlement";
import { acceptInviteFor, createInviteFor, unlinkFor } from "@/lib/couples/linking";
import { runAsMember } from "@/lib/supabase/server";
import { getAppMember, json, UNAUTHORISED, type AppMember } from "@/lib/app/auth";
import type { AppAccount, AppAccountRequest, AppAccountResult } from "@/lib/app/types";
import { getIdentity, removeIdentity, saveIdentity } from "@/lib/dal/identity";
import {
  GENDER_OPTIONS,
  IDENTITY_CONSENT_TEXT,
  IDENTITY_PRIVACY_NOTE,
  ORIENTATION_OPTIONS,
  PREFER_NOT_LABEL,
  PRONOUN_OPTIONS,
  SELF_DESCRIBE,
  SELF_DESCRIBE_LABEL,
  PREFER_NOT,
  cleanIdentity,
  describeForReflections,
} from "@/lib/identity";

export const dynamic = "force-dynamic";

/* The member's account for the app: who they are, what they have, and who
   they are linked with. The same rules as the website's account page. No
   prices and nothing to buy: the app is sign-in only. */

function planLabel(entitlement: Entitlement): string {
  if (!entitlement.active) return "No programme yet";
  if (entitlement.source === "complimentary") return "Complimentary access";
  if (entitlement.source === "partner") return "Joint Couples, through your partner";
  if (entitlement.source === "purchase") {
    return entitlement.modules === "all"
      ? "The full programme"
      : `${entitlement.modules.length} ${entitlement.modules.length === 1 ? "module" : "modules"} and the Introduction`;
  }
  return entitlement.plan === "couples" ? "Joint couples" : "Individual";
}

async function loadAccount(member: AppMember): Promise<AppAccount> {
  const [{ data: profile }, entitlement, couple, identity] = await Promise.all([
    member.supabase.from("profiles").select("display_name, pronouns").eq("id", member.id).maybeSingle(),
    getEntitlement(member.id, member.complimentaryAccess),
    runAsMember(member.supabase, () => getCoupleState(member.id)),
    getIdentity(member.supabase, member.id),
  ]);
  const pronouns = (profile?.pronouns as string | null | undefined) ?? "";
  return {
    displayName: (profile?.display_name as string | undefined) ?? member.displayName,
    pronouns,
    identity: identity.available ? { answers: identity.answers, consentedAt: identity.consentedAt } : null,
    choices: {
      pronouns: PRONOUN_OPTIONS,
      gender: GENDER_OPTIONS,
      orientation: ORIENTATION_OPTIONS,
      selfDescribe: { value: SELF_DESCRIBE, label: SELF_DESCRIBE_LABEL },
      preferNot: { value: PREFER_NOT, label: PREFER_NOT_LABEL },
      consentText: IDENTITY_CONSENT_TEXT,
      privacyNote: IDENTITY_PRIVACY_NOTE,
    },
    reflectionsNote: describeForReflections(pronouns, identity.available ? identity.answers : null),
    email: member.email,
    plan: planLabel(entitlement),
    canInvitePartner: entitlement.canInvitePartner,
    couple:
      couple && couple.status !== "unlinked"
        ? { status: couple.status, isOwner: couple.isOwner, partnerName: couple.partnerName }
        : null,
  };
}

function ukTime(date = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Europe/London",
  })
    .format(date)
    .replace(", ", " at ");
}

export async function GET(request: Request) {
  const member = await getAppMember(request);
  if (!member) return UNAUTHORISED();
  return json(await loadAccount(member));
}

export async function POST(request: Request) {
  const member = await getAppMember(request);
  if (!member) return UNAUTHORISED();

  let input: Partial<AppAccountRequest> & Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return json({ error: "bad-request" }, 400);
  }
  const fail = (message: string, status = 400) => json({ error: "invalid", message }, status);
  const text = (value: unknown, max: number) => clean(typeof value === "string" ? value : "", max);

  let message: string;
  let inviteUrl: string | undefined;

  switch (input.action) {
    case "profile": {
      const name = text(input.name, MAX.name);
      const pronouns = text(input.pronouns, MAX.pronouns);
      if (!name) return fail("Please enter your name.");
      const { error } = await member.supabase
        .from("profiles")
        .update({ display_name: name, pronouns: pronouns || null })
        .eq("id", member.id);
      if (error) {
        console.error("App profile update failed:", error);
        return fail("Something went wrong saving your details. Please try again.", 500);
      }
      message = "Your details have been saved.";
      break;
    }

    case "identity": {
      const answers = cleanIdentity(input);
      if (!answers) return fail("Please choose from the list, or describe it in your own words.");
      const result = await saveIdentity(member.supabase, member.id, answers, input.consent === true);
      if (!result.ok) return fail(result.message);
      message = result.message;
      break;
    }

    case "identity-remove": {
      const result = await removeIdentity(member.supabase, member.id);
      if (!result.ok) return fail(result.message, 500);
      message = result.message;
      break;
    }

    case "password": {
      const password = (typeof input.password === "string" ? input.password : "").slice(0, MAX.password);
      if (password.length < 8) return fail("Please choose a password of at least eight characters.");
      if (!(await rateLimit(LIMITS.passwordReset, member.id))) return fail(TOO_MANY, 429);
      const { error } = await supabaseAdmin().auth.admin.updateUserById(member.id, { password });
      if (error) {
        console.error("App password update failed:", error);
        return fail("Something went wrong updating your password. Please try again.", 500);
      }
      if (member.email) {
        const to = member.email;
        after(() => sendEmailTo(to, passwordChangedEmail({ site: siteUrl(), when: ukTime() })));
      }
      message = "Your password has been changed.";
      break;
    }

    case "invite": {
      if (!(await rateLimit(LIMITS.invite, member.id))) return fail(TOO_MANY, 429);
      const result = await createInviteFor(member.id, member.complimentaryAccess);
      if (result.status === "error") {
        // The website's wording points at billing; the app has none.
        return fail(
          result.message?.includes("Joint Couples plan")
            ? "Partner invitations are not part of your programme at the moment."
            : (result.message ?? "Something went wrong creating your invitation. Please try again.")
        );
      }
      message = result.message ?? "";
      inviteUrl = result.inviteUrl;
      break;
    }

    case "accept": {
      if (!(await rateLimit(LIMITS.inviteAccept, member.id))) return fail(TOO_MANY, 429);
      // Accept the whole link as well as the code at the end of it.
      const raw = text(input.token, 2000);
      const token = clean(raw.split("/invite/").pop()?.split(/[?#\s]/)[0] ?? "", MAX.shortText);
      if (!token) return fail("Please paste the invitation link your partner sent you.");
      const result = await acceptInviteFor(member.id, token);
      if (result.status === "error") return fail(result.message ?? "This invitation could not be accepted.");
      message = "Your accounts are now linked.";
      break;
    }

    case "unlink": {
      await unlinkFor(member.id);
      message = "Your accounts are no longer linked. Everything you each wrote is safe and private.";
      break;
    }

    default:
      return json({ error: "bad-request" }, 400);
  }

  const body: AppAccountResult = { message, inviteUrl, account: await loadAccount(member) };
  return json(body);
}
