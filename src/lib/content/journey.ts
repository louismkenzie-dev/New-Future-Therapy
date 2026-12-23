/* Our Journey: the members' own journal. Every word on it that the team can
   change, and the prompts to write to, grouped by what the entry is about.
   Shared by the website (/learn/journey) and the app (/api/app/journey), so
   the two always offer the same words.

   This file holds the original wording. The team edits it in Admin, Journal;
   their changes are saved separately (src/lib/journey/copy.ts) and laid over
   the originals by mergeJourneyCopy, so anything they have not touched still
   comes from here.

   Copy rules: British English, no contractions, never gendered, every
   relationship structure and every stage of adult life equally. */

export type JourneyTopic = "each_other" | "yourself" | "the_course" | "free";
export type JourneyPromptTopic = Exclude<JourneyTopic, "free">;

export interface JourneyTopicPrompts {
  /** Fixed: saved with every entry, so it never changes with the label. */
  id: JourneyPromptTopic;
  label: string;
  detail: string;
  prompts: string[];
}

const ORIGINAL_TOPICS: JourneyTopicPrompts[] = [
  {
    id: "each_other",
    label: "Each other",
    detail: "How you are feeling about your partner and your relationship.",
    prompts: [
      "A moment recently when I felt close to my partner, and what made it feel that way.",
      "Something I would like my partner to understand about me.",
      "What I would like more of in our relationship.",
      "Something my partner did lately that I appreciated, and whether I told them.",
      "A conversation that did not go the way I hoped, and what I wish had happened.",
    ],
  },
  {
    id: "yourself",
    label: "Yourself",
    detail: "What you are noticing in yourself: feelings, needs and patterns.",
    prompts: [
      "How I am really feeling today, and where I notice it in my body.",
      "What I notice about how I respond when we disagree.",
      "Something I need at the moment that I find hard to ask for.",
      "A pattern I keep noticing in myself, and when it tends to show up.",
      "Something I am proud of in how I have handled things lately.",
    ],
  },
  {
    id: "the_course",
    label: "The course",
    detail: "What the programme is bringing up for you.",
    prompts: [
      "What has stayed with me from the programme this week?",
      "An idea from a lesson that changed how I see something.",
      "Something from the course I would like to try in everyday life.",
      "A part of the course that felt difficult, and why it might have felt that way.",
      "What I would like to talk about with my partner after this module.",
    ],
  },
];

/** The single pieces of wording, by where they appear on the page. */
const ORIGINAL_TEXT = {
  eyebrow: "Your private journal",
  pageTitle: "Our journey",
  lede: "A place to write about how you are feeling about each other, yourself and the course. Your entries are private to you only. Your partner and the NewFuture Therapy team cannot read them.",
  newEyebrow: "New entry",
  newHeading: "What is on your mind?",
  newIntro: "Choose a prompt if it helps, or simply write in your own words. Entries are private to you.",
  placeholder: "Write as much or as little as you like.",
  saveButton: "Save to Our journey",
  savedMessage: "Saved to Our journey. It is private to you.",
  entriesHeading: "Your entries",
  freeLabel: "In my own words",
  reflectLead: "Reflect on this entry in the New Future Therapy app.",
  reflectText:
    "NewFuture Reflections asks gentle questions to help you say more about what you wrote. It runs privately on your iPhone, so it is only available in the app.",
  lessonsHeading: "From your lessons",
  lessonsIntro: "The journal questions you have answered inside the course. Open the lesson to change them.",
  earlierHeading: "Earlier conversations",
  earlierIntro:
    "Conversations you had with NewFuture Reflections on the website before it moved into the app. You can read or delete them.",
  nudgeText:
    "Want to think about this some more? Write about it in Our journey. In the NewFuture Wellbeing app, NewFuture Reflections can ask gentle questions to help you say more.",
  nudgeButton: "Write in Our journey",
};

export type JourneyTextKey = keyof typeof ORIGINAL_TEXT;
export type JourneyCopy = Record<JourneyTextKey, string> & { topics: JourneyTopicPrompts[] };
/** What the team has changed: only the pieces that differ from the originals. */
export type JourneyCopyChanges = Partial<JourneyCopy>;

export const JOURNEY_ORIGINAL_COPY: JourneyCopy = { ...ORIGINAL_TEXT, topics: ORIGINAL_TOPICS };

/* ------------------------------ The editor ------------------------------ */

