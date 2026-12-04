import type { ReflectContext } from "./instructions";

/* Lets a lesson hand its context to the Reflect tab without putting
   anything in the URL. Kept in memory only. */

let pending: ReflectContext | null = null;

export function reflectOn(context: ReflectContext) {
  pending = context;
}

export function takePendingContext(): ReflectContext | null {
  const context = pending;
  pending = null;
  return context;
}

/** The reflection prompts written into a lesson's journals and worksheets. */
export function lessonPrompts(blocks: readonly { kind: string }[]): string[] {
  const prompts: string[] = [];
  for (const block of blocks) {
    const b = block as {
      kind: string;
      prompts?: string[];
      fields?: { label: string; type: string }[];
      individual?: { questions: { label: string }[] };
    };
    if ((b.kind === "journal" || b.kind === "sharedJournal") && b.prompts) prompts.push(...b.prompts);
    else if (b.kind === "worksheet" && b.fields) prompts.push(...b.fields.filter((f) => f.type === "text").map((f) => f.label));
    else if (b.kind === "pairedReflection" && b.individual) prompts.push(...b.individual.questions.map((q) => q.label));
  }
  return [...new Set(prompts.map((p) => p.trim()).filter(Boolean))].slice(0, 6);
}
