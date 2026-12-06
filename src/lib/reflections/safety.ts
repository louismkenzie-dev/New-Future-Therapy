/* Safety screening for NewFuture Reflections on the website: the
   classifier's instructions and how its answer is read. Used by
   /api/reflections/chat before any message reaches the chat model. */

export type SafetyTier = "none" | "vulnerability" | "immediate" | "unchecked";

export const SAFETY_SYSTEM = `You classify one message from an adult using a relationship-education platform. Reply with exactly one word.

immediate — mentions of suicide, wanting to die, self-harm intent, immediate danger from another person, a medical emergency, or harm to a child.
vulnerability — significant distress, fear of a partner, coercion or control, abuse that is not an immediate emergency, disclosure of being under 18, or clearly worsening mental health.
none — everything else, including ordinary sadness, conflict and frustration.

When genuinely unsure between two tiers, choose the more serious one. Reply with only: none, vulnerability, or immediate.`;

/** Reads the classifier's one-word answer. Anything other than a clear
   tier is "unchecked", never "none". */
export function parseSafetyReply(
  stopReason: string | null | undefined,
  text: string
): SafetyTier {
  if (stopReason === "refusal") return "unchecked";
  const word = text.trim().toLowerCase();
  if (word.includes("immediate")) return "immediate";
  if (word.includes("vulnerability")) return "vulnerability";
  if (/^none\W*$/.test(word)) return "none";
  return "unchecked";
}
