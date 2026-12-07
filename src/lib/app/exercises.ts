import "server-only";
import { MAX, clean } from "@/lib/limits";
import { isChoiceHeading } from "@/lib/content/courses/sharedAnswers";
import type { LessonBlock } from "@/lib/content/courses/types";
import { getCoupleState } from "@/lib/dal/couples";
import {
  TOGETHER_SUFFIX,
  getCoupleResponse,
  getOwnResponse,
  getOwnResponsesForLesson,
  getPartnerExerciseStatus,
  getPartnerSharedResponse,
  saveResponse,
  type ExerciseKind,
  type ResponseData,
  type ResponseRecord,
} from "@/lib/dal/responses";
import type { AppExerciseState, AppResponseData, AppSavedResponse } from "./types";

/* Exercises for the app. The rules are the website's own
   (src/app/actions/exercises.ts): the same answers are accepted, the same
   limits apply, and everything is saved through the same data layer, so a
   reflection written in the app reads identically on the website.

   Call these inside runAsMember() so the data layer runs as the member. */

type ExerciseBlock = Extract<
  LessonBlock,
  { kind: "journal" | "sharedJournal" | "quiz" | "checkin" | "worksheet" | "pairedReflection" | "tapChoice" }
>;

export function isExercise(block: LessonBlock): block is ExerciseBlock {
  return (
    block.kind === "journal" ||
    block.kind === "sharedJournal" ||
    block.kind === "quiz" ||
    block.kind === "checkin" ||
    block.kind === "worksheet" ||
    block.kind === "pairedReflection" ||
    block.kind === "tapChoice"
  );
}

function toSaved(record: ResponseRecord | undefined | null): AppSavedResponse | null {
  if (!record) return null;
  return { id: record.id, data: record.data, isShared: record.isShared, updatedAt: record.updatedAt };
}

interface Viewer {
  id: string;
  name: string;
}

async function activePartner(userId: string) {
  const couple = await getCoupleState(userId);
  if (!couple || couple.status !== "active" || !couple.partnerId) return null;
  return { coupleId: couple.coupleId, id: couple.partnerId, name: couple.partnerName ?? "your partner" };
}

async function pairedState(
  viewer: Viewer,
  partner: Awaited<ReturnType<typeof activePartner>>,
  courseId: string,
  lessonId: string,
  exerciseId: string,
  own: ResponseRecord | undefined,
  ownTogether: ResponseRecord | undefined
): Promise<NonNullable<AppExerciseState["paired"]>> {
  const togetherId = `${exerciseId}${TOGETHER_SUFFIX}`;
  const togetherOwn = ownTogether
    ? {
        texts: ownTogether.data.texts ?? {},
        joint: false,
        updatedByName: null,
        updatedAt: ownTogether.updatedAt,
      }
    : null;
  const ownRef = ownTogether ? { id: ownTogether.id, isShared: ownTogether.isShared } : null;
  if (!partner) {
    return {
      partner: null,
      together: togetherOwn,
      togetherSharing: { own: ownRef, exerciseId: togetherId, partner: null },
    };
  }
  const [status, theirs, togetherStatus, theirTogether, joint] = await Promise.all([
    getPartnerExerciseStatus(courseId, lessonId, exerciseId),
    // Neither sees the other's answers first: theirs only once mine are shared.
    own?.isShared ? getPartnerSharedResponse(viewer.id, courseId, lessonId, exerciseId) : Promise.resolve(null),
    getPartnerExerciseStatus(courseId, lessonId, togetherId),
    ownTogether?.isShared ? getPartnerSharedResponse(viewer.id, courseId, lessonId, togetherId) : Promise.resolve(null),
    // The couple's old joint record (before 7 Dec 2026) fills in the form
    // until the member saves their own answers.
    ownTogether ? Promise.resolve(null) : getCoupleResponse(courseId, lessonId, exerciseId),
  ]);
  return {
    partner: {
      saved: status.saved,
      shared: status.shared,
      answers: theirs ? { texts: theirs.data.texts ?? {}, scales: theirs.data.scales ?? {} } : null,
    },
    together:
      togetherOwn ??
      (joint
        ? {
            texts: joint.data.texts ?? {},
            joint: true,
            updatedByName:
              joint.updatedBy === viewer.id ? viewer.name : joint.updatedBy === partner.id ? partner.name : null,
            updatedAt: joint.updatedAt,
          }
        : null),
    togetherSharing: {
      own: ownRef,
      exerciseId: togetherId,
      partner: {
        saved: togetherStatus.saved,
        shared: togetherStatus.shared,
        texts: theirTogether ? (theirTogether.data.texts ?? {}) : null,
      },
    },
  };
}

