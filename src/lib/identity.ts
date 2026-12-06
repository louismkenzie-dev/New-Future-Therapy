/* Pronouns, gender and sexual orientation: the choices a member can pick
   from on their account (website and app), and how the answers are
   described to Reflections.

   Every answer is optional, and each list has "Prefer to self-describe"
   and "Prefer not to say". Pronouns live on profiles.pronouns (a partner
   can see them, as before). Gender and sexual orientation live in
   member_identity, which only the member can read: sexual orientation is
   special category data under UK GDPR, so it is kept only with the
   member's explicit consent (consented_at, consent_version) and they can
   remove it at any time. The app's types import from here, so keep this
   file free of server-only imports. */

export interface IdentityOption {
  value: string;
  label: string;
}

/** Stored as the pronouns themselves, so a free-text entry from before the
   pick-list still shows as written. */
export const PRONOUN_OPTIONS: IdentityOption[] = [
  { value: "she/her", label: "she/her" },
  { value: "he/him", label: "he/him" },
  { value: "they/them", label: "they/them" },
  { value: "she/they", label: "she/they" },
  { value: "he/they", label: "he/they" },
  { value: "any pronouns", label: "Any pronouns" },
  { value: "use my name", label: "No pronouns, use my name" },
];

export const GENDER_OPTIONS: IdentityOption[] = [
  { value: "woman", label: "Woman" },
  { value: "man", label: "Man" },
  { value: "non-binary", label: "Non-binary" },
  { value: "genderfluid", label: "Genderfluid" },
  { value: "agender", label: "Agender" },
];

export const ORIENTATION_OPTIONS: IdentityOption[] = [
  { value: "straight", label: "Straight or heterosexual" },
  { value: "gay", label: "Gay" },
  { value: "lesbian", label: "Lesbian" },
  { value: "bisexual", label: "Bisexual" },
  { value: "pansexual", label: "Pansexual" },
  { value: "queer", label: "Queer" },
  { value: "asexual", label: "Asexual or on the ace spectrum" },
  { value: "questioning", label: "Questioning or not sure" },
];

export const SELF_DESCRIBE = "self-describe";
export const PREFER_NOT = "prefer-not-to-say";

export const SELF_DESCRIBE_LABEL = "Prefer to self-describe";
export const PREFER_NOT_LABEL = "Prefer not to say";

/** The longest self-described answer kept. */
export const IDENTITY_TEXT_MAX = 50;

/** Bump when the consent wording below changes, so we know which wording
   each member agreed to. */
export const IDENTITY_CONSENT_VERSION = "2026-12-06";

export const IDENTITY_CONSENT_TEXT =
  "I agree to NewFuture Therapy keeping my gender and sexual orientation so that the programme and Reflections can speak to me as I am. I understand that only I can see these answers, that they are never shared with my partner, and that I can change or remove them at any time.";

export const IDENTITY_PRIVACY_NOTE =
  "These questions are entirely optional. Sharing them helps us avoid assumptions, for example about who your partner is. Only you can see your answers. They are never shown to your partner, and you can remove them whenever you like.";

/** What a member has chosen. "" means not answered. */
export interface IdentityAnswers {
  gender: string;
  genderDescription: string;
  orientation: string;
  orientationDescription: string;
}

export const EMPTY_IDENTITY: IdentityAnswers = {
  gender: "",
  genderDescription: "",
  orientation: "",
  orientationDescription: "",
};

const known = (options: IdentityOption[], value: string) =>
  value === SELF_DESCRIBE || value === PREFER_NOT || options.some((o) => o.value === value);

/** Keeps only choices from the lists; self-description only with
   "Prefer to self-describe". Returns null if anything is not allowed. */
export function cleanIdentity(input: Partial<Record<keyof IdentityAnswers, unknown>>): IdentityAnswers | null {
  const text = (v: unknown) =>
    (typeof v === "string" ? v : "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, IDENTITY_TEXT_MAX);
  const gender = text(input.gender);
  const orientation = text(input.orientation);
  if (gender && !known(GENDER_OPTIONS, gender)) return null;
  if (orientation && !known(ORIENTATION_OPTIONS, orientation)) return null;
  const genderDescription = gender === SELF_DESCRIBE ? text(input.genderDescription) : "";
  const orientationDescription = orientation === SELF_DESCRIBE ? text(input.orientationDescription) : "";
  if (gender === SELF_DESCRIBE && !genderDescription) return null;
  if (orientation === SELF_DESCRIBE && !orientationDescription) return null;
  return { gender, genderDescription, orientation, orientationDescription };
}

/** True when an answer says something about the person (not blank and not
   "Prefer not to say"), so consent is needed to keep it. */
export function sharesSomething(a: IdentityAnswers): boolean {
  return [a.gender, a.orientation].some((v) => v && v !== PREFER_NOT);
}

function describe(options: IdentityOption[], value: string, description: string): string | null {
  if (!value || value === PREFER_NOT) return null;
  if (value === SELF_DESCRIBE) return description || null;
  return options.find((o) => o.value === value)?.label ?? null;
}

/** Pronouns as they should be used, or null when the member has not said
   (or prefers not to). */
export function pronounsToUse(pronouns: string | null | undefined): string | null {
  const p = (pronouns ?? "").trim();
  if (!p || p.toLowerCase() === "prefer not to say") return null;
  return p;
}

/** A few plain sentences for Reflections, only from what the member chose
   to share. Null when there is nothing to say. */
export function describeForReflections(pronouns: string | null | undefined, a: IdentityAnswers | null): string | null {
  const lines: string[] = [];
  const p = pronounsToUse(pronouns);
  if (p === "use my name") lines.push("They prefer not to be referred to with pronouns: use their name.");
  else if (p) lines.push(`Their pronouns are ${p}.`);
  if (a) {
    const gender = describe(GENDER_OPTIONS, a.gender, a.genderDescription);
    const orientation = describe(ORIENTATION_OPTIONS, a.orientation, a.orientationDescription);
    if (gender) lines.push(`They describe their gender as: ${gender}.`);
    if (orientation) lines.push(`They describe their sexual orientation as: ${orientation}.`);
    if (gender || orientation) {
      lines.push(
        "They chose to share this so you do not make wrong assumptions, for example about who their partner is. Do not bring it up unless they do, do not assume their partner's gender from it, and never treat it as a problem to explore."
      );
    }
  }
  return lines.length ? lines.join(" ") : null;
}
