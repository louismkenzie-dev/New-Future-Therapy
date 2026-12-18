import type { LessonBlock } from "@/lib/content/courses";

/* Plain-English form descriptions for every kind of lesson section, so the
   editor can show labelled boxes instead of JSON. Each field names the key
   it edits; lists and groups nest further fields. Hidden ids (exerciseId,
   question ids, option values) are never shown: existing ones are kept as
   they are, because members' saved answers depend on them, and new items
   get a fresh one when they are added. */

type Obj = Record<string, unknown>;

/** An optional box that stays folded away as an "Add a …" button until it
   is wanted, so a section only shows the boxes it uses. */
interface AddableBox {
  /** e.g. "Add a Final Statement Box". */
  addLabel?: string;
  /** What the box starts with when added, e.g. "Questions For You". */
  startWith?: string;
}

type BaseField =
  | ({ type: "text"; key: string; label: string; hint?: string; required?: boolean; placeholder?: string } & AddableBox)
  | ({ type: "area"; key: string; label: string; hint?: string; required?: boolean; rows?: number; placeholder?: string } & AddableBox)
  | {
      /** A tick box that stores true, or nothing when unticked. */
      type: "check";
      key: string;
      label: string;
      hint?: string;
    }
  | {
      /** On a journal: turns it into a paired reflection with Questions
          Together, once the editor has checked no answers would be lost. */
      type: "addTogether";
      key: string;
      label: string;
    }
  | { type: "select"; key: string; label: string; hint?: string; options: { value: string; label: string }[]; numeric?: boolean }
  | {
      /** A select whose choices come from elsewhere in the same section. */
      type: "dynamicSelect";
      key: string;
      label: string;
      hint?: string;
      choices: (root: Obj) => { value: string; label: string }[];
    }
  | { type: "icon"; key: string; label: string; required?: boolean }
  | {
      /** A pick-list of the course's written reflections (journals and
          worksheets), from the whole course rather than this section. */
      type: "exercise";
      key: string;
      label: string;
      hint?: string;
    }
  | { type: "photo"; key: string; label: string }
  | {
      /** Journal questions, each with an optional hint box beneath it.
          Edits two lists at once: `key` (the questions) and `hints`. */
      type: "questionsWithHints";
      key: string;
      label: string;
      hint?: string;
    }
  | {
      /** A list of short pieces of text. */
      type: "lines";
      key: string;
      label: string;
      itemLabel: string;
      hint?: string;
      required?: boolean;
    }
  | {
      /** A list of things, each with its own boxes. */
      type: "list";
      key: string;
      label: string;
      itemLabel: string;
      hint?: string;
      fields: FieldSpec[];
      newItem: () => Obj;
      /** A fixed number of items (e.g. the two columns of a comparison). */
      fixed?: boolean;
    }
  | {
      /** A nested set of boxes. Optional groups can be switched on and off. */
      type: "group";
      key: string;
      label: string;
      hint?: string;
      fields: FieldSpec[];
      optional?: { addLabel: string; newValue: () => Obj };
    };

export type FieldSpec = BaseField & {
  /** Only shown when this returns true for the item the field belongs to. */
  showIf?: (item: Obj) => boolean;
};

/** A written reflection elsewhere in the course, for "exercise" fields. */
export interface ExerciseChoice {
  value: string;
  label: string;
}

export interface Photo {
  src: string;
  label: string;
}

/** The photos in public/photos that a Photo section can use. */
export const PRACTICE_PHOTOS: Photo[] = [
  { src: "/photos/twins-laptop.jpg", label: "Both of us at a laptop" },
  { src: "/photos/therapist-green-portrait.jpg", label: "Green blouse, portrait" },
  { src: "/photos/therapist-green-session.jpg", label: "Green blouse, in session" },
  { src: "/photos/therapist-white-armchair.jpg", label: "White top, in the armchair" },
  { src: "/photos/therapist-white-armchair-wide.jpg", label: "White top, in the armchair (wide)" },
  { src: "/photos/therapist-white-profile.jpg", label: "White top, side profile" },
];

export function newId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

const LINE_HINT =
  "Press Enter to start a new line, and it will show as a new line on the site.";
const PARA_HINT =
  "Press Enter for a new line. Leave an empty line between paragraphs. Start a line with a dash and a space (- ) to make a bullet point.";

