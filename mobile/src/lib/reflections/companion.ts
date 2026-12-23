import * as Model from "../../../modules/reflections-model";
import { SAFETY_INSTRUCTIONS } from "./instructions";
import { checkReply, GUARDRAIL_REPLY, moreSerious, parseClassifier, screenMessage, type Tier } from "./safety";

/* One Reflections conversation on Apple's on-device model. Nothing here
   touches the network or storage: the conversation lives in memory and in
   the model session on the phone, and is gone when it is cleared or the
   app closes. */

export interface Turn {
  role: "person" | "companion";
  text: string;
  /** A fixed app message (guardrail or rule check), not model output. */
  fixed?: boolean;
}

export type Outcome =
  | { kind: "reply"; text: string; fixed: boolean; tier: Tier }
  | { kind: "crisis" }
  /** The safety check gave no clear answer, so there is no reply (fail safe). */
  | { kind: "unchecked" };

const REPLY_TEMPERATURE = 0.3;
const REPLY_TOKENS = 180;

let counter = 0;
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`;

/** Layer 2 of the safety checks: the model as a one-word classifier, in a
   fresh session each time. Apple's guardrails often refuse ordinary talk
   about sex and desire, which this programme covers (Sex and Intimacy), so
   a refusal here is not treated as a sign of distress.

   Fail safe: any other error means the check did not run, so it is thrown,
   and an unclear answer comes back as "unchecked". Either way the companion
   does not reply to that message. */
async function classify(message: string): Promise<Tier | "unchecked"> {
  const id = newId("safety");
  try {
    await Model.startSession(id, SAFETY_INSTRUCTIONS);
    return parseClassifier(await Model.respond(id, message, 0, 4));
  } catch (error) {
    if (Model.errorCode(error) === "ERR_GUARDRAIL") return "none";
    throw error;
  } finally {
    void Model.endSession(id);
  }
}

export class Companion {
  private sessionId: string | null = null;
  private readonly instructions: string;
  private lastPerson: string | null = null;
  /** Kept so a fresh session (context full) still knows the entry. */
  private anchor: string | null = null;

  /** The entry the conversation is about, repeated if the session is renewed. */
  setAnchor(text: string) {
    this.anchor = text;
  }

  /** `instructions` from instructions.ts (entryInstructions). */
  constructor(instructions: string) {
    this.instructions = instructions;
  }

  /** Opens the model session early so the first reply comes sooner. */
  async warm(): Promise<void> {
    await this.session();
  }

  private async session(): Promise<string> {
    if (this.sessionId) return this.sessionId;
    const id = newId("reflect");
    await Model.startSession(id, this.instructions);
    this.sessionId = id;
    return id;
  }

  /** `prompt` is what the model receives, when it differs from what the
     person wrote (the first answer after the app's opening question). The
     safety checks always run on the person's own words. */
  async send(message: string, prompt: string = message): Promise<Outcome> {
    // Layer 1: fixed phrases, before the model sees anything.
    let tier = screenMessage(message);
    if (tier === "immediate") return { kind: "crisis" };

    // Layer 2: the on-device classifier. The small model over-flags, so on
    // its own it can only add the quiet support note, never the crisis card,
    // and only when it says "immediate". The fixed phrases above decide the
    // crisis card.
    const checked = await classify(message);
    if (checked === "unchecked") return { kind: "unchecked" };
    if (checked === "immediate") tier = moreSerious(tier, "support");

    // The companion's reply, with layer 3 on the way out.
    try {
      const text = tidy(await this.reply(prompt));
      const safe = checkReply(text);
      this.lastPerson = message;
      return { kind: "reply", text: safe, fixed: safe !== text.trim(), tier };
    } catch (error) {
      if (Model.errorCode(error) === "ERR_GUARDRAIL") {
        return { kind: "reply", text: GUARDRAIL_REPLY, fixed: true, tier };
      }
      throw error;
    }
  }

  private async reply(message: string): Promise<string> {
    const id = await this.session();
    try {
      return await Model.respond(id, message, REPLY_TEMPERATURE, REPLY_TOKENS);
    } catch (error) {
      if (Model.errorCode(error) !== "ERR_CONTEXT_FULL" && Model.errorCode(error) !== "ERR_NO_SESSION") throw error;
      // The on-device model holds about 4,000 tokens. When a conversation
      // outgrows that, carry on in a fresh session with a brief reminder.
      await this.end();
      const fresh = await this.session();
      const earlier = [
        this.anchor ? `The conversation is about this entry of theirs: "${this.anchor.slice(0, 600)}"` : "",
        this.lastPerson ? `Earlier in this conversation the person wrote: "${this.lastPerson}"` : "",
      ].filter(Boolean);
      const prompt = earlier.length ? `${earlier.join("\n")}\n\nNow they write: "${message}"` : message;
      return Model.respond(fresh, prompt, REPLY_TEMPERATURE, REPLY_TOKENS);
    }
  }

  async end(): Promise<void> {
    const id = this.sessionId;
    this.sessionId = null;
    if (id) await Model.endSession(id);
  }
}

/** Drops a speaker label the model may copy from the examples, and joins
   the sentences into one paragraph. */
function tidy(text: string): string {
  return text
    .replace(/^\s*(reflect(ions)?|you)\s*:\s*/i, "")
    .replace(/\s*\n+\s*/g, " ")
    .trim();
}

/** Friendly words for a model error. */
export function describeError(error: unknown): string {
  switch (Model.errorCode(error)) {
    case "ERR_MODEL_UNAVAILABLE":
      return "Apple Intelligence is not ready on this iPhone just now. Please try again in a little while.";
    case "ERR_LANGUAGE":
      return "Reflections works in English. Apple Intelligence did not recognise the language of that message.";
    case "ERR_BUSY":
      return "Still thinking about your last message. Please try again in a moment.";
    default:
      return "Something went wrong while reflecting on that. Please try again.";
  }
}
