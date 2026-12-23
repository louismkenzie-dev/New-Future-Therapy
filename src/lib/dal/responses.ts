import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase";
import { createServerSupabase } from "@/lib/supabase/server";

/* Exercise responses. Free-text answers are AES-256-GCM encrypted inside the
   jsonb content column before they leave the app, so raw database access
   yields no readable journaling. Non-prose values (quiz selections, scales,
   choices) stay plaintext for potential aggregate insight.

   Encryption and decryption live entirely in this module — callers never see
   ciphertext. RLS governs which rows are visible (own rows, plus a partner's
   rows where is_shared and the couple is active).

   THE SHARING RULE: a partner's answers can be read only while BOTH partners
   are sharing their own answers to the same exercise, so neither reads the
   other's first. Every function here that returns a partner's answers applies
   it, and so does the database policy (20261223170000_share_both_partners). */

export type ExerciseKind =
  | "journal"
  | "quiz"
  | "checkin"
  | "shared_journal"
  | "worksheet"
  | "paired_reflection";

export interface ResponseData {
  /** journal / sharedJournal: one entry per prompt */
  answers?: string[];
  /** quiz: question id -> chosen profile id */
  selections?: Record<string, string>;
  /** checkin / pairedReflection: field id -> 1..10 */
  scales?: Record<string, number>;
  /** checkin / worksheet / pairedReflection: field id -> free text */
  texts?: Record<string, string>;
  /** checkin: field id -> chosen options */
  choices?: Record<string, string[]>;
}

/* Each member saves a paired reflection's "Questions Together" answers in
   their own row under this suffixed exercise id (shareable like any other
   answer). Before 7 Dec 2026 a linked couple shared one joint record in
   couple_responses instead; those records are kept and read, never written. */
export { TOGETHER_SUFFIX } from "@/lib/content/courses/sharedAnswers";

export interface ResponseRecord {
  id: string;
  userId: string;
  courseId: string;
  lessonId: string;
  exerciseId: string;
  kind: ExerciseKind;
  data: ResponseData;
  isShared: boolean;
  sharedAt: string | null;
  updatedAt: string;
}

function encryptionKey(): Buffer {
  const hex =
    process.env.RESPONSES_SECRET ?? process.env.SUBMISSIONS_SECRET ?? "";
  if (hex.length !== 64) {
    throw new Error(
      "RESPONSES_SECRET (or SUBMISSIONS_SECRET) must be a 32-byte hex string"
    );
  }
  return Buffer.from(hex, "hex");
}

function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), enc]).toString("hex");
}

function decrypt(hex: string): string {
  const payload = Buffer.from(hex, "hex");
  const iv = payload.subarray(0, 12);
  const tag = payload.subarray(12, 28);
  const enc = payload.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(enc), decipher.final()]).toString(
    "utf8"
  );
}

interface StoredContent {
  plain?: Pick<ResponseData, "selections" | "scales" | "choices">;
  enc?: string; // encrypted JSON of { answers?, texts? }
}

function toStored(data: ResponseData): StoredContent {
  const stored: StoredContent = {};
  const { answers, texts, selections, scales, choices } = data;
  if (selections || scales || choices) {
    stored.plain = {
      ...(selections ? { selections } : {}),
      ...(scales ? { scales } : {}),
      ...(choices ? { choices } : {}),
    };
  }
  if ((answers && answers.length) || (texts && Object.keys(texts).length)) {
    stored.enc = encrypt(
      JSON.stringify({
        ...(answers ? { answers } : {}),
        ...(texts ? { texts } : {}),
      })
    );
  }
  return stored;
}

function fromStored(content: unknown): ResponseData {
  const stored = (content ?? {}) as StoredContent;
  const data: ResponseData = { ...(stored.plain ?? {}) };
  if (stored.enc) {
    try {
      const secret = JSON.parse(decrypt(stored.enc)) as {
        answers?: string[];
        texts?: Record<string, string>;
      };
      if (secret.answers) data.answers = secret.answers;
      if (secret.texts) data.texts = secret.texts;
    } catch {
      // Unreadable ciphertext (rotated key?) — surface empty rather than crash.
    }
  }
  return data;
}

interface ResponseRow {
  id: string;
  user_id: string;
  course_id: string;
  lesson_id: string;
  exercise_id: string;
  exercise_kind: ExerciseKind;
  content: unknown;
  is_shared: boolean;
  shared_at: string | null;
  updated_at: string;
}

function mapRow(row: ResponseRow): ResponseRecord {
  return {
    id: row.id,
    userId: row.user_id,
    courseId: row.course_id,
    lessonId: row.lesson_id,
    exerciseId: row.exercise_id,
    kind: row.exercise_kind,
    data: fromStored(row.content),
    isShared: row.is_shared,
    sharedAt: row.shared_at,
    updatedAt: row.updated_at,
  };
}

