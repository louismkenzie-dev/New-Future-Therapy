import "server-only";
import { timingSafeEqual } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase";

/* The private pricing questionnaire lives at /pricing-questions/<key>.
   The key and the addresses its answers go to are kept outside the
   repository (which is public): environment variables first, then the
   service-role-only site_settings table (pricing_form_key,
   pricing_form_emails). With no key set, every link is a plain 404. */

const KEY_PATTERN = /^[A-Za-z0-9_-]{12,64}$/;

async function getSetting(key: string): Promise<string | null> {
  try {
    const { data } = await supabaseAdmin().from("site_settings").select("value").eq("key", key).maybeSingle();
    return data?.value ?? null;
  } catch (error) {
    console.error("Pricing form setting unavailable:", error);
    return null;
  }
}

export async function isValidPricingKey(candidate: string): Promise<boolean> {
  if (!KEY_PATTERN.test(candidate)) return false;
  const key = process.env.PRICING_FORM_KEY || (await getSetting("pricing_form_key"));
  if (!key || !KEY_PATTERN.test(key) || key.length !== candidate.length) return false;
  return timingSafeEqual(Buffer.from(key), Buffer.from(candidate));
}

/** Where answers are emailed. Empty means "send to the owners". */
export async function pricingFormRecipients(): Promise<string[]> {
  const raw = process.env.PRICING_FORM_EMAILS || (await getSetting("pricing_form_emails")) || "";
  return raw
    .split(",")
    .map((a) => a.trim())
    .filter(Boolean);
}
