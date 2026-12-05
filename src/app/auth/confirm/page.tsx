import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthCard from "@/components/auth/AuthCard";
import ConfirmLinkForm from "@/components/auth/ConfirmLinkForm";
import { isLinkType } from "@/lib/auth/linkTypes";
import { safeNext } from "@/lib/safeRedirect";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Continue",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/* Landing page for every link in our auth emails (password reset, email
   confirmation, magic link, email change). Loading it does nothing: the
   one-time token is only spent when the person presses the button. Work
   email systems open links before the person does to scan them, and
   spending the token on page load meant the real tap then said the link
   had expired. */
const COPY: Record<string, { eyebrow: string; title: string; lede: string; label: string }> = {
  recovery: {
    eyebrow: "Reset Your Password",
    title: "Choose a New Password",
    lede: "Press the button below to continue. You will then choose your new password and be signed in straight afterwards.",
    label: "Continue to New Password",
  },
  signup: {
    eyebrow: "Almost There",
    title: "Confirm Your Email",
    lede: "Press the button below to confirm your email address and go straight in.",
    label: "Confirm My Email",
  },
  email: {
    eyebrow: "Almost There",
    title: "Confirm Your Email",
    lede: "Press the button below to confirm your email address and go straight in.",
    label: "Confirm My Email",
  },
  magiclink: {
    eyebrow: "Welcome Back",
    title: "Sign In",
    lede: "Press the button below to finish signing in.",
    label: "Sign In",
  },
  email_change: {
    eyebrow: "Your Account",
    title: "Confirm Your New Email",
    lede: "Press the button below to confirm the change to your email address.",
    label: "Confirm New Email",
  },
  invite: {
    eyebrow: "Welcome",
    title: "Accept Your Invitation",
    lede: "Press the button below to continue.",
    label: "Continue",
  },
};

export default async function ConfirmLinkPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string; type?: string; next?: string }>;
}) {
  const { token_hash: tokenHash, type, next } = await searchParams;
  if (!tokenHash || !isLinkType(type)) redirect("/login?error=link");

  const copy = COPY[type] ?? COPY.invite;
  return (
    <AuthCard eyebrow={copy.eyebrow} title={copy.title} lede={copy.lede}>
      <ConfirmLinkForm
        tokenHash={tokenHash}
        type={type}
        next={safeNext(next, type === "recovery" ? "/reset-password" : "/learn")}
        label={copy.label}
      />
    </AuthCard>
  );
}
