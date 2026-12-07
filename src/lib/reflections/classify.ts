import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import { SAFETY_SYSTEM, parseSafetyReply, type SafetyTier } from "@/lib/reflections/safety";

/* The website's safety check, shared by NewFuture Reflections (earlier
   website conversations) and Take a Closer Look. Every message a member
   sends to an AI on the website or through /api/app is screened here first.

   Three-way tier on the raw inbound message only, so the classification can
   never be reframed by conversation context. Recall-first: a false positive
   costs one gentle support screen.

   Fail safe: "unchecked" means the check could not run or gave no clear
   answer (an API error, a timeout, a refusal, an unexpected word). Callers
   then decline to reply, so no message ever reaches a chat model without
   being screened. */

export const SAFETY_MODEL = "claude-haiku-4-5";

export async function classifySafety(client: Anthropic, message: string): Promise<SafetyTier> {
  try {
    const result = await client.messages.create(
      {
        model: SAFETY_MODEL,
        max_tokens: 8,
        system: SAFETY_SYSTEM,
        messages: [{ role: "user", content: message }],
      },
      // Short and retried, so a slow moment does not eat the reply's time.
      { timeout: 15_000, maxRetries: 2 }
    );
    const text = result.content.map((block) => (block.type === "text" ? block.text : "")).join("");
    return parseSafetyReply(result.stop_reason, text);
  } catch (error) {
    console.error("Safety check failed:", error);
    return "unchecked";
  }
}