const heading = (label = "Heading"): FieldSpec => ({ type: "text", key: "heading", label, hint: "Optional." });
const intro = (): FieldSpec => ({ type: "area", key: "intro", label: "Introduction", hint: `Optional. ${LINE_HINT}`, rows: 3 });
/** The statement beneath a set of cards, so nobody has to add a card just
   to say one closing thing. */
const noteBelow = (what: string): FieldSpec => ({
  type: "area",
  key: "note",
  label: `Statement underneath the ${what}`,
  hint: `Optional. Shown as ordinary text below the ${what}, not as another one. ${LINE_HINT}`,
  rows: 3,
});
/** The final statement box at the bottom of a reflection. */
const finalStatement = (): FieldSpec => ({
  type: "area",
  key: "statement",
  label: "Final statement box",
  hint: `Shown in its own green box at the very bottom. Empty it to take the box away. ${LINE_HINT}`,
  rows: 3,
  addLabel: "Add a final statement box",
});
/** A hint under a question, and whether it sits in its own Hint box. */
const hintFields = (plainNote: string): FieldSpec[] => [
  {
    type: "area",
    key: "hint",
    label: "Hint",
    hint: "Help shown under the question. Empty it to take the hint away.",
    rows: 2,
    addLabel: "Add a hint box",
  },
  {
    type: "check",
    key: "hintBox",
    label: "Show the hint in its own Hint box",
    hint: `Ticked: the hint sits in a small green box headed “Hint”. Unticked: ${plainNote}`,
    showIf: (q) => typeof q.hint === "string" && q.hint.trim() !== "",
  },
];

const title = (label = "Title"): FieldSpec => ({ type: "text", key: "title", label, required: true });

/** Buttons that open the member's own answers to an earlier exercise. */
const lookBack = (): FieldSpec => ({
  type: "list",
  key: "lookBack",
  label: "Buttons back to earlier answers",
  itemLabel: "Button",
  hint: "Optional. Each button opens the member's own saved answers to an earlier reflection, in a pop-up they can read without leaving this lesson.",
  fields: [
    { type: "text", key: "label", label: "Button wording", required: true, placeholder: "e.g. My Part 2 answers" },
    { type: "exercise", key: "exerciseId", label: "Which earlier reflection it opens" },
  ],
  newItem: () => ({ label: "", exerciseId: "" }),
});

const fieldTypeOptions = (withChoices = true) => [
  { value: "text", label: "Written answer" },
  { value: "scale", label: "Scale (pick one point on a line)" },
  ...(withChoices ? [{ value: "choices", label: "Tick boxes (pick any)" }] : []),
];

export interface SectionSpec {
  label: string;
  /** One line shown in the "Add a Section" menu. */
  description: string;
  fields: FieldSpec[];
  /** A new, empty section of this kind. Omitted kinds cannot be added here. */
  template?: () => Obj;
}