/** Everything the member has saved in one lesson, by exercise id. */
export async function loadExerciseStates(
  viewer: Viewer,
  courseId: string,
  lessonId: string,
  blocks: LessonBlock[]
): Promise<{ partnerName: string | null; exercises: Record<string, AppExerciseState> }> {
  const exercises = blocks.filter(isExercise);
  if (exercises.length === 0) return { partnerName: null, exercises: {} };

  const [responses, partner] = await Promise.all([
    getOwnResponsesForLesson(viewer.id, courseId, lessonId),
    activePartner(viewer.id),
  ]);

  const entries = await Promise.all(
    exercises.map(async (block): Promise<[string, AppExerciseState]> => {
      const own = responses.get(block.exerciseId);
      const state: AppExerciseState = { own: toSaved(own) };
      if (block.kind === "pairedReflection") {
        state.paired = await pairedState(
          viewer,
          partner,
          courseId,
          lessonId,
          block.exerciseId,
          own,
          responses.get(`${block.exerciseId}${TOGETHER_SUFFIX}`)
        );
      }
      return [block.exerciseId, state];
    })
  );
  return { partnerName: partner?.name ?? null, exercises: Object.fromEntries(entries) };
}

/** One exercise's state, after a save. */
export async function loadExerciseState(
  viewer: Viewer,
  courseId: string,
  lessonId: string,
  block: ExerciseBlock
): Promise<AppExerciseState> {
  const { exercises } = await loadExerciseStates(viewer, courseId, lessonId, [block]);
  return exercises[block.exerciseId] ?? { own: null };
}

const text = (value: unknown) => clean(typeof value === "string" ? value : "", MAX.reflection);
const record = <T,>(value: unknown): Record<string, T> =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, T>) : {};

export type SaveOutcome = { ok: true; message: string } | { ok: false; message: string };

const SAVED = "Saved. Your reflection is private to you.";

