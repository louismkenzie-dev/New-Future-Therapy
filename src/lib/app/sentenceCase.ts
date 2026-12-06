/* Sentence case for course titles shown in the iOS app.

   Louis asked (6 Dec 2026) for the app to use capitals only where English
   needs them. Lesson, module and in-lesson titles come from the course
   content, which the website still shows in Title Case, so the app's API
   converts them on the way out instead of changing the content itself.

   Roll back without a code change: set APP_ORIGINAL_TITLE_CASE=1 in Vercel
   and redeploy. The app then receives the titles exactly as written.

   Only strings that are clearly Title Case are touched (every main word
   capitalised), so anything already in sentence case, or typed by a
   member, passes through unchanged. */

const KEYS = new Set(["title", "heading", "section", "moduleTitle", "lessonTitle"]);

/* Phrases and words that keep their capitals wherever they appear. */
const KEEP_PHRASES = [
  "Couples Relationship Programme",
  "Growing Together",
  "Wakefield & Online",
  "Four Horsemen",
  "Apple Intelligence",
  "Strange Situation",
];
const KEEP_WORDS = new Set([
  "I", "I'm", "I’m", "I've", "I’ve", "I'd", "I’d", "I'll", "I’ll",
  "Bowlby", "Ainsworth", "Nagoski", "Gottman", "Porges", "Laura", "Esther",
  "Wakefield", "Reflections", "BACP", "NHS", "GP", "AI", "LGBTQIA", "Monday", "Tuesday",
  "Wednesday", "Thursday", "Friday", "Saturday", "Sunday", "Tuesdays",
]);
const MINOR = new Set([
  "a", "an", "the", "and", "or", "but", "nor", "of", "to", "in", "on", "at",
  "by", "for", "from", "with", "as", "into", "vs", "&",
]);

const WORD = /[A-Za-z][A-Za-z'’-]*/g;

/* True when every main word is capitalised and there are at least two of
   them after the first word: "When Connection Feels Threatened", not
   "A starting point, not a label" or "Part 1". */
export function looksTitleCase(text: string): boolean {
  const words = text.match(WORD) ?? [];
  if (words.length < 3) {
    // Two-word titles: convert only if both are capitalised main words.
    if (words.length !== 2) return false;
  }
  const rest = words.slice(1).filter((w) => !MINOR.has(w.toLowerCase()));
  if (rest.length === 0) return false;
  const capitalised = rest.filter((w) => /^[A-Z]/.test(w) && !KEEP_WORDS.has(w));
  const lower = rest.filter((w) => /^[a-z]/.test(w));
  return lower.length === 0 && capitalised.length >= 1;
}

export function toSentenceCase(text: string): string {
  if (!looksTitleCase(text)) return text;
  const kept: string[] = [];
  let working = text;
  KEEP_PHRASES.forEach((phrase, i) => {
    if (working.includes(phrase)) {
      kept[i] = phrase;
      working = working.split(phrase).join(`\u0000${i}\u0000`);
    }
  });
  // Capital stays on the first word, and on the first word after ":", "?",
  // "!", ".", "·" or a spaced dash, which start a new clause in these
  // titles ("Part 1: Attachment strategies", "Bringing it all together —
  // Part 3"). "Module 2", "Part 1" and "Module One" keep their capitals.
  let startOfClause = true;
  let keepNext = false;
  const lowerWord = (w: string) => w.split("-").map((part) => part.charAt(0).toLowerCase() + part.slice(1)).join("-");
  const out = working.replace(/(\u0000\d+\u0000)|([A-Za-z][A-Za-z'’-]*(?:–[A-Za-z][A-Za-z'’-]*)?)|([:?!.·]| [—–] )/g, (match: string, token: string | undefined, word: string | undefined, stop: string | undefined, offset: number): string => {
    if (token) {
      startOfClause = false;
      return token;
    }
    if (stop || !word) {
      startOfClause = true;
      return match;
    }
    const after = working.slice(offset + word.length);
    const numbered = /^(Module|Part)$/.test(word) && /^ (\d|One|Two|Three|Four|Five|Six|Seven|Eight)\b/.test(after);
    // A spelled-out number ("Module One") keeps its capital too.
    const spelled = numbered && !/^ \d/.test(after);
    if (startOfClause) {
      startOfClause = false;
      keepNext = spelled;
      return word.split(/(?=[-–])/).map((part: string, i: number) => (i === 0 ? part : part.charAt(0) + lowerWord(part.slice(1)))).join("");
    }
    if (keepNext) {
      keepNext = false;
      return word;
    }
    if (numbered) {
      keepNext = spelled;
      return word;
    }
    if (KEEP_WORDS.has(word) || /^[A-Z]{2,}$/.test(word)) return word;
    return word.split("–").map(lowerWord).join("–");
  });
  return out.replace(/\u0000(\d+)\u0000/g, (_, i) => kept[Number(i)]);
}

export function sentenceCaseTitles<T>(body: T): T {
  if (process.env.APP_ORIGINAL_TITLE_CASE === "1") return body;
  const walk = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(walk);
    if (value && typeof value === "object") {
      const out: Record<string, unknown> = {};
      for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
        out[key] = KEYS.has(key) && typeof inner === "string" ? toSentenceCase(inner) : walk(inner);
      }
      return out;
    }
    return value;
  };
  return walk(body) as T;
}