export const SECTION_SPECS: Record<string, SectionSpec> = {
  video: {
    label: "Video",
    description: "A video, uploaded from your computer.",
    fields: [{ type: "text", key: "title", label: "Title", hint: "Optional. Shown above the video." }],
    template: () => ({ kind: "video", title: "", playbackId: "", durationSeconds: 0 }),
  },
  audio: {
    label: "Audio",
    description: "An audio-only practice.",
    fields: [title()],
    template: () => ({ kind: "audio", title: "", playbackId: "", durationSeconds: 0 }),
  },
  prose: {
    label: "Text",
    description: "A few paragraphs of reading.",
    fields: [heading(), { type: "area", key: "body", label: "Text", hint: PARA_HINT, required: true, rows: 8 }],
    template: () => ({ kind: "prose", heading: "", body: "" }),
  },
  quote: {
    label: "Quote",
    description: "A pull quote in large italic type.",
    fields: [
      { type: "area", key: "text", label: "Quote", required: true, rows: 3 },
      { type: "text", key: "attribution", label: "Who said it", hint: "Optional." },
    ],
    template: () => ({ kind: "quote", text: "" }),
  },
  callout: {
    label: "Callout",
    description: "A short highlighted band, or a statement box with no heading.",
    fields: [
      { type: "text", key: "title", label: "Heading", hint: "Optional. Leave empty for a statement box: just the text, in a green box." },
      { type: "area", key: "body", label: "Text", required: true, hint: PARA_HINT },
      { type: "icon", key: "icon", label: "Icon" },
      {
        type: "select",
        key: "tone",
        label: "Colour",
        options: [
          { value: "", label: "Soft green (most callouts)" },
          { value: "dark", label: "Dark green (safety notes only)" },
        ],
      },
    ],
    template: () => ({ kind: "callout", title: "", body: "" }),
  },
  photo: {
    label: "Photo",
    description: "One of the practice photos.",
    fields: [
      { type: "photo", key: "src", label: "Photo" },
      { type: "text", key: "alt", label: "Describe the photo", hint: "Read aloud to people using screen readers, e.g. “Laura and Esther at a laptop, smiling”.", required: true },
      { type: "text", key: "caption", label: "Caption", hint: "Optional. Shown beneath the photo." },
    ],
    template: () => ({ kind: "photo", src: "/photos/twins-laptop.jpg", alt: "" }),
  },
  iconCards: {
    label: "Icon cards",
    description: "A grid of small cards, each with an icon.",
    fields: [
      heading(),
      intro(),
      {
        type: "select",
        key: "columns",
        label: "Cards per row (on a computer)",
        numeric: true,
        options: [
          { value: "2", label: "2" },
          { value: "3", label: "3" },
          { value: "4", label: "4" },
        ],
      },
      {
        type: "list",
        key: "items",
        label: "Cards",
        itemLabel: "Card",
        fields: [
          { type: "icon", key: "icon", label: "Icon", required: true },
          { type: "text", key: "title", label: "Card title", required: true },
          { type: "area", key: "body", label: "Card text", hint: "Optional.", rows: 2 },
        ],
        newItem: () => ({ icon: "leaf", title: "", body: "" }),
      },
      noteBelow("cards"),
    ],
    template: () => ({ kind: "iconCards", heading: "", items: [{ icon: "leaf", title: "", body: "" }] }),
  },
  flow: {
    label: "Journey (steps)",
    description: "Numbered steps, one after another.",
    fields: [
      heading(),
      intro(),
      {
        type: "list",
        key: "steps",
        label: "Steps",
        itemLabel: "Step",
        fields: [
          { type: "icon", key: "icon", label: "Icon", required: true },
          { type: "text", key: "title", label: "Step title", required: true },
          { type: "area", key: "body", label: "Step text", hint: "Optional.", rows: 2 },
        ],
        newItem: () => ({ icon: "leaf", title: "", body: "" }),
      },
      {
        type: "area",
        key: "note",
        label: "Text underneath the steps",
        hint: `Optional. Shown below all the steps, not inside any one step. ${PARA_HINT} Put two stars either side of words to make them bold, like **Remember:**`,
        rows: 3,
      },
    ],
    template: () => ({ kind: "flow", heading: "", steps: [{ icon: "leaf", title: "" }] }),
  },
  accordion: {
    label: "Click-to-open sections",
    description: "Titles that open to reveal more text.",
    fields: [
      heading(),
      intro(),
      {
        type: "list",
        key: "items",
        label: "Sections",
        itemLabel: "Section",
        fields: [
          { type: "text", key: "title", label: "Title", required: true },
          { type: "area", key: "body", label: "Text shown when opened", required: true, hint: PARA_HINT, rows: 4 },
          { type: "icon", key: "icon", label: "Icon" },
        ],
        newItem: () => ({ title: "", body: "" }),
      },
      noteBelow("sections"),
    ],
    template: () => ({ kind: "accordion", heading: "", items: [{ title: "", body: "" }] }),
  },
  contrast: {
    label: "Two columns",
    description: "Two lists side by side, e.g. “Instead of saying” and “Try”.",
    fields: [
      heading(),
      intro(),
      {
        type: "list",
        key: "columns",
        label: "Columns",
        itemLabel: "Column",
        fixed: true,
        fields: [
          { type: "text", key: "label", label: "Column title", required: true, hint: "Keep it short, e.g. “Deposits”. It shows in small capital letters." },
          {
            type: "area",
            key: "description",
            label: "Description under the title",
            hint: `Optional. Shown in its own small box under the column title, in ordinary sentence-case text. ${LINE_HINT}`,
            rows: 2,
          },
          { type: "lines", key: "items", label: "Points", itemLabel: "Point", required: true },
          {
            type: "select",
            key: "tone",
            label: "Style",
            options: [
              { value: "", label: "Plain (the “instead of” side)" },
              { value: "sage", label: "Green (the encouraged side)" },
            ],
          },
          { type: "icon", key: "icon", label: "Icon" },
        ],
        newItem: () => ({ label: "", items: [] }),
      },
      {
        type: "select",
        key: "speechMarks",
        label: "Speech marks",
        hint: "Choose “No” when the points are instructions or descriptions rather than things someone says. Speech marks you type yourself always show.",
        options: [
          { value: "", label: "Yes, put speech marks around each point" },
          { value: "off", label: "No, show the words as written" },
        ],
      },
      noteBelow("columns"),
    ],
    template: () => ({
      kind: "contrast",
      heading: "",
      columns: [
        { label: "", items: [""] },
        { label: "", items: [""], tone: "sage" },
      ],
    }),
  },
  flipCards: {
    label: "Flip cards",
    description: "Cards that turn over on tap to show the other side.",
    fields: [
      heading(),
      intro(),
      {
        type: "list",
        key: "items",
        label: "Cards",
        itemLabel: "Card",
        fields: [
          { type: "text", key: "frontLabel", label: "Front label", placeholder: "You", hint: "Optional. Shown small above the front text. Leave empty for “You”." },
          { type: "area", key: "front", label: "Front text", required: true, rows: 2 },
          { type: "text", key: "backLabel", label: "Back label", placeholder: "Your partner", hint: "Optional. Leave empty for “Your partner”." },
          { type: "area", key: "back", label: "Back text", required: true, rows: 2 },
        ],
        newItem: () => ({ front: "", back: "" }),
      },
      {
        type: "select",
        key: "speechMarks",
        label: "Speech marks",
        hint: "Choose “No” when the cards are instructions or descriptions rather than things someone says. Speech marks you type yourself always show.",
        options: [
          { value: "", label: "Yes, put speech marks around each card" },
          { value: "off", label: "No, show the words as written" },
        ],
      },
      noteBelow("cards"),
    ],
    template: () => ({ kind: "flipCards", heading: "", items: [{ front: "", back: "" }] }),
  },
  tapChoice: {
    label: "Tap-to-answer",
    description: "A gentle question with answers to tap. Never scored.",
    fields: [
      title(),
      intro(),
      {
        type: "list",
        key: "questions",
        label: "Questions",
        itemLabel: "Question",
        hint: "Usually just one question.",
        fields: [
          { type: "area", key: "text", label: "Question", required: true, rows: 2 },
          {
            type: "list",
            key: "options",
            label: "Answers to tap",
            itemLabel: "Answer",
            fields: [
              { type: "text", key: "label", label: "Answer (what they tap)", required: true },
              { type: "area", key: "response", label: "What we say back when they tap it", rows: 3 },
            ],
            newItem: () => ({ value: newId("answer"), label: "", response: "" }),
          },
        ],
        newItem: () => ({
          id: newId("question"),
          text: "",
          options: [{ value: newId("answer"), label: "", response: "" }],
        }),
      },
      {
        type: "area",
        key: "closing",
        label: "Closing note at the bottom",
        hint: `Optional. Shown as ordinary text at the bottom of the card, after the answers. Put words between single stars (*like this*) to show them in italics. ${LINE_HINT}`,
        rows: 3,
      },
    ],
    template: () => ({
      kind: "tapChoice",
      exerciseId: newId("tap"),
      title: "",
      questions: [{ id: newId("question"), text: "", options: [{ value: newId("answer"), label: "", response: "" }] }],
    }),
  },
  pairedReflection: {
    label: "Paired reflection",
    description: "Questions each partner answers alone, then questions to talk through together.",
    fields: [
      { type: "text", key: "eyebrow", label: "Small label above the title", hint: "Optional, e.g. “Part 1”." },
      title(),
      intro(),
      {
        type: "select",
        key: "order",
        label: "Which half comes first",
        options: [
          { value: "", label: "On your own first, then together" },
          { value: "togetherFirst", label: "Together first, then on your own" },
        ],
      },
      {
        type: "group",
        key: "individual",
        label: "On your own",
        fields: [
          { type: "text", key: "title", label: "Title", required: true, placeholder: "Questions for you" },
          { type: "area", key: "intro", label: "Introduction", hint: "Optional.", rows: 2 },
          {
            type: "list",
            key: "questions",
            label: "Questions",
            itemLabel: "Question",
            fields: [
              { type: "area", key: "label", label: "Question", required: true, rows: 2 },
              ...hintFields("it shows as ordinary text under the question."),
              {
                type: "group",
                key: "scale",
                label: "1 to 10 slider",
                hint: "Adds a slider above the written answer.",
                fields: [
                  { type: "text", key: "low", label: "Words at the low end", required: true },
                  { type: "text", key: "high", label: "Words at the high end", required: true },
                ],
                optional: { addLabel: "Add a 1 to 10 slider", newValue: () => ({ low: "", high: "" }) },
              },
            ],
            newItem: () => ({ id: newId("q"), label: "", hintBox: true }),
          },
        ],
      },
      {
        type: "group",
        key: "together",
        label: "Together",
        fields: [
          { type: "text", key: "title", label: "Title", required: true, placeholder: "Questions together" },
          { type: "area", key: "intro", label: "Introduction", hint: "Optional.", rows: 2 },
          { type: "lines", key: "steps", label: "How to come back together", itemLabel: "Step", hint: "Optional." },
          {
            type: "list",
            key: "questions",
            label: "Questions to talk through",
            itemLabel: "Question",
            fields: [
              { type: "area", key: "label", label: "Question", required: true, rows: 2 },
              ...hintFields("it shows as ordinary text under the question."),
            ],
            newItem: () => ({ id: newId("together"), label: "", hintBox: true }),
          },
        ],
      },
      { type: "area", key: "revealNote", label: "Note under the side-by-side answers", hint: "Optional.", rows: 2 },
      {
        type: "group",
        key: "closing",
        label: "Closing quote",
        hint: "Shown as a quote in speech marks. To credit someone, put their name on its own last line starting with a dash, e.g. — Laura & Esther, NewFuture Therapy",
        fields: [{ type: "area", key: "text", label: "Closing line", required: true, rows: 2 }],
        optional: { addLabel: "Add a closing quote", newValue: () => ({ text: "" }) },
      },
      finalStatement(),
    ],
    template: () => ({
      kind: "pairedReflection",
      exerciseId: newId("reflection"),
      title: "",
      individual: { title: "Questions for you", questions: [{ id: newId("q"), label: "" }] },
      together: { title: "Questions together", questions: [] },
    }),
  },
  journal: {
    label: "Private journal",
    description: "Free writing that only the member can see.",
    fields: [
      title(),
      intro(),
      {
        type: "text",
        key: "questionsTitle",
        label: "Questions for you box: heading",
        hint: "The questions sit in their own box under this heading. Empty it to take the box away.",
        addLabel: "Add a Questions for you box",
        startWith: "Questions for you",
      },
      { type: "questionsWithHints", key: "prompts", label: "Questions" },
      finalStatement(),
      lookBack(),
      { type: "addTogether", key: "together", label: "Questions together" },
    ],
    template: () => ({ kind: "journal", exerciseId: newId("journal"), title: "", prompts: [""] }),
  },
  sharedJournal: {
    label: "Shareable journal",
    description: "Free writing the member may choose to share with their partner.",
    fields: [
      title(),
      intro(),
      {
        type: "text",
        key: "questionsTitle",
        label: "Questions for you box: heading",
        hint: "The questions sit in their own box under this heading. Empty it to take the box away.",
        addLabel: "Add a Questions for you box",
        startWith: "Questions for you",
      },
      { type: "questionsWithHints", key: "prompts", label: "Questions" },
      finalStatement(),
      { type: "text", key: "partnerNote", label: "Note shown to the partner", placeholder: "Shared with you, in their own words." },
      lookBack(),
      { type: "addTogether", key: "together", label: "Questions together" },
    ],
    template: () => ({
      kind: "sharedJournal",
      exerciseId: newId("journal"),
      title: "",
      prompts: [""],
      partnerNote: "Shared with you, in their own words.",
    }),
  },
  checkin: {
    label: "Check-in",
    description: "Sliders and short answers, just for the member.",
    fields: [
      title(),
      intro(),
      {
        type: "select",
        key: "cadence",
        label: "How often",
        options: [
          { value: "", label: "No reminder" },
          { value: "once", label: "Once" },
          { value: "weekly", label: "Weekly" },
          { value: "monthly", label: "Monthly" },
        ],
      },
      {
        type: "list",
        key: "fields",
        label: "Questions",
        itemLabel: "Question",
        fields: [
          { type: "area", key: "label", label: "Question", required: true, rows: 2 },
          { type: "select", key: "type", label: "How they answer", options: fieldTypeOptions() },
          {
            type: "lines",
            key: "options",
            label: "Choices",
            itemLabel: "Choice",
            hint: "To put a small bold heading over a group of tick boxes, add it as its own choice between single stars, e.g. *Movement and physical activity*. It shows as a heading, not a tick box.",
            showIf: (f) => f.type === "choices" || f.type === "scale",
          },
        ],
        newItem: () => ({ id: newId("field"), label: "", type: "text" }),
      },
      finalStatement(),
    ],
    template: () => ({
      kind: "checkin",
      exerciseId: newId("checkin"),
      title: "",
      fields: [{ id: newId("field"), label: "", type: "text" }],
    }),
  },
  worksheet: {
    label: "Worksheet",
    description: "A mix of written answers, scales and tick boxes.",
    fields: [
      title(),
      intro(),
      {
        type: "list",
        key: "fields",
        label: "Questions",
        itemLabel: "Question",
        fields: [
          { type: "text", key: "section", label: "Section heading above this question", hint: "Optional." },
          { type: "area", key: "label", label: "Question", required: true, rows: 2 },
          ...hintFields("it shows as small text under the question."),
          { type: "select", key: "type", label: "How they answer", options: fieldTypeOptions() },
          {
            type: "lines",
            key: "options",
            label: "Choices",
            itemLabel: "Choice",
            hint: "To put a small bold heading over a group of tick boxes, add it as its own choice between single stars, e.g. *Movement and physical activity*. It shows as a heading, not a tick box.",
            showIf: (f) => f.type === "choices" || f.type === "scale",
          },
        ],
        newItem: () => ({ id: newId("field"), label: "", type: "text", hintBox: true }),
      },
      {
        type: "group",
        key: "coupleSection",
        label: "Together section",
        fields: [
          { type: "text", key: "title", label: "Title", required: true },
          { type: "area", key: "intro", label: "Introduction", rows: 2 },
          { type: "lines", key: "groundRules", label: "Ground rules", itemLabel: "Rule" },
          {
            type: "list",
            key: "fields",
            label: "Questions to answer together",
            itemLabel: "Question",
            fields: [
              { type: "area", key: "label", label: "Question", required: true, rows: 2 },
              {
                type: "area",
                key: "hint",
                label: "Hint",
                hint: "Shown in a small Hint box under the question. Empty it to take the box away.",
                rows: 2,
                addLabel: "Add a hint box",
              },
            ],
            newItem: () => ({ id: newId("together"), label: "" }),
          },
        ],
        optional: {
          addLabel: "Add a together section",
          newValue: () => ({ title: "Together", intro: "", groundRules: [], fields: [] }),
        },
      },
      { type: "text", key: "partnerNote", label: "Note shown to the partner", placeholder: "Shared with you, in their own words." },
      {
        type: "group",
        key: "closing",
        label: "Closing",
        fields: [
          { type: "text", key: "heading", label: "Heading" },
          { type: "area", key: "body", label: "Text", rows: 3 },
          { type: "area", key: "question", label: "Question to take away", hint: "Optional. Leave empty to leave it out.", rows: 2 },
          { type: "area", key: "pull", label: "Final line", hint: "Optional. Leave empty to leave it out.", rows: 2 },
        ],
        optional: {
          addLabel: "Add a closing",
          newValue: () => ({ heading: "", body: "", question: "", pull: "" }),
        },
      },
      finalStatement(),
    ],
    template: () => ({
      kind: "worksheet",
      exerciseId: newId("worksheet"),
      title: "",
      fields: [{ id: newId("field"), label: "", type: "text" }],
      partnerNote: "Shared with you, in their own words.",
    }),
  },
  quiz: {
    label: "Self-assessment",
    description: "Questions whose answers lean towards a gentle profile, never a score.",
    fields: [
      title(),
      { type: "area", key: "intro", label: "Introduction", rows: 3 },
      {
        type: "list",
        key: "profiles",
        label: "Profiles (what the answers can lean towards)",
        itemLabel: "Profile",
        fields: [
          { type: "text", key: "title", label: "Profile name", required: true },
          { type: "area", key: "description", label: "Description", rows: 3 },
        ],
        newItem: () => ({ id: newId("profile"), title: "", description: "" }),
      },
      {
        type: "list",
        key: "questions",
        label: "Questions",
        itemLabel: "Question",
        fields: [
          { type: "area", key: "text", label: "Question", required: true, rows: 2 },
          {
            type: "list",
            key: "options",
            label: "Answers",
            itemLabel: "Answer",
            fields: [
              { type: "text", key: "label", label: "Answer", required: true },
              {
                type: "dynamicSelect",
                key: "value",
                label: "Leans towards",
                choices: (root) =>
                  (Array.isArray(root.profiles) ? (root.profiles as Obj[]) : []).map((p, i) => ({
                    value: String(p.id ?? ""),
                    label: String(p.title || `Profile ${i + 1}`),
                  })),
              },
            ],
            newItem: () => ({ value: "", label: "" }),
          },
        ],
        newItem: () => ({ id: newId("q"), text: "", options: [] }),
      },
    ],
  },
  download: {
    label: "Download",
    description: "A PDF worksheet to download.",
    fields: [
      title(),
      { type: "area", key: "description", label: "Description", rows: 2 },
      { type: "text", key: "fileLabel", label: "Button text", placeholder: "Download (PDF)" },
    ],
  },
};

