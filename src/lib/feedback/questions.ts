/* Every question on the feedback forms, in the order people see them. The
   forms, the checks on the server and the team area all read this list, so
   changing a question here changes it everywhere. Keep an `id` once it has
   been used: saved answers are stored under it. */

export type FeedbackForm = "general" | "module" | "final";

interface Base {
  id: string;
  /** An empty label keeps the question hidden. */
  label: string;
  hint?: string;
  required?: boolean;
}

export type FeedbackQuestion =
  | (Base & { type: "scale"; low: string; high: string })
  | (Base & { type: "choice"; options: string[]; layout?: "pills" | "list" })
  | (Base & { type: "module" })
  | (Base & { type: "text"; short?: boolean });

/** Answers by question id. Scales are kept as "1" to "5". */
export type FeedbackAnswers = Record<string, string>;

export const PROGRESS_NOT_STARTED = "I have not started yet";
export const PROGRESS_FINISHED = "I have finished the programme";

const GENERAL: FeedbackQuestion[] = [
  {
    id: "topic",
    type: "choice",
    layout: "list",
    label: "What is your feedback about?",
    required: true,
    options: ["Finding information", "Booking a consultation", "The programme pages", "My account", "Something else"],
  },
  {
    id: "ease",
    type: "scale",
    label: "How easy was it to do what you came to do?",
    low: "very difficult",
    high: "very easy",
  },
  { id: "comments", type: "text", label: "What worked well, or what could be better?", required: true },
];

/* COUNSELLING QUESTIONS (C1 to C6): waiting for Laura and Esther's wording.
   Put their question in `label` and it appears on the form. If they want a
   1 to 5 scale or a list of choices, change `type` to match the questions
   above. The theme in each comment is only a suggestion. */
const MODULE: FeedbackQuestion[] = [
  { id: "useful", type: "scale", label: "How useful was this module to you?", low: "not useful", high: "very useful" },
  { id: "clear", type: "scale", label: "How clear were the videos and written content?", low: "not clear", high: "very clear" },
  { id: "length", type: "choice", label: "How did the length feel?", options: ["Too short", "About right", "Too long"] },
  { id: "difficult", type: "text", label: "Was anything confusing, uncomfortable or not relevant to you?" },
  { id: "c1", type: "text", label: "" }, // C1: emotional safety and pacing
  { id: "c2", type: "text", label: "" }, // C2: anything specific to this module
  { id: "problems", type: "text", label: "Did anything not work properly?" },
  { id: "device", type: "choice", label: "What were you using?", options: ["Phone", "Tablet", "Computer"] },
];

const FINAL: FeedbackQuestion[] = [
  { id: "progress", type: "module", label: "How far did you get?" },
  { id: "overall", type: "scale", label: "Overall, how would you rate the programme?", low: "not for me", high: "excellent" },
  {
    id: "start",
    type: "scale",
    label: "How easy was it to get started, from the invitation email to your first lesson?",
    low: "very difficult",
    high: "very easy",
  },
  { id: "start-more", type: "text", short: true, label: "Would you like to say more about getting started?" },
  { id: "navigate", type: "scale", label: "How easy was it to find your way around?", low: "very difficult", high: "very easy" },
  { id: "navigate-more", type: "text", short: true, label: "Would you like to say more about finding your way around?" },
  { id: "most", type: "module", label: "Which module helped you most?" },
  { id: "least", type: "module", label: "Which module helped you least?" },
  { id: "modules-more", type: "text", short: true, label: "What made the difference?" },
  { id: "partner", type: "text", label: "How did you find working alongside your partner, including choosing what to share?" },
  { id: "c3", type: "text", label: "" }, // C3: change in understanding of themselves or each other
  { id: "c4", type: "text", label: "" }, // C4: feeling free to be honest, without pressure from a partner
  { id: "c5", type: "text", label: "" }, // C5: knowing where to find support
  { id: "c6", type: "text", label: "" }, // C6: clear that this is education, not counselling
  {
    id: "inclusive",
    type: "choice",
    label: "Did the programme feel inclusive of you and your relationship?",
    options: ["Yes", "Mostly", "No"],
  },
  { id: "inclusive-more", type: "text", short: true, label: "What would make it feel more inclusive?" },
  { id: "used", type: "choice", label: "Did you use the iPhone app, the website or both?", options: ["iPhone app", "Website", "Both"] },
  { id: "used-more", type: "text", short: true, label: "How was it to use?" },
  { id: "change", type: "text", label: "What one thing should we change before launch?" },
  { id: "recommend", type: "choice", label: "Would you recommend it to another couple?", options: ["Yes", "Maybe", "No"] },
  { id: "recommend-more", type: "text", short: true, label: "Why, or why not?" },
];

const FORMS: Record<FeedbackForm, FeedbackQuestion[]> = { general: GENERAL, module: MODULE, final: FINAL };

/** The questions people see: slots without wording are left out. */
export function questionsFor(form: FeedbackForm): FeedbackQuestion[] {
  return FORMS[form].filter((q) => q.label.trim() !== "");
}

/** What someone can pick for a "module" question. */
export function moduleOptions(question: FeedbackQuestion, moduleNames: string[]): string[] {
  return question.id === "progress" ? [PROGRESS_NOT_STARTED, ...moduleNames, PROGRESS_FINISHED] : moduleNames;
}

/** Reads and checks submitted answers. Anything that is not one of the
    offered choices is dropped. */
export function readAnswers(
  form: FeedbackForm,
  read: (id: string, max: number) => string,
  moduleNames: string[]
): { answers: FeedbackAnswers; missing: FeedbackQuestion | null } {
  const answers: FeedbackAnswers = {};
  let missing: FeedbackQuestion | null = null;
  for (const q of questionsFor(form)) {
    const raw = read(q.id, q.type === "text" ? 5000 : 200);
    const allowed =
      q.type === "text" ? null
      : q.type === "scale" ? ["1", "2", "3", "4", "5"]
      : q.type === "choice" ? q.options
      : moduleOptions(q, moduleNames);
    const value = allowed && !allowed.includes(raw) ? "" : raw;
    if (value) answers[q.id] = value;
    else if (q.required && !missing) missing = q;
  }
  return { answers, missing };
}
