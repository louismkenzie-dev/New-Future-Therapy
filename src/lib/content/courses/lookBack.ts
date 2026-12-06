import type { Course, Lesson, LessonBlock } from "./types";
import { moduleLabel } from "./index";

/* "Buttons back to earlier answers": a reflection can open the member's own
   answers to an earlier written reflection. Only written reflections can be
   opened (journals, shareable journals and worksheets), because those are
   the ones whose answers read well on their own. */

export type LookBackSource = Extract<LessonBlock, { kind: "journal" | "sharedJournal" | "worksheet" }>;

const isSource = (b: LessonBlock): b is LookBackSource =>
  b.kind === "journal" || b.kind === "sharedJournal" || b.kind === "worksheet";

/** Every written reflection in the course, for the editor's pick-list. */
export function lookBackChoices(course: Course): { value: string; label: string }[] {
  const out: { value: string; label: string }[] = [];
  for (const m of course.modules) {
    for (const l of m.lessons) {
      for (const b of l.blocks) {
        if (isSource(b)) out.push({ value: b.exerciseId, label: `${moduleLabel(m)} · ${l.title} · ${b.title}` });
      }
    }
  }
  return out;
}

/** The earlier reflection a button points to, with the lesson it sits in. */
export function findLookBackSource(
  course: Course,
  exerciseId: string
): { lesson: Lesson; block: LookBackSource } | undefined {
  for (const m of course.modules) {
    for (const l of m.lessons) {
      const block = l.blocks.find((b): b is LookBackSource => isSource(b) && b.exerciseId === exerciseId);
      if (block) return { lesson: l, block };
    }
  }
  return undefined;
}
