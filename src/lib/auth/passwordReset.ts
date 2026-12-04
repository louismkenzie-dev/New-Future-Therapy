import "server-only";
import { supabaseAdmin } from "@/lib/supabase";
import { sendEmailTo } from "@/lib/email";
import { passwordResetEmail } from "@/lib/emails/templates";
import { createServerSupabase } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/siteUrl";

/* Our own branded reset email: generate the recovery link server-side and
   send it through Resend. If email sending is not set up (or fails), fall
   back to Supabase's own mailer so a reset is never lost. Used by the
   website's form and by the app. */
export async function sendPasswordReset(email: string): Promise<void> {
  try {
    const { data, error } = await supabaseAdmin().auth.admin.generateLink({ type: "recovery", email });
    const tokenHash = data?.properties?.hashed_token;
    if (error || !tokenHash) return; // no such account: say nothing either way
    const url = `${siteUrl()}/auth/confirm?token_hash=${encodeURIComponent(tokenHash)}&type=recovery&next=${encodeURIComponent("/reset-password")}`;
    if (await sendEmailTo(email, passwordResetEmail({ site: siteUrl(), url, minutes: 60 }))) return;
  } catch (err) {
    console.error("Branded password reset failed:", err);
  }
  const supabase = await createServerSupabase();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl()}/auth/confirm?next=${encodeURIComponent("/reset-password")}`,
  });
}
