"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/adminAuth";
import { supabaseAdmin } from "@/lib/supabase";
import { siteUrl } from "@/lib/siteUrl";
import { sendEmailTo } from "@/lib/email";
import { teamInviteEmail } from "@/lib/emails/templates";
import { EMAIL_PATTERN, findUserId } from "@/lib/memberAccounts";
import { TEAM_INVITE_DAYS, getTeamMember, issueTeamInvite } from "@/lib/teamAuth";
import { MAX, clean } from "@/lib/limits";

/* The team area's Team page: invite people to their own team account,
   resend an invitation, or remove someone's team access. Only someone
   already in the team area can do any of this. */

export interface TeamInviteResult {
  status: "idle" | "success" | "error";
  message?: string;
  link?: { name: string; email: string; url: string; emailed: boolean };
}

async function inviterName(): Promise<string> {
  const me = await getTeamMember();
  return me ? me.name.split(/\s+/)[0] : "The NewFuture Therapy team";
}

async function sendInvite(userId: string, name: string, email: string, invitedBy: string) {
  const token = await issueTeamInvite(userId);
  const url = `${siteUrl()}/team-invite/${token}`;
  const emailed = await sendEmailTo(
    email,
    teamInviteEmail({ site: siteUrl(), name, email, invitedBy, url, days: TEAM_INVITE_DAYS })
  );
  return { name, email, url, emailed };
}

export async function inviteTeamMember(_prev: TeamInviteResult, formData: FormData): Promise<TeamInviteResult> {
  if (!(await isAdmin())) redirect("/admin/login");
  const name = clean(formData.get("name"), MAX.name);
  const email = clean(formData.get("email"), MAX.email).toLowerCase();
  if (!name || !EMAIL_PATTERN.test(email)) {
    return { status: "error", message: "Please give a name and a valid email address." };
  }

  try {
    const admin = supabaseAdmin();
    let userId = await findUserId(email);
    if (!userId) {
      const { data, error } = await admin.auth.admin.createUser({
        email,
        email_confirm: true,
        // Never shared: the person chooses their own from the invitation.
        password: randomBytes(24).toString("base64url"),
        user_metadata: { display_name: name },
      });
      if (error || !data.user) throw new Error(error?.message ?? "Could not create the account.");
      userId = data.user.id;
    }

    const { data: existing } = await admin
      .from("team_members")
      .select("status")
      .eq("user_id", userId)
      .maybeSingle();
    if (existing?.status === "active") {
      return { status: "error", message: `${name} already has an active team account.` };
    }

    const invitedBy = await inviterName();
    // A previously removed person starts again as invited: access only
    // returns once they accept the new link.
    const { error } = await admin.from("team_members").upsert({
      user_id: userId,
      email,
      display_name: name,
      status: "invited",
      invited_by_name: invitedBy,
      activated_at: null,
    });
    if (error) throw new Error(error.message);

    const link = await sendInvite(userId, name, email, invitedBy);
    revalidatePath("/admin/team");
    return {
      status: "success",
      message: link.emailed
        ? `Invitation sent to ${email}.`
        : "The account is ready, but the email could not be sent. Copy the link below and send it yourself.",
      link,
    };
  } catch (err) {
    console.error("Team invite failed:", err);
    return { status: "error", message: "Something went wrong creating the invitation. Please try again." };
  }
}

export async function resendTeamInvite(_prev: TeamInviteResult, formData: FormData): Promise<TeamInviteResult> {
  if (!(await isAdmin())) redirect("/admin/login");
  const userId = formData.get("userId")?.toString() ?? "";
  const { data: row } = await supabaseAdmin()
    .from("team_members")
    .select("email, display_name, status")
    .eq("user_id", userId)
    .maybeSingle();
  if (!row || row.status !== "invited") {
    return { status: "error", message: "That invitation is no longer waiting to be accepted." };
  }
  const link = await sendInvite(userId, row.display_name, row.email, await inviterName());
  revalidatePath("/admin/team");
  return {
    status: "success",
    message: link.emailed ? `A fresh invitation has been sent to ${row.email}.` : "Copy the fresh link below and send it yourself.",
    link,
  };
}

export async function removeTeamMember(formData: FormData): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
  const userId = formData.get("userId")?.toString() ?? "";
  const me = await getTeamMember();
  if (!userId || me?.id === userId) return; // nobody removes themselves by accident
  const admin = supabaseAdmin();
  await admin.from("team_members").update({ status: "removed" }).eq("user_id", userId);
  await admin.from("team_invites").delete().eq("user_id", userId).is("used_at", null);
  // Sign them out everywhere so any open team-area tab stops working too.
  await admin.rpc("revoke_user_sessions", { target: userId });
  revalidatePath("/admin/team");
}