const SELECT_COLUMNS =
  "id, user_id, course_id, lesson_id, exercise_id, exercise_kind, content, is_shared, shared_at, updated_at";

/* Upsert the signed-in member's response. is_shared is intentionally not
   touched here — sharing is a separate, explicit act. */
export async function saveResponse(
  userId: string,
  courseId: string,
  lessonId: string,
  exerciseId: string,
  kind: ExerciseKind,
  data: ResponseData
): Promise<void> {
  const supabase = await createServerSupabase();
  const { error } = await supabase.from("exercise_responses").upsert(
    {
      user_id: userId,
      course_id: courseId,
      lesson_id: lessonId,
      exercise_id: exerciseId,
      exercise_kind: kind,
      content: toStored(data),
    },
    { onConflict: "user_id,course_id,lesson_id,exercise_id" }
  );
  if (error) throw new Error(`Saving response failed: ${error.message}`);
}

/* The signed-in member's own responses for one lesson. */
export async function getOwnResponsesForLesson(
  userId: string,
  courseId: string,
  lessonId: string
): Promise<Map<string, ResponseRecord>> {
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("exercise_responses")
    .select(SELECT_COLUMNS)
    .eq("user_id", userId)
    .eq("course_id", courseId)
    .eq("lesson_id", lessonId);

  const map = new Map<string, ResponseRecord>();
  for (const row of (data ?? []) as ResponseRow[]) {
    map.set(row.exercise_id, mapRow(row));
  }
  return map;
}

/* The member's own lesson journal answers (journal and shared journal),
   newest first, for Our Journey. */
export async function getOwnJournalResponses(
  userId: string,
  courseId: string
): Promise<ResponseRecord[]> {
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("exercise_responses")
    .select(SELECT_COLUMNS)
    .eq("user_id", userId)
    .eq("course_id", courseId)
    .in("exercise_kind", ["journal", "shared_journal"])
    .order("updated_at", { ascending: false });
  return ((data ?? []) as ResponseRow[]).map(mapRow);
}

/* One of the member's own responses, by exercise (e.g. the Module 1 baseline
   shown alongside its Module 10 retake). */
export async function getOwnResponse(
  userId: string,
  courseId: string,
  exerciseId: string
): Promise<ResponseRecord | null> {
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("exercise_responses")
    .select(SELECT_COLUMNS)
    .eq("user_id", userId)
    .eq("course_id", courseId)
    .eq("exercise_id", exerciseId)
    .maybeSingle();
  return data ? mapRow(data as ResponseRow) : null;
}

interface ExerciseRef {
  course_id: string;
  lesson_id: string;
  exercise_id: string;
}

const exerciseKey = (row: ExerciseRef) =>
  `${row.course_id}/${row.lesson_id}/${row.exercise_id}`;

/* The exercises whose answers this member is sharing. */
async function getOwnSharedKeys(userId: string): Promise<Set<string>> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("exercise_responses")
    .select("course_id, lesson_id, exercise_id")
    .eq("user_id", userId)
    .eq("is_shared", true);
  // Nothing found means nothing of the partner's is shown: the safe way round.
  if (error) console.error("Reading own shares failed:", error);
  return new Set(((data ?? []) as ExerciseRef[]).map(exerciseKey));
}

/* Responses by id that this member may read: their own, and their partner's
   under the sharing rule. Used by learning-path bookmarks, where a source
   that is no longer shared by both simply disappears. */
export async function getVisibleResponsesByIds(
  userId: string,
  ids: string[]
): Promise<Map<string, ResponseRecord>> {
  const map = new Map<string, ResponseRecord>();
  if (ids.length === 0) return map;

  const supabase = await createServerSupabase();
  const [{ data }, ownShared] = await Promise.all([
    supabase.from("exercise_responses").select(SELECT_COLUMNS).in("id", ids),
    getOwnSharedKeys(userId),
  ]);

  for (const row of (data ?? []) as ResponseRow[]) {
    const readable =
      row.user_id === userId || (row.is_shared && ownShared.has(exerciseKey(row)));
    if (readable) map.set(row.id, mapRow(row));
  }
  return map;
}

/* Answers the member and their active partner have both shared: the partner's
   side of each. RLS limits the rows to the active partner's. */