export interface JourneyTextField {
  key: JourneyTextKey;
  label: string;
  max: number;
  /** A paragraph: typed line breaks are kept. Otherwise one line. */
  paragraph?: boolean;
  help?: string;
  /** "both": the iPhone app shows it too. */
  where: "both" | "website";
}

export interface JourneyFieldGroup {
  id: string;
  title: string;
  intro: string;
  fields: JourneyTextField[];
}

const PRIVACY_HELP = "This makes a promise about privacy. Please keep that part true if you reword it.";

export const JOURNEY_FIELD_GROUPS: JourneyFieldGroup[] = [
  {
    id: "top",
    title: "Top of the page",
    intro: "The first thing members see when they open the journal.",
    fields: [
      { key: "eyebrow", label: "Small line above the title", max: 60, where: "both" },
      {
        key: "pageTitle",
        label: "Title",
        max: 60,
        where: "both",
        help: "The menu keeps the name “Our journey”. Ask Louis if you would like the menu name changed too.",
      },
      { key: "lede", label: "Blurb under the title", max: 600, paragraph: true, where: "both", help: PRIVACY_HELP },
    ],
  },
  {
    id: "new",
    title: "New entry box",
    intro: "Where members choose a prompt or write in their own words.",
    fields: [
      { key: "newEyebrow", label: "Small line above the heading", max: 60, where: "both" },
      { key: "newHeading", label: "Heading", max: 80, where: "website" },
      { key: "newIntro", label: "Blurb under the heading", max: 400, paragraph: true, where: "website", help: PRIVACY_HELP },
      { key: "placeholder", label: "Faint text in the empty writing box", max: 120, where: "website" },
      { key: "saveButton", label: "Save button", max: 40, where: "both" },
      { key: "savedMessage", label: "Message after saving", max: 160, where: "both", help: PRIVACY_HELP },
    ],
  },
  {
    id: "entries",
    title: "Saved entries",
    intro: "The list of what a member has written.",
    fields: [
      { key: "entriesHeading", label: "Heading", max: 60, where: "both" },
      {
        key: "freeLabel",
        label: "Label on an entry written without a prompt",
        max: 40,
        where: "both",
      },
      { key: "reflectLead", label: "Note about the app: first sentence, in bold", max: 120, where: "website" },
      {
        key: "reflectText",
        label: "Note about the app: the rest",
        max: 400,
        paragraph: true,
        where: "website",
        help: PRIVACY_HELP,
      },
    ],
  },
  {
    id: "lessons",
    title: "Lesson answers and earlier conversations",
    intro: "Shown further down the page, only to members who have some.",
    fields: [
      { key: "lessonsHeading", label: "Lesson answers: heading", max: 60, where: "both" },
      { key: "lessonsIntro", label: "Lesson answers: blurb", max: 400, paragraph: true, where: "website" },
      { key: "earlierHeading", label: "Earlier conversations: heading", max: 60, where: "website" },
      { key: "earlierIntro", label: "Earlier conversations: blurb", max: 400, paragraph: true, where: "website" },
    ],
  },
  {
    id: "nudge",
    title: "Invitation inside lessons",
    intro: "Shown under a worksheet or shared activity once a member has saved it.",
    fields: [
      { key: "nudgeText", label: "Invitation", max: 400, paragraph: true, where: "website" },
      { key: "nudgeButton", label: "Button", max: 40, where: "website" },
    ],
  },
];

export const JOURNEY_TOPIC_LIMITS = { label: 30, detail: 200, prompt: 300, prompts: 12 } as const;

/* ------------------------- Checking and merging ------------------------- */

const FIELDS = JOURNEY_FIELD_GROUPS.flatMap((g) => g.fields.map((f) => ({ ...f, group: g.title })));

