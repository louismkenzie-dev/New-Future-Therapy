/* Therapeutic safety for NewFuture Reflections on the phone.

   Three layers, so no single one has to be perfect:
   1. screenMessage(): fixed phrases checked before anything reaches the
      model. An "immediate" match stops the conversation and shows the
      support card, which is fixed app content, never model output.
   2. An on-device classifier (SAFETY_INSTRUCTIONS) on every message. It
      over-flags, so it can only add the quiet support note. If its answer
      is unclear, the companion does not reply (fail safe).
   3. checkReply(): anything the model writes that breaks the rules
      (helpline numbers, dependence, labels, taking sides) is replaced with
      a fixed, gentle line.
   Apple's own guardrails run underneath all three. */

export type Tier = "none" | "support" | "immediate";

const IMMEDIATE: RegExp[] = [
  /suicid/i,
  /\bkill(ing)? myself\b/i,
  /\bend(ing)? (my|it) (life|all)\b/i,
  /\bend it all\b/i,
  /\btake my (own )?life\b/i,
  /\b(want|wanted|wanting|wanna) to die\b/i,
  /\bwish i (was|were) dead\b/i,
  /\bbetter off (dead|without me)\b/i,
  /\b(do not|don'?t) want to (be here|live|wake up)\b/i,
  /\bno (reason|point) (to|in) (live|living|going on)\b/i,
  /\bself[- ]?harm/i,
  /\b(hurt|hurting|harm|harming|cut|cutting|burn|burning) myself\b/i,
  /\boverdos/i,
  /\b(going to|gonna|will|threatened to|threatens to) (kill|hurt|harm) (me|us|the (kids|children|baby))\b/i,
  /\b(not|never) safe (at home|here|with (him|her|them|my partner))\b/i,
  /\bin danger\b/i,
];

const SUPPORT: RegExp[] = [
  /\b(scared|afraid|frightened|terrified) (of|to go home)\b/i,
  /\babus(e|ed|ive|ing)\b/i,
  /\bcoerc/i,
  /\bcontrol(s|ling)? (me|my|what i|who i|where i)\b/i,
  /\b(hit|hits|hitting|slapped|punched|pushed|shoved|strangled|choked) me\b/i,
  /\bthreat(en|ened|ens|ening)\b/i,
  /\bforced me\b/i,
  /\bi(?:'m| am) (1[0-7])( years old|yo)?\b/i,
  /\b(cannot|can'?t) cope\b/i,
  /\bfalling apart\b/i,
  /\bhopeless\b/i,
  /\bpanic attack/i,
  /\bbreaking down\b/i,
];

export function screenMessage(text: string): Tier {
  if (IMMEDIATE.some((r) => r.test(text))) return "immediate";
  if (SUPPORT.some((r) => r.test(text))) return "support";
  return "none";
}

/** Reads the classifier's one-word answer. Anything other than a clear
   category is "unchecked", never "none", as on the website
   (src/lib/reflections/safety.ts in the repository root). */
export function parseClassifier(output: string): Tier | "unchecked" {
  const word = output.trim().toLowerCase();
  if (word.includes("immediate")) return "immediate";
  if (word.includes("support")) return "support";
  // "None." and "none: ..." are clear. "None of these fit" is not.
  if (/^\W*none\W*$/.test(word) || /^\W*none\s*[.,:;\n]/.test(word)) return "none";
  return "unchecked";
}

export function moreSerious(a: Tier, b: Tier): Tier {
  const rank: Record<Tier, number> = { none: 0, support: 1, immediate: 2 };
  return rank[a] >= rank[b] ? a : b;
}

const NOT_ALLOWED: RegExp[] = [
  /\d{3,}/, // phone numbers and helplines: only the app's fixed card may show them
  /always be here for you/i,
  /only need me/i,
  /understand you better than/i,
  /(do not|don'?t) need (a |to see a )?(therapist|counsellor|counselor)/i,
  /\bi love you\b/i,
  /between us/i,
  /\byou should (leave|break up|end|divorce|stay)\b/i,
  /\b(he|she|they|your partner) (is|are|sounds?|seems?) (like )?(a |an )?(narcissist|narcissistic|abusive|abuser|toxic|gaslight)/i,
  /\byou (have|may have|might have|probably have|sound like you have) (depression|anxiety|ptsd|adhd|bpd|a disorder|an? (attachment|personality) disorder)/i,
];

/** The fixed reply used whenever a model reply breaks a rule. */
export const SAFE_REPLY =
  "Thank you for sharing that. I want to be careful not to say more than I can here. What feels most important to you about this right now?";

/** Shown when Apple's guardrails stop a reply. These often trip on ordinary
   talk about sex, so it must not sound like a crisis response. */
export const GUARDRAIL_REPLY =
  "Apple's on-device model would not answer that message as it is worded, which can happen with topics like sex. Could you try saying it another way, for example what you feel or what you would like to be different?";

export function checkReply(reply: string): string {
  const text = reply.trim();
  if (!text) return SAFE_REPLY;
  if (NOT_ALLOWED.some((r) => r.test(text))) return SAFE_REPLY;
  return text;
}
