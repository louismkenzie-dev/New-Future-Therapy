import { createClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabase";
import { MAX } from "@/lib/limits";
import { LIMITS, TOO_MANY, rateLimit } from "@/lib/rateLimit";
import { unlinkFor } from "@/lib/couples/linking";
import { getAppMember, json, UNAUTHORISED } from "@/lib/app/auth";

export const dynamic = "force-dynamic";

/* Delete my account, from the iOS app (App Store guideline 5.1.1(v)).

   The member types their password again, which is checked here with
   Supabase before anything changes. Then any partner link is ended and the
   sign-in account is deleted. Every table that holds the member's data
   references their profile (and the profile references auth.users) with
   ON DELETE CASCADE, so progress, answers, journal entries, check-ins,
   devices, settings and the profile itself go with it. A couple the member
   owned is deleted too, so a partner whose access came through them loses
   it; the app says so before they confirm.

   Card payments stay on record with Stripe, which keeps them as the law
   requires; nothing here touches Stripe.

   Team accounts are refused: a team member's account also runs the admin
   area, so it is closed by hand instead. */

export async function POST(request: Request) {
  const member = await getAppMember(request);
  if (!member) return UNAUTHORISED();

  let input: { password?: unknown };
  try {
    input = await request.json();
  } catch {
    return json({ error: "bad-request" }, 400);
  }
  const fail = (message: string, status = 400) => json({ error: "invalid", message }, status);

  const password = (typeof input.password === "string" ? input.password : "").slice(0, MAX.password);
  if (!password) return fail("Please enter your password to confirm.");
  if (!(await rateLimit(LIMITS.passwordReset, `delete:${member.id}`))) return fail(TOO_MANY, 429);

  // Check the password with Supabase, as a fresh sign-in that is not kept.
  const check = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: signIn, error: signInError } = await check.auth.signInWithPassword({ email: member.email, password });
  if (signInError || signIn.user?.id !== member.id) {
    return fail("That password is not right. Please try again.", 403);
  }
  await check.auth.signOut({ scope: "local" }).catch(() => undefined);

  const admin = supabaseAdmin();
  const { data: team } = await admin.from("team_members").select("user_id").eq("user_id", member.id).maybeSingle();
  if (team) {
    return fail(
      "This account is also a team account, so it cannot be deleted from the app. Please contact us and we will close it for you.",
      409
    );
  }

  try {
    await unlinkFor(member.id);
  } catch (error) {
    console.error("Account deletion: unlink failed:", error);
  }

  const { error } = await admin.auth.admin.deleteUser(member.id);
  if (error) {
    console.error("Account deletion failed:", error);
    return fail("Something went wrong deleting your account. Please try again, or contact us and we will do it for you.", 500);
  }

  return json({ message: "Your account and everything in it have been deleted." });
}
