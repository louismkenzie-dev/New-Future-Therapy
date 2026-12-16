/* Wraps words in curly speech marks, unless the section turns them off or
   the author has already typed their own. Pure — safe on the client too. */
export function withSpeechMarks(text: string, on: boolean): string {
  const trimmed = text.trim();
  if (!on || /^["“‘']/.test(trimmed)) return trimmed;
  return `“${trimmed}”`;
}

/* A closing quote as the therapists type it: the words, then perhaps a last
   line crediting someone ("— Laura & Esther, NewFuture Therapy"). Splits the
   credit off so it sits outside the speech marks, and strips any speech
   marks typed around the words or left on the credit, so the quote never
   shows doubled or stray marks. */
export function splitQuote(text: string): { words: string; credit?: string } {
  const lines = text.trim().split("\n");
  let credit: string | undefined;
  const last = lines[lines.length - 1]?.trim() ?? "";
  if (lines.length > 1 && /^[—–-]\s*\S/.test(last)) {
    credit = last.replace(/^[—–-]\s*/, "").replace(/["“”]+$/, "").trim();
    lines.pop();
  }
  const words = lines
    .join("\n")
    .trim()
    .replace(/^["“”]+/, "")
    .replace(/["“”]+$/, "")
    .trim();
  return { words, credit };
}
