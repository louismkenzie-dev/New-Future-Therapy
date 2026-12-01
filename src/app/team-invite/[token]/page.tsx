import type { Metadata } from "next";
import AuthCard from "@/components/auth/AuthCard";
import TeamInviteForm from "@/components/auth/TeamInviteForm";
import { findTeamInvite } from "@/lib/teamAuth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your Team Account",
  robots: { index: false, follow: false },
};

export default async function TeamInvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invite = await findTeamInvite(token);

  if (!invite) {
    return (
      <AuthCard
        eyebrow="Team Area"
        title="This Link Has Expired"
        lede="Team invitations work for seven days and can only be used once. If you have already chosen your password, simply sign in. Otherwise, please ask the team for a fresh invitation."
        footer={{ text: "Already set up?", linkLabel: "Sign in", href: "/login?next=/admin" }}
      >
        <div />
      </AuthCard>
    );
  }

  const firstName = invite.name.split(" ")[0];
  return (
    <AuthCard
      eyebrow="Team Area"
      title={firstName ? `Welcome, ${firstName}` : "Welcome to the Team"}
      lede={`${invite.invitedBy ?? "The team"} has set up your own NewFuture Therapy team account. Choose a password and we will take you straight to the team area.`}
      footer={{ text: "Already set up?", linkLabel: "Sign in", href: "/login?next=/admin" }}
    >
      <TeamInviteForm token={token} email={invite.email} />
    </AuthCard>
  );
}