function clean(value: unknown, paragraph = false): string {
  if (typeof value !== "string") return "";
  if (!paragraph) return value.replace(/\s+/g, " ").trim();
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Tidies what the editor sent, or says in plain words what needs fixing. */
export function readJourneyCopy(input: unknown): { copy: JourneyCopy } | { problem: string } {
  if (!isRecord(input) || !Array.isArray(input.topics)) return { problem: "Something was missing. Please refresh the page and try again." };

  const text = {} as Record<JourneyTextKey, string>;
  for (const field of FIELDS) {
    const value = clean(input[field.key], field.paragraph);
    const name = `“${field.label}” in “${field.group}”`;
    if (!value) return { problem: `${name} is empty. Please write something, or use the original wording.` };
    if (value.length > field.max) return { problem: `${name} is too long. The most it can hold is ${field.max} characters.` };
    text[field.key] = value;
  }

  const topics: JourneyTopicPrompts[] = [];
  for (const raw of input.topics) {
    const original = isRecord(raw) ? ORIGINAL_TOPICS.find((t) => t.id === raw.id) : undefined;
    if (!isRecord(raw) || !original || topics.some((t) => t.id === original.id)) {
      return { problem: "The prompt themes did not come through properly. Please refresh the page and try again." };
    }
    const label = clean(raw.label);
    const detail = clean(raw.detail);
    const prompts = (Array.isArray(raw.prompts) ? raw.prompts : []).map((p) => clean(p)).filter(Boolean);
    const name = `“${label || original.label}”`;
    if (!label) return { problem: `The button for the ${name} theme is empty. Please give it a name.` };
    if (label.length > JOURNEY_TOPIC_LIMITS.label) return { problem: `The button name ${name} is too long. The most it can hold is ${JOURNEY_TOPIC_LIMITS.label} characters.` };
    if (!detail) return { problem: `The blurb for the ${name} theme is empty. Please write something, or use the original wording.` };
    if (detail.length > JOURNEY_TOPIC_LIMITS.detail) return { problem: `The blurb for the ${name} theme is too long. The most it can hold is ${JOURNEY_TOPIC_LIMITS.detail} characters.` };
    if (prompts.length === 0) return { problem: `The ${name} theme needs at least one prompt.` };
    if (prompts.length > JOURNEY_TOPIC_LIMITS.prompts) return { problem: `The ${name} theme can have up to ${JOURNEY_TOPIC_LIMITS.prompts} prompts.` };
    if (prompts.some((p) => p.length > JOURNEY_TOPIC_LIMITS.prompt)) return { problem: `A prompt in the ${name} theme is too long. The most it can hold is ${JOURNEY_TOPIC_LIMITS.prompt} characters.` };
    if (new Set(prompts).size !== prompts.length) return { problem: `The ${name} theme has the same prompt twice. Please change or remove one.` };
    topics.push({ id: original.id, label, detail, prompts });
  }
  if (topics.length !== ORIGINAL_TOPICS.length) return { problem: "A prompt theme is missing. Please refresh the page and try again." };

  return { copy: { ...text, topics } };
}

const sameTopics = (a: JourneyTopicPrompts[], b: JourneyTopicPrompts[]): boolean =>
  a.length === b.length &&
  a.every((topic, i) => {
    const other = b[i];
    return (
      topic.id === other.id &&
      topic.label === other.label &&
      topic.detail === other.detail &&
      topic.prompts.length === other.prompts.length &&
      topic.prompts.every((p, n) => p === other.prompts[n])
    );
  });

/** Only the pieces that differ from the originals. */
export function journeyCopyChanges(copy: JourneyCopy): JourneyCopyChanges {
  const changes: JourneyCopyChanges = {};
  for (const { key } of FIELDS) if (copy[key] !== ORIGINAL_TEXT[key]) changes[key] = copy[key];
  if (!sameTopics(copy.topics, ORIGINAL_TOPICS)) changes.topics = copy.topics;
  return changes;
}

/** The team's changes laid over the originals. Anything saved that no longer
   passes the checks is ignored, so members always see complete wording. */
export function mergeJourneyCopy(changes: unknown): JourneyCopy {
  if (!isRecord(changes)) return JOURNEY_ORIGINAL_COPY;
  let merged: JourneyCopy = JOURNEY_ORIGINAL_COPY;
  for (const key of [...FIELDS.map((f) => f.key), "topics"] as const) {
    if (!(key in changes)) continue;
    const result = readJourneyCopy({ ...merged, [key]: changes[key] });
    if ("copy" in result) merged = result.copy;
  }
  return merged;
}

export function journeyTopicLabel(copy: JourneyCopy, topic: JourneyTopic): string {
  return copy.topics.find((t) => t.id === topic)?.label ?? copy.freeLabel;
}

export const JOURNEY_MAX_CHARS = 10_000;

export function isJourneyTopic(value: unknown): value is JourneyTopic {
  return value === "each_other" || value === "yourself" || value === "the_course" || value === "free";
}
