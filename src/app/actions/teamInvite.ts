"use server";

import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { activateTeamInvite, findTeamInvite } from "@/lib/teamAuth";
import { LIMITS, TOO_MANY, rateLimitByIp } from "@/lib/rateLimit";
import { MAX } from "@/lib/limits";
import type { AuthFormState } from "@/app/actions/auth";

const TEAM_PASSWORD_MIN = 12;

/* Accept a team invitation: choose a password, switch team access on,
   sign in and go straight to the team area. */
export async function acceptTeamInvite(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!(await rateLimitByIp(LIMITS.inviteAccept))) return { status: "error", message: TOO_MANY };
  const token = formData.get("token")?.toString() ?? "";
  const password = (formData.get("password")?.toString() ?? "").slice(0, MAX.password);

  if (password.length < TEAM_PASSWORD_MIN) {
    return {
      status: "error",
      message: `Team accounts need a password of at least ${TEAM_PASSWORD_MIN} characters. A short phrase works well.`,
    };
  }

  const invite = await findTeamInvite(token);
  if (!invite) {
    return {
      status: "error",
      message: "This invitation has expired or has already been used. Please ask the team for a fresh one.",
    };
  }

  const problem = await activateTeamInvite(invite, password);
  if (problem) {
    console.error("Team invite acceptance failed:", problem);
    return {
      status: "error",
      message: "That password could not be saved. Please try a different one.",
    };
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.signInWithPassword({ email: invite.email, password });
  if (error) redirect("/login?next=/admin");
  redirect("/admin");
}
