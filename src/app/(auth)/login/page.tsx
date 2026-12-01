import type { Metadata } from "next";
import AuthCard from "@/components/auth/AuthCard";
import { safeNext as safeRedirectPath } from "@/lib/safeRedirect";
import LoginForm from "@/components/auth/LoginForm";
import { SIGNUPS_OPEN } from "@/lib/launch";

export const metadata: Metadata = {
  title: "Sign In",
  robots: { index: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  // Empty when no destination was asked for: the sign-in action then sends
  // team members to the team area and everyone else to the course.
  const safeNext = safeRedirectPath(next, "");

  return (
    <AuthCard
      eyebrow="Welcome Back"
      title="Sign In"
      lede={
        safeNext.startsWith("/admin")
          ? "Sign in with your own team account and we will take you straight to the team area."
          : undefined
      }
      footer={
        SIGNUPS_OPEN
          ? {
              text: "New to the course?",
              linkLabel: "Create an account",
              href: `/signup?next=${encodeURIComponent(safeNext || "/learn")}`,
            }
          : {
              text: "Sign-ups open soon.",
              linkLabel: "Get in touch",
              href: "/contact",
            }
      }
    >
      <LoginForm next={safeNext} linkError={error === "link"} />
    </AuthCard>
  );
}