/** Checks the answers against the exercise and saves them. */
export async function saveExercise(
  viewer: Viewer,
  courseId: string,
  lessonId: string,
  block: ExerciseBlock,
  part: "individual" | "together" | undefined,
  input: AppResponseData
): Promise<SaveOutcome> {
  const save = (kind: ExerciseKind, data: ResponseData, exerciseId = block.exerciseId) =>
    saveResponse(viewer.id, courseId, lessonId, exerciseId, kind, data);

  switch (block.kind) {
    case "journal":
    case "sharedJournal": {
      const given = Array.isArray(input.answers) ? input.answers : [];
      const answers = block.prompts.map((_prompt, i) => text(given[i]));
      if (answers.every((a) => a === "")) {
        return { ok: false, message: "Write a little in at least one prompt before saving." };
      }
      await save(block.kind === "sharedJournal" ? "shared_journal" : "journal", { answers });
      return { ok: true, message: SAVED };
    }

    case "quiz":
    case "tapChoice": {
      const given = record<string>(input.selections);
      const selections: Record<string, string> = {};
      for (const question of block.questions) {
        const value = typeof given[question.id] === "string" ? given[question.id] : "";
        // A tap choice answers one question at a time; keep earlier answers.
        if (block.kind === "tapChoice" && !value) continue;
        if (!question.options.some((o) => o.value === value)) {
          return { ok: false, message: "Please choose an answer for every question." };
        }
        selections[question.id] = value;
      }
      if (block.kind === "tapChoice") {
        const existing = await getOwnResponse(viewer.id, courseId, block.exerciseId);
        Object.assign(selections, { ...(existing?.data.selections ?? {}), ...selections });
      }
      await save("quiz", { selections });
      return { ok: true, message: "Saved." };
    }

    case "checkin": {
      const scales = record<number>(input.scales);
      const texts = record<string>(input.texts);
      const choices = record<string[]>(input.choices);
      const data: ResponseData = { scales: {}, texts: {}, choices: {} };
      for (const field of block.fields) {
        if (field.type === "scale") {
          const value = Number(scales[field.id]);
          if (Number.isFinite(value) && value >= 1 && value <= 10) data.scales![field.id] = Math.round(value);
        } else if (field.type === "text") {
          const value = text(texts[field.id]);
          if (value) data.texts![field.id] = value;
        } else {
          const chosen = (Array.isArray(choices[field.id]) ? choices[field.id] : []).filter((v) =>
            field.options?.includes(v)
          );
          if (chosen.length) data.choices![field.id] = chosen;
        }
      }
      await save("checkin", data);
      return { ok: true, message: "Saved. You can return to this any time." };
    }

    case "worksheet": {
      const texts = record<string>(input.texts);
      const choices = record<string[]>(input.choices);
      const data: ResponseData = { texts: {}, choices: {} };
      const textFields = [
        ...block.fields.filter((f) => f.type === "text"),
        ...(block.coupleSection?.fields ?? []),
      ];
      for (const field of textFields) {
        const value = text(texts[field.id]);
        if (value) data.texts![field.id] = value;
      }
      for (const field of block.fields) {
        const given = Array.isArray(choices[field.id]) ? choices[field.id] : [];
        if (field.type === "scale") {
          const value = given[0] ?? "";
          if (field.options?.includes(value)) data.choices![field.id] = [value];
        } else if (field.type === "choices") {
          const chosen = given.filter((v) => field.options?.includes(v) && !isChoiceHeading(v));
          if (chosen.length) data.choices![field.id] = chosen;
        }
      }
      if (Object.keys(data.texts!).length === 0 && Object.keys(data.choices!).length === 0) {
        return { ok: false, message: "Answer at least one question before saving." };
      }
      await save("worksheet", data);
      return { ok: true, message: SAVED };
    }

    case "pairedReflection": {
      const texts = record<string>(input.texts);
      if (part === "together") {
        const data: ResponseData = { texts: {} };
        for (const question of block.together.questions) {
          const value = text(texts[question.id]);
          if (value) data.texts![question.id] = value;
        }
        if (Object.keys(data.texts!).length === 0) {
          return { ok: false, message: "Write a little in at least one question before saving." };
        }
        // Each partner keeps their own answers (never one shared record that
        // the last to save would overwrite).
        await save("paired_reflection", data, `${block.exerciseId}${TOGETHER_SUFFIX}`);
        return { ok: true, message: SAVED };
      }

      const scales = record<number>(input.scales);
      const data: ResponseData = { texts: {}, scales: {} };
      for (const question of block.individual.questions) {
        const value = text(texts[question.id]);
        if (value) data.texts![question.id] = value;
        if (question.scale) {
          const scale = Number(scales[question.id]);
          if (Number.isFinite(scale) && scale >= 1 && scale <= 10) data.scales![question.id] = Math.round(scale);
        }
      }
      if (Object.keys(data.texts!).length === 0 && Object.keys(data.scales!).length === 0) {
        return { ok: false, message: "Answer at least one question before saving." };
      }
      await save("paired_reflection", data);
      return { ok: true, message: SAVED };
    }
  }
}
