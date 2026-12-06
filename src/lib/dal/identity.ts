import type { SupabaseClient } from "@supabase/supabase-js";
import {
  EMPTY_IDENTITY,
  IDENTITY_CONSENT_VERSION,
  sharesSomething,
  type IdentityAnswers,
} from "@/lib/identity";

/* member_identity: gender and sexual orientation, read and written with
   the member's own client so row-level security keeps it theirs alone.
   Until the migration is applied the table is missing; then `available`
   is false and the website and app hide the section. */

export interface IdentityState {
  available: boolean;
  answers: IdentityAnswers;
  consentedAt: string | null;
}

export async function getIdentity(supabase: SupabaseClient, userId: string): Promise<IdentityState> {
  const { data, error } = await supabase
    .from("member_identity")
    .select("gender, gender_description, orientation, orientation_description, consented_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) {
    if (error.code !== "42P01" && error.code !== "PGRST205") console.error("Identity read failed:", error);
    return { available: false, answers: EMPTY_IDENTITY, consentedAt: null };
  }
  return {
    available: true,
    answers: data
      ? {
          gender: data.gender ?? "",
          genderDescription: data.gender_description ?? "",
          orientation: data.orientation ?? "",
          orientationDescription: data.orientation_description ?? "",
        }
      : EMPTY_IDENTITY,
    consentedAt: (data?.consented_at as string | null | undefined) ?? null,
  };
}

export type SaveIdentityResult = { ok: true; message: string } | { ok: false; message: string };

/** Saves the answers. Anything that says something about the person needs
   the consent box ticked; all blank deletes the row. */
export async function saveIdentity(
  supabase: SupabaseClient,
  userId: string,
  answers: IdentityAnswers,
  consent: boolean
): Promise<SaveIdentityResult> {
  const blank = !answers.gender && !answers.orientation;
  if (blank) return removeIdentity(supabase, userId);
  const needsConsent = sharesSomething(answers);
  if (needsConsent && !consent) {
    return { ok: false, message: "Please tick the box to agree before we keep these answers." };
  }
  const { error } = await supabase.from("member_identity").upsert({
    user_id: userId,
    gender: answers.gender || null,
    gender_description: answers.genderDescription || null,
    orientation: answers.orientation || null,
    orientation_description: answers.orientationDescription || null,
    consented_at: needsConsent ? new Date().toISOString() : null,
    consent_version: needsConsent ? IDENTITY_CONSENT_VERSION : null,
    updated_at: new Date().toISOString(),
  });
  if (error) {
    console.error("Identity save failed:", error);
    return { ok: false, message: "Something went wrong saving your answers. Please try again." };
  }
  return { ok: true, message: "Your answers have been saved. Only you can see them." };
}

export async function removeIdentity(supabase: SupabaseClient, userId: string): Promise<SaveIdentityResult> {
  const { error } = await supabase.from("member_identity").delete().eq("user_id", userId);
  if (error) {
    console.error("Identity remove failed:", error);
    return { ok: false, message: "Something went wrong removing your answers. Please try again." };
  }
  return { ok: true, message: "Your answers have been removed." };
}
