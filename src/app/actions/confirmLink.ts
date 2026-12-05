"use server";

import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safeRedirect";
import { isLinkType } from "@/lib/auth/linkTypes";

export interface ConfirmLinkState {
  status: "idle" | "error";
  message?: string;
}

/* Spend the one-time token from an auth email. This only ever runs when the
   person presses the button on /auth/confirm, never on the page load itself,
   so email link scanners (Outlook Safe Links, Defender, Mimecast and others
   open every link before the person does) cannot use the token up. */
export async function confirmEmailLink(_prev: ConfirmLinkState, formData: FormData): Promise<ConfirmLinkState> {
  const tokenHash = formData.get("token_hash")?.toString() ?? "";
  const type = formData.get("type")?.toString() ?? "";
  const next = safeNext(formData.get("next")?.toString(), type === "recovery" ? "/reset-password" : "/learn");

  if (!tokenHash || !isLinkType(type)) {
    return { status: "error", message: "This link is incomplete. Please request a new one." };
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error) {
    return {
      status: "error",
      message:
        type === "recovery"
          ? "That link has expired or has already been used. Please request a new one below."
          : "That link has expired or has already been used. Please sign in, or request a new link.",
    };
  }
  redirect(next);
}
