import type { LessonBlock } from "./types";

/* A shared reflection, worksheet or paired reflection flattened to
   question and answer pairs, for "Shared With You" on the website and the
   Together tab in the app. null for kinds that cannot be shared, or when
   nothing was answered. */

interface Answers {
  answers?: string[];
  texts?: Record<string, string>;
  scales?: Record<string, number>;
  choices?: Record<string, string[]>;
}

/* Each partner's "Questions Together" answers are saved in their own row,
   under the paired reflection's exercise id with this suffix. */
export const TOGETHER_SUFFIX = "::together";

/** The exercise a saved row belongs to, and whether it is the "Questions
   Together" half of a paired reflection. */
export function splitExerciseId(exerciseId: string): { baseId: string; together: boolean } {
  return exerciseId.endsWith(TOGETHER_SUFFIX)
    ? { baseId: exerciseId.slice(0, -TOGETHER_SUFFIX.length), together: true }
    : { baseId: exerciseId, together: false };
}

export function flattenSharedAnswers(
  block: LessonBlock,
  data: Answers,
  /** The saved row's exercise id, so the "together" half is read right. */
  exerciseId?: string
): { prompts: string[]; answers: string[] } | null {
  if (block.kind === "sharedJournal") {
    return { prompts: block.prompts, answers: data.answers ?? [] };
  }
  const prompts: string[] = [];
  const answers: string[] = [];
  if (block.kind === "worksheet") {
    const texts = data.texts ?? {};
    const choices = data.choices ?? {};
    const allFields = [
      ...block.fields.map((f) => ({ id: f.id, label: f.label })),
      ...(block.coupleSection?.fields ?? []),
    ];
    for (const field of allFields) {
      const value = texts[field.id] ?? choices[field.id]?.join(", ");
      if (value) {
        prompts.push(field.label);
        answers.push(value);
      }
    }
  } else if (block.kind === "pairedReflection" && exerciseId && splitExerciseId(exerciseId).together) {
    const texts = data.texts ?? {};
    for (const question of block.together.questions) {
      if (texts[question.id]) {
        prompts.push(question.label);
        answers.push(texts[question.id]);
      }
    }
  } else if (block.kind === "pairedReflection") {
    const texts = data.texts ?? {};
    const scales = data.scales ?? {};
    for (const question of block.individual.questions) {
      const scale = scales[question.id] !== undefined ? `${scales[question.id]} out of 10` : "";
      const text = texts[question.id] ?? "";
      const value = [scale, text].filter(Boolean).join(" — ");
      if (value) {
        prompts.push(question.label);
        answers.push(value);
      }
    }
  } else {
    return null;
  }
  return prompts.length ? { prompts, answers } : null;
}

/** The title a shared answer is listed under, e.g. "In the Beginning ·
   Questions Together" for the together half of a paired reflection. */
export function sharedExerciseTitle(block: LessonBlock, exerciseId: string): string {
  const title = "title" in block && block.title ? block.title : "A reflection";
  if (block.kind === "pairedReflection") {
    const half = splitExerciseId(exerciseId).together ? block.together.title : block.individual.title;
    return half ? `${title} · ${half}` : title;
  }
  return title;
}

/** A worksheet choice written between single stars (*Like this*) is a small
   bold heading over the tick boxes after it, never a tick box itself. */
export function isChoiceHeading(option: string): boolean {
  const t = option.trim();
  return t.length > 2 && t.startsWith("*") && t.endsWith("*") && !t.startsWith("**");
}