export function sectionLabel(kind: string): string {
  return SECTION_SPECS[kind]?.label ?? kind;
}

/** A new section of the given kind, ready to fill in. */
export function newSection(kind: string): LessonBlock | null {
  const make = SECTION_SPECS[kind]?.template;
  return make ? (make() as unknown as LessonBlock) : null;
}

/** What the "Add a Section" menu offers: every section kind, plus ready-made
   boxes that are an existing kind filled in a particular way. */
export interface AddChoice {
  value: string;
  label: string;
  description: string;
  make: () => Obj;
}

const PRESETS: Record<string, AddChoice> = {
  callout: {
    value: "statementBox",
    label: "Statement box",
    description: "A statement on its own in a green box, with no heading.",
    make: () => ({ kind: "callout", title: "", body: "" }),
  },
};

export const ADD_CHOICES: AddChoice[] = Object.entries(SECTION_SPECS).flatMap(([kind, spec]) => {
  if (!spec.template) return [];
  const own: AddChoice = { value: kind, label: spec.label, description: spec.description, make: spec.template };
  return PRESETS[kind] ? [own, PRESETS[kind]] : [own];
});

/** A journal turned into a paired reflection, so it can have Questions
   Together. Its questions, hints, heading and final statement carry across;
   the exercise id stays the same. Only safe while nobody has saved answers
   to it, because journal answers are stored by position, not by question. */
export function journalToPaired(journal: Obj): Obj {
  const prompts = Array.isArray(journal.prompts) ? (journal.prompts as unknown[]).map((p) => String(p ?? "")) : [];
  const hints = Array.isArray(journal.hints) ? (journal.hints as unknown[]).map((h) => String(h ?? "")) : [];
  const out: Obj = {
    kind: "pairedReflection",
    exerciseId: journal.exerciseId,
    title: journal.title ?? "",
    individual: {
      title: (typeof journal.questionsTitle === "string" && journal.questionsTitle.trim()) || "Questions for you",
      questions: prompts.map((label, i) => {
        const q: Obj = { id: newId("q"), label };
        if (hints[i]?.trim()) {
          q.hint = hints[i];
          q.hintBox = true;
        }
        return q;
      }),
    },
    together: { title: "Questions together", questions: [{ id: newId("together"), label: "", hintBox: true }] },
  };
  if (typeof journal.intro === "string" && journal.intro.trim()) out.intro = journal.intro;
  if (typeof journal.statement === "string" && journal.statement.trim()) out.statement = journal.statement;
  return out;
}
