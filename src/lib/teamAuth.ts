import "server-only";
import { cache } from "react";
import { createHash, randomBytes } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase";
import { createServerSupabase } from "@/lib/supabase/server";

/* Per-person team accounts (see the team_accounts migration).

   One login for everyone: team members sign in on /login with a normal
   Supabase account, and are recognised by an *active* row in
   team_members. That row is only ever written by the server, and only
   becomes active through an emailed single-use link, so a public customer
   account can never reach the team area by itself.

   Team access also expires TEAM_SESSION_HOURS after the password was last
   entered, whatever the browser does: member sessions are long-lived, the
   team area holds client enquiries, so it asks again each working day. */

export const TEAM_INVITE_DAYS = 7;
const TEAM_SESSION_HOURS = 12;

export interface TeamMember {
  id: string;
  email: string;
  name: string;
}

export type TeamState =
  | { kind: "team"; member: TeamMember }
  | { kind: "stale"; member: TeamMember } // team account, but sign-in too old
  | { kind: "member"; email: string } // signed in, not on the team
  | { kind: "signed-out" };

/* Seconds since the password (or another first-factor) was entered, from
   the verified JWT's amr claim. null when the claim is unavailable. */
async function secondsSincePasswordEntry(): Promise<number | null> {
  try {
    const supabase = await createServerSupabase();
    const { data } = await supabase.auth.getClaims();
    const amr = (data?.claims as { amr?: { method: string; timestamp: number }[] } | undefined)?.amr;
    if (!amr?.length) return null;
    const latest = Math.max(...amr.map((a) => a.timestamp ?? 0));
    return latest ? Math.floor(Date.now() / 1000) - latest : null;
  } catch {
    return null;
  }
}

export const getTeamState = cache(async (): Promise<TeamState> => {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser(); // validated with Supabase, not just the cookie
  if (!user) return { kind: "signed-out" };

  const { data: row } = await supabaseAdmin()
    .from("team_members")
    .select("user_id, email, display_name, status")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!row || row.status !== "active") return { kind: "member", email: user.email ?? "" };

  const member = { id: row.user_id as string, email: user.email ?? row.email, name: row.display_name as string };
  const age = await secondsSincePasswordEntry();
  if (age !== null && age > TEAM_SESSION_HOURS * 3600) return { kind: "stale", member };
  return { kind: "team", member };
});

export async function getTeamMember(): Promise<TeamMember | null> {
  const state = await getTeamState();
  return state.kind === "team" ? state.member : null;
}

/* Is this user id an active team member? Used straight after sign-in,
   before the new session cookie is readable. */
export async function isActiveTeamUser(userId: string): Promise<TeamMember | null> {
  const { data } = await supabaseAdmin()
    .from("team_members")
    .select("user_id, email, display_name, status")
    .eq("user_id", userId)
    .maybeSingle();
  if (!data || data.status !== "active") return null;
  return { id: data.user_id, email: data.email, name: data.display_name };
}

/* ---- Invitations ---------------------------------------------------- */

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function issueTeamInvite(userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const admin = supabaseAdmin();
  await admin.from("team_invites").delete().eq("user_id", userId).is("used_at", null);
  const { error } = await admin.from("team_invites").insert({
    user_id: userId,
    token_hash: hashToken(token),
    expires_at: new Date(Date.now() + TEAM_INVITE_DAYS * 86_400_000).toISOString(),
  });
  if (error) throw new Error(error.message);
  return token;
}

export interface TeamInvite {
  id: string;
  userId: string;
  email: string;
  name: string;
  invitedBy: string | null;
}

export async function findTeamInvite(token: string): Promise<TeamInvite | null> {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return null;
  const admin = supabaseAdmin();
  const { data: invite } = await admin
    .from("team_invites")
    .select("id, user_id, expires_at, used_at")
    .eq("token_hash", hashToken(token))
    .maybeSingle();
  if (!invite || invite.used_at || new Date(invite.expires_at) <= new Date()) return null;
  const { data: row } = await admin
    .from("team_members")
    .select("email, display_name, status, invited_by_name")
    .eq("user_id", invite.user_id)
    .maybeSingle();
  if (!row || row.status === "removed") return null;
  return {
    id: invite.id,
    userId: invite.user_id,
    email: row.email,
    name: row.display_name,
    invitedBy: row.invited_by_name,
  };
}

/* Accepting proves inbox ownership: set the password, confirm the address,
   sign the account out everywhere else, and switch team access on. */
export async function activateTeamInvite(invite: TeamInvite, password: string): Promise<string | null> {
  const admin = supabaseAdmin();
  const { error } = await admin.auth.admin.updateUserById(invite.userId, { password, email_confirm: true });
  if (error) return error.message;
  const { error: revokeError } = await admin.rpc("revoke_user_sessions", { target: invite.userId });
  if (revokeError) return revokeError.message;
  const now = new Date().toISOString();
  await admin.from("team_invites").update({ used_at: now }).eq("id", invite.id);
  await admin.from("team_members").update({ status: "active", activated_at: now }).eq("user_id", invite.userId);
  return null;
}
