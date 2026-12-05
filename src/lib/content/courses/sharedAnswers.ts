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

export function flattenSharedAnswers(
  block: LessonBlock,
  data: Answers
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
