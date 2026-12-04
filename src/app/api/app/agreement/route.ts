import { supabaseAdmin } from "@/lib/supabase";
import { hasAcceptedAgreement } from "@/lib/dal/agreement";
import {
  AGREEMENT_CONFIRMATIONS,
  AGREEMENT_SECTIONS,
  AGREEMENT_UPDATED,
  AGREEMENT_VERSION,
} from "@/lib/content/participationAgreement";
import { getAppMember, json, UNAUTHORISED } from "@/lib/app/auth";
import type { AppAgreement } from "@/lib/app/types";

export const dynamic = "force-dynamic";

/* The Couples Participation Agreement for the app: the same wording the
   website shows at /learn/agreement, and whether this member has accepted
   the current version. */
export async function GET(request: Request) {
  const member = await getAppMember(request);
  if (!member) return UNAUTHORISED();

  const body: AppAgreement = {
    version: AGREEMENT_VERSION,
    updated: AGREEMENT_UPDATED,
    sections: AGREEMENT_SECTIONS,
    confirmations: AGREEMENT_CONFIRMATIONS,
    acceptedAt: await hasAcceptedAgreement(member.id),
    memberName: member.displayName,
  };
  return json(body);
}

/* Records acceptance exactly as the website's form does: the version and
   today's date on the member's own profile. The app sends back the version
   it showed, so nobody accepts wording they have not been shown. */
export async function POST(request: Request) {
  const member = await getAppMember(request);
  if (!member) return UNAUTHORISED();

  let input: { agree?: unknown; version?: unknown };
  try {
    input = await request.json();
  } catch {
    return json({ error: "bad-request" }, 400);
  }
  if (input.agree !== true) return json({ error: "bad-request" }, 400);
  if (input.version !== AGREEMENT_VERSION) return json({ error: "agreement-changed" }, 409);

  const acceptedAt = new Date().toISOString();
  const { error } = await supabaseAdmin()
    .from("profiles")
    .update({ agreement_version: AGREEMENT_VERSION, agreement_accepted_at: acceptedAt })
    .eq("id", member.id);
  if (error) {
    console.error("App agreement save failed:", error);
    return json({ error: "save-failed" }, 500);
  }
  return json({ ok: true, acceptedAt });
}
