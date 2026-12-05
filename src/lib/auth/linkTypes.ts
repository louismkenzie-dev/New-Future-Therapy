import type { EmailOtpType } from "@supabase/supabase-js";

const TYPES: EmailOtpType[] = ["recovery", "signup", "email", "magiclink", "email_change", "invite"];

export function isLinkType(value: string | null | undefined): value is EmailOtpType {
  return !!value && (TYPES as string[]).includes(value);
}
