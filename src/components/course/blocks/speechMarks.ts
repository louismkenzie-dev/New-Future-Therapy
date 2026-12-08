/* Wraps words in curly speech marks, unless the section turns them off or
   the author has already typed their own. Pure — safe on the client too. */
export function withSpeechMarks(text: string, on: boolean): string {
  const trimmed = text.trim();
  if (!on || /^["“‘']/.test(trimmed)) return trimmed;
  return `“${trimmed}”`;
}
