import type { Lesson, LessonBlock } from "./types";

/* How long a lesson takes, worked out from what is actually in it rather
   than typed in by hand: the videos and audio by their length, the reading
   at a steady pace, and a set amount of time for each thing a member is
   asked to write or answer.

   The figures below are the assumptions agreed for the Couples
   Relationship Programme (Dec 2026). Change them here and every time shown
   on the site changes with them. */

/** Reading pace. Slower than skim-reading, because the material asks people to pause. */
export const READING_WORDS_PER_MINUTE = 125;
/** A question or prompt that asks for a written answer. */
export const MINUTES_PER_WRITTEN_ANSWER = 3;
/** A question answered with a tap, a slider or tick boxes. */
export const MINUTES_PER_QUICK_ANSWER = 0.5;

export interface LessonTime {
  /** Videos and audio practices, from their recorded length. */
  watchMinutes: number;
  /** Everything there is to read, at READING_WORDS_PER_MINUTE. */
  readingMinutes: number;
  /** Writing, answering and talking things through. */
  reflectionMinutes: number;
  /** The three added together and rounded up to a whole minute. */
  totalMinutes: number;
  /** Videos or audio in the lesson whose length is not known yet. */
  untimedMedia: number;
  /** Words counted for reading. */
  words: number;
}

/* Keys that hold ids, links or settings rather than words a member reads. */
const NOT_READ = new Set([
  "kind",
  "id",
  "exerciseId",
  "playbackId",
  "durationSeconds",
  "icon",
  "src",
  "position",
  "blobPath",
  "fileLabel",
  "value",
  "type",
  "tone",
  "columns",
  "cadence",
  "order",
  "compare",
  "alt",
]);

function countWords(value: unknown, key?: string): number {
  if (key && NOT_READ.has(key)) return 0;
  if (typeof value === "string") {
    const words = value.trim().split(/\s+/).filter(Boolean);
    return words.length;
  }
  if (Array.isArray(value)) return value.reduce<number>((sum, v) => sum + countWords(v), 0);
  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>).reduce<number>(
      (sum, [k, v]) => sum + countWords(v, k),
      0
    );
  }
  return 0;
}

function answerMinutes(type: string | undefined): number {
  return type === "text" ? MINUTES_PER_WRITTEN_ANSWER : MINUTES_PER_QUICK_ANSWER;
}

/** Minutes spent answering, writing or talking for one section. */
export function reflectionMinutesFor(block: LessonBlock): number {
  switch (block.kind) {
    case "journal":
    case "sharedJournal":
      return block.prompts.length * MINUTES_PER_WRITTEN_ANSWER;
    case "worksheet":
      return (
        block.fields.reduce((s, f) => s + answerMinutes(f.type), 0) +
        (block.coupleSection?.fields.length ?? 0) * MINUTES_PER_WRITTEN_ANSWER
      );
    case "pairedReflection":
      return (
        block.individual.questions.length * MINUTES_PER_WRITTEN_ANSWER +
        block.together.questions.length * MINUTES_PER_WRITTEN_ANSWER
      );
    case "checkin":
      return block.fields.reduce((s, f) => s + answerMinutes(f.type), 0);
    case "quiz":
    case "tapChoice":
      return block.questions.length * MINUTES_PER_QUICK_ANSWER;
    default:
      return 0;
  }
}

export function lessonTime(lesson: Pick<Lesson, "blocks">): LessonTime {
  let seconds = 0;
  let untimedMedia = 0;
  let words = 0;
  let reflection = 0;
  for (const block of lesson.blocks) {
    if (block.kind === "video" || block.kind === "audio") {
      if (block.durationSeconds > 0) seconds += block.durationSeconds;
      else untimedMedia += 1;
    }
    words += countWords(block);
    reflection += reflectionMinutesFor(block);
  }
  const watchMinutes = seconds / 60;
  const readingMinutes = words / READING_WORDS_PER_MINUTE;
  return {
    watchMinutes: Math.round(watchMinutes),
    readingMinutes: Math.round(readingMinutes),
    reflectionMinutes: Math.round(reflection),
    totalMinutes: Math.ceil(watchMinutes + readingMinutes + reflection),
    untimedMedia,
    words,
  };
}

/** The time members see: worked out from the content, or the hand-typed
   figure when there is nothing to time (an empty or placeholder lesson). */
export function lessonMinutes(lesson: Pick<Lesson, "blocks" | "estimatedMinutes">): number {
  const t = lessonTime(lesson);
  return t.totalMinutes > 0 ? t.totalMinutes : lesson.estimatedMinutes;
}

/** "1 hr 25 min", "45 min". */
export function formatMinutes(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h} hr ${rest} min` : `${h} hr`;
}

/** Totals for a set of lessons, e.g. a module or the whole programme. */
export function totalTime(lessons: Pick<Lesson, "blocks" | "estimatedMinutes">[]): LessonTime {
  const sum = lessons.reduce(
    (acc, lesson) => {
      const t = lessonTime(lesson);
      const fallback = t.totalMinutes > 0 ? 0 : lesson.estimatedMinutes;
      acc.watch += t.watchMinutes;
      acc.reading += t.readingMinutes;
      acc.reflection += t.reflectionMinutes;
      acc.total += t.totalMinutes > 0 ? t.totalMinutes : fallback;
      acc.untimed += t.untimedMedia;
      acc.words += t.words;
      return acc;
    },
    { watch: 0, reading: 0, reflection: 0, total: 0, untimed: 0, words: 0 }
  );
  return {
    watchMinutes: sum.watch,
    readingMinutes: sum.reading,
    reflectionMinutes: sum.reflection,
    totalMinutes: sum.total,
    untimedMedia: sum.untimed,
    words: sum.words,
  };
}