export async function getSharedFromPartner(
  userId: string
): Promise<ResponseRecord[]> {
  const supabase = await createServerSupabase();
  const [{ data }, ownShared] = await Promise.all([
    supabase
      .from("exercise_responses")
      .select(SELECT_COLUMNS)
      .neq("user_id", userId)
      .eq("is_shared", true)
      .order("shared_at", { ascending: false }),
    getOwnSharedKeys(userId),
  ]);
  return ((data ?? []) as ResponseRow[])
    .filter((row) => ownShared.has(exerciseKey(row)))
    .map(mapRow);
}

export interface WaitingShare {
  courseId: string;
  lessonId: string;
  exerciseId: string;
  sharedAt: string | null;
}

/* Exercises the partner has shared and this member has not: which ones and
   when, never the answers. Service role, because the member cannot read
   those rows; content is never selected. partnerId must come from the
   member's own active couple (getCoupleState). */
export async function getPartnerSharesWaiting(
  userId: string,
  partnerId: string
): Promise<WaitingShare[]> {
  const [{ data }, ownShared] = await Promise.all([
    supabaseAdmin()
      .from("exercise_responses")
      .select("course_id, lesson_id, exercise_id, shared_at")
      .eq("user_id", partnerId)
      .eq("is_shared", true)
      .order("shared_at", { ascending: false }),
    getOwnSharedKeys(userId),
  ]);
  return ((data ?? []) as (ExerciseRef & { shared_at: string | null })[])
    .filter((row) => !ownShared.has(exerciseKey(row)))
    .map((row) => ({
      courseId: row.course_id,
      lessonId: row.lesson_id,
      exerciseId: row.exercise_id,
      sharedAt: row.shared_at,
    }));
}

/* The active partner's shared response to ONE exercise — the other half of a
   paired reflection's side-by-side reveal. RLS makes this null unless the
   partner has shared it and the couple is active. Callers ask only once the
   member's own saved row for the same exercise is shared. */
export async function getPartnerSharedResponse(
  userId: string,
  courseId: string,
  lessonId: string,
  exerciseId: string
): Promise<ResponseRecord | null> {
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("exercise_responses")
    .select(SELECT_COLUMNS)
    .neq("user_id", userId)
    .eq("course_id", courseId)
    .eq("lesson_id", lessonId)
    .eq("exercise_id", exerciseId)
    .eq("is_shared", true)
    .maybeSingle();
  return data ? mapRow(data as ResponseRow) : null;
}

export interface PartnerExerciseStatus {
  saved: boolean;
  shared: boolean;
}

/* Has my partner saved / shared this exercise? Presence only — the
   security-definer function never returns content, so the "are we both
   ready to come back together?" moment costs nothing in privacy. */
export async function getPartnerExerciseStatus(
  courseId: string,
  lessonId: string,
  exerciseId: string
): Promise<PartnerExerciseStatus> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.rpc("partner_exercise_status", {
    p_course_id: courseId,
    p_lesson_id: lessonId,
    p_exercise_id: exerciseId,
  });
  if (error) {
    console.error("partner_exercise_status failed:", error);
    return { saved: false, shared: false };
  }
  const row = (Array.isArray(data) ? data[0] : data) as
    | { saved: boolean; shared: boolean }
    | undefined;
  return { saved: Boolean(row?.saved), shared: Boolean(row?.shared) };
}

/* ---------------------------------------------------------------------------
   COUPLE RESPONSES — answers a linked couple writes together. One record per
   couple per exercise, readable and editable by either member while the
   couple is active. Same encryption as individual responses.
   ------------------------------------------------------------------------- */

export interface CoupleResponseRecord {
  id: string;
  coupleId: string;
  data: ResponseData;
  updatedBy: string | null;
  updatedAt: string;
}

export async function getCoupleResponse(
  courseId: string,
  lessonId: string,
  exerciseId: string
): Promise<CoupleResponseRecord | null> {
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("couple_responses")
    .select("id, couple_id, content, updated_by, updated_at")
    .eq("course_id", courseId)
    .eq("lesson_id", lessonId)
    .eq("exercise_id", exerciseId)
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id,
    coupleId: data.couple_id,
    data: fromStored(data.content),
    updatedBy: data.updated_by,
    updatedAt: data.updated_at,
  };
}

export async function saveCoupleResponse(
  coupleId: string,
  userId: string,
  courseId: string,
  lessonId: string,
  exerciseId: string,
  data: ResponseData
): Promise<void> {
  const supabase = await createServerSupabase();
  const { error } = await supabase.from("couple_responses").upsert(
    {
      couple_id: coupleId,
      course_id: courseId,
      lesson_id: lessonId,
      exercise_id: exerciseId,
      content: toStored(data),
      updated_by: userId,
    },
    { onConflict: "couple_id,course_id,lesson_id,exercise_id" }
  );
  if (error) throw new Error(`Saving couple response failed: ${error.message}`);
}
