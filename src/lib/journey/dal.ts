import "server-only";
import { createServerSupabase } from "@/lib/supabase/server";
import { decryptText, encryptText } from "@/lib/reflections/crypto";
import { courses, flattenLessons, moduleLabel } from "@/lib/content/courses";
import { loadCourse } from "@/lib/content/courses/live";
import { getOwnJournalResponses } from "@/lib/dal/responses";
import { isJourneyTopic, JOURNEY_MAX_CHARS, type JourneyTopic } from "@/lib/content/journey";

/* Our Journey entries: the member's own journal. Text is AES-256-GCM
   encrypted before it reaches the database; row level security limits every
   query to the member's own rows. Used by the website (cookie session) and
   the app (inside runAsMember), so both run as the member. */

export interface JourneyEntry {
  id: string;
  topic: JourneyTopic;
  prompt: string | null;
  text: string;
  createdAt: string;
  updatedAt: string;
}

/** A journal answer written inside a lesson, shown in Our Journey too. */
export interface LessonJournalEntry {
  id: string;
  lessonId: string;
  lessonTitle: string;
  moduleLabel: string;
  title: string;
  /** Prompt and answer pairs, answered ones only. */
  answers: { prompt: string; text: string }[];
  updatedAt: string;
}

export type JourneyLoad =
  | { ok: true; entries: JourneyEntry[] }
  /** The journey_entries table is not in the database yet (migration not run). */
  | { ok: false; entries: [] };

interface Row {
  id: string;
  topic: string;
  prompt: string | null;
  content: string;
  created_at: string;
  updated_at: string;
}

const COLUMNS = "id, topic, prompt, content, created_at, updated_at";

function mapRow(row: Row): JourneyEntry {
  return {
    id: row.id,
    topic: isJourneyTopic(row.topic) ? row.topic : "free",
    prompt: row.prompt,
    text: decryptText(row.content),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function cleanEntryText(value: unknown): string {
  return typeof value === "string" ? value.replace(/\r\n/g, "\n").trim().slice(0, JOURNEY_MAX_CHARS) : "";
}

export function cleanPrompt(value: unknown): string | null {
  const prompt = typeof value === "string" ? value.trim().slice(0, 300) : "";
  return prompt || null;
}

export async function listEntries(userId: string): Promise<JourneyLoad> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("journey_entries")
    .select(COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) {
    console.error("Our Journey: could not list entries", error.message);
    return { ok: false, entries: [] };
  }
  return { ok: true, entries: ((data ?? []) as Row[]).map(mapRow) };
}

export async function getEntry(userId: string, id: string): Promise<JourneyEntry | null> {
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("journey_entries")
    .select(COLUMNS)
    .eq("user_id", userId)
    .eq("id", id)
    .maybeSingle();
  return data ? mapRow(data as Row) : null;
}

export async function createEntry(
  userId: string,
  input: { topic: JourneyTopic; prompt: string | null; text: string }
): Promise<JourneyEntry | null> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("journey_entries")
    .insert({ user_id: userId, topic: input.topic, prompt: input.prompt, content: encryptText(input.text) })
    .select(COLUMNS)
    .single();
  if (error || !data) {
    console.error("Our Journey: could not save an entry", error?.message);
    return null;
  }
  return mapRow(data as Row);
}

export async function updateEntry(userId: string, id: string, text: string): Promise<JourneyEntry | null> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("journey_entries")
    .update({ content: encryptText(text) })
    .eq("user_id", userId)
    .eq("id", id)
    .select(COLUMNS)
    .maybeSingle();
  if (error || !data) return null;
  return mapRow(data as Row);
}

/** Adds the member's own words (for example, what they wrote while
   reflecting in the app) to the end of an entry. */
export async function appendToEntry(userId: string, id: string, addition: string): Promise<JourneyEntry | null> {
  const entry = await getEntry(userId, id);
  if (!entry) return null;
  const text = `${entry.text}\n\n${addition}`.slice(0, JOURNEY_MAX_CHARS);
  return updateEntry(userId, id, text);
}

export async function deleteEntry(userId: string, id: string): Promise<boolean> {
  const supabase = await createServerSupabase();
  const { error } = await supabase.from("journey_entries").delete().eq("user_id", userId).eq("id", id);
  return !error;
}

/* The member's lesson journals, with each answer beside its prompt. */
export async function listLessonJournals(userId: string): Promise<LessonJournalEntry[]> {
  const course = (await loadCourse(courses[0].id)) ?? courses[0];
  const responses = await getOwnJournalResponses(userId, course.id);
  if (!responses.length) return [];
  const where = new Map(flattenLessons(course).map((f) => [f.lesson.id, f]));
  const result: LessonJournalEntry[] = [];
  for (const response of responses) {
    const found = where.get(response.lessonId);
    if (!found) continue;
    const block = found.lesson.blocks.find(
      (b) => (b.kind === "journal" || b.kind === "sharedJournal") && b.exerciseId === response.exerciseId
    );
    if (!block || (block.kind !== "journal" && block.kind !== "sharedJournal")) continue;
    const answers = (response.data.answers ?? [])
      .map((text, i) => ({ prompt: block.prompts[i] ?? "", text: (text ?? "").trim() }))
      .filter((a) => a.text);
    if (!answers.length) continue;
    result.push({
      id: response.id,
      lessonId: response.lessonId,
      lessonTitle: found.lesson.title,
      moduleLabel: moduleLabel(found.module),
      title: block.title,
      answers,
      updatedAt: response.updatedAt,
    });
  }
  return result;
}
