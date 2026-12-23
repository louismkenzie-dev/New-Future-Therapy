import "server-only";
import { supabaseAdmin } from "@/lib/supabase";
import { decryptText, encryptText } from "@/lib/reflections/crypto";
import type { FeedbackAnswers, FeedbackForm } from "./questions";

/* Saving and reading the feedback forms. Answers may touch on health or
   relationships, so they are encrypted before they reach the database.
   The table is server-only: no member, including a partner, can read it. */

export function decodeAnswers(stored: string | null): FeedbackAnswers {
  if (!stored) return {};
  try {
    return JSON.parse(decryptText(stored)) as FeedbackAnswers;
  } catch (error) {
    console.error("Feedback answers unreadable:", error);
    return {};
  }
}

export async function saveGeneralFeedback(input: {
  answers: FeedbackAnswers;
  name: string;
  email: string;
}): Promise<void> {
  const { error } = await supabaseAdmin().from("programme_feedback").insert({
    form: "general",
    name: input.name || null,
    email: input.email || null,
    answers: encryptText(JSON.stringify(input.answers)),
  });
  if (error) throw new Error(error.message);
}

export interface TesterFeedbackInput {
  form: Exclude<FeedbackForm, "general">;
  userId: string;
  moduleId: string | null;
  name: string;
  email: string;
  answers: FeedbackAnswers;
  mayQuote: boolean;
}

/** Saves a tester's form, replacing what they sent before. Returns true when
    it is the first time they have sent this one. */
export async function saveTesterFeedback(input: TesterFeedbackInput): Promise<boolean> {
  const now = new Date().toISOString();
  const row = {
    name: input.name,
    email: input.email,
    answers: encryptText(JSON.stringify(input.answers)),
    may_quote: input.mayQuote,
    consented_at: now,
    updated_at: now,
  };
  const replace = async (): Promise<boolean> => {
    let query = supabaseAdmin()
      .from("programme_feedback")
      .update(row)
      .eq("user_id", input.userId)
      .eq("form", input.form);
    if (input.moduleId) query = query.eq("module_id", input.moduleId);
    const { data, error } = await query.select("id");
    if (error) throw new Error(error.message);
    return (data ?? []).length > 0;
  };

  if (await replace()) return false;
  const { error } = await supabaseAdmin()
    .from("programme_feedback")
    .insert({ ...row, user_id: input.userId, form: input.form, module_id: input.moduleId });
  if (!error) return true;
  // Sent twice at once: the other request got there first, so replace it.
  if (error.code === "23505" && (await replace())) return false;
  throw new Error(error.message);
}

/** What this person sent before, so they can change it. */
export async function ownTesterFeedback(
  userId: string,
  form: Exclude<FeedbackForm, "general">,
  moduleId?: string
): Promise<{ answers: FeedbackAnswers; mayQuote: boolean } | null> {
  let query = supabaseAdmin()
    .from("programme_feedback")
    .select("answers, may_quote")
    .eq("user_id", userId)
    .eq("form", form);
  if (moduleId) query = query.eq("module_id", moduleId);
  const { data, error } = await query.maybeSingle();
  if (error) console.error("Earlier feedback unavailable:", error);
  return data ? { answers: decodeAnswers(data.answers), mayQuote: data.may_quote } : null;
}
