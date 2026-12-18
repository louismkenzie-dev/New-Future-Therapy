import type { Metadata } from "next";
import AuthCard from "@/components/auth/AuthCard";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false },
};

export default function ResetPasswordPage() {
  return (
    <AuthCard
      eyebrow="Almost there"
      title="Choose a new password"
      lede="Pick a new password for your account. You will stay signed in once it is saved."
    >
      <ResetPasswordForm />
    </AuthCard>
  );
}
