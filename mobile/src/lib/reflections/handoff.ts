import type { EntryContext } from "./instructions";

/* Hand-offs between screens, kept in memory only (never in the URL, so an
   entry's words are not written into navigation state or logs).

   - A lesson can suggest a prompt for a new Our journey entry.
   - Our journey hands an entry to the Reflections screen. */

let pendingPrompt: string | null = null;

/** Opens Our journey with this prompt ready to write to. */
export function writeAbout(prompt: string) {
  pendingPrompt = prompt;
}

export function takePendingPrompt(): string | null {
  const prompt = pendingPrompt;
  pendingPrompt = null;
  return prompt;
}

/** An entry to reflect on. `entryId` is set for Our journey entries, which
   the person may add to; lesson journal answers are changed in the lesson. */
export interface ReflectTarget extends EntryContext {
  entryId: string | null;
  lessonId?: string;
}

let target: ReflectTarget | null = null;

export function reflectOnEntry(next: ReflectTarget) {
  target = next;
}

/** Read without clearing, so the screen survives a re-render. */
export function currentTarget(): ReflectTarget | null {
  return target;
}

export function clearTarget() {
  target = null;
}
