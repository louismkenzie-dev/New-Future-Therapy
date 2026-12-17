/* Course content model. Content lives in code (like helpAreas.ts); all
   member data — progress, responses, reactions — lives in Supabase. */

export interface PairedQuestion {
  id: string;
  label: string;
  /** The therapists' follow-on prompts, shown beneath the question. */
  hint?: string;
  /** true shows the hint in its own "Hint" box rather than as plain text. */
  hintBox?: boolean;
  /** Adds a 1–10 slider above the written answer. */
  scale?: { low: string; high: string };
}

/** One column of a two-column ("contrast") section. */
export interface ContrastColumn {
  label: string;
  /** Optional sentence-case description in its own box under the title. */
  description?: string;
  icon?: string;
  items: string[];
  tone?: "muted" | "sage";
}

/** A button back to one of the member's own earlier answers. */
export interface LookBackLink {
  /** The button's wording, e.g. "Part 2 Answers". */
  label: string;
  /** The earlier exercise (exercise ids are unique across the course). */
  exerciseId: string;
}

export type LessonBlock =
  | {
      kind: "video";
      title?: string;
      /** Mux playback id (signed policy). Empty string = placeholder until recorded. */
      playbackId: string;
      durationSeconds: number;
    }
  | {
      kind: "audio";
      title: string;
      /** Mux playback id for an audio-only practice. */
      playbackId: string;
      durationSeconds: number;
    }
  | {
      /** Paragraphs separated by blank lines; a paragraph whose lines all
         begin "- " renders as a list. */
      kind: "prose";
      heading?: string;
      body: string;
    }
  | { kind: "quote"; text: string; attribution?: string }
  | {
      /** Private reflective journaling — never visible to anyone else. */
      kind: "journal";
      exerciseId: string;
      title: string;
      intro?: string;
      prompts: string[];
      /** A heading for the box the questions sit in, e.g. "Questions For You". */
      questionsTitle?: string;
      /** A hint under each question, matched by position ("" for none). */
      hints?: string[];
      /** A final statement in its own box at the bottom of the card. */
      statement?: string;
      /** Buttons that open the member's own earlier answers, read-only,
          so a reflection can ask them to look back without leaving. */
      lookBack?: LookBackLink[];
    }
  | {
      /** Journaling a member may choose to share with their linked partner. */
      kind: "sharedJournal";
      exerciseId: string;
      title: string;
      intro?: string;
      prompts: string[];
      /** A heading for the box the questions sit in, e.g. "Questions For You". */
      questionsTitle?: string;
      /** A hint under each question, matched by position ("" for none). */
      hints?: string[];
      /** A final statement in its own box at the bottom of the card. */
      statement?: string;
      /** Buttons that open the member's own earlier answers, read-only,
          so a reflection can ask them to look back without leaving. */
      lookBack?: LookBackLink[];
      /** Shown to the partner alongside the shared response. */
      partnerNote: string;
    }
  | {
      /** Gentle self-assessment: options map to reflection profiles, never scores. */
      kind: "quiz";
      exerciseId: string;
      title: string;
      intro: string;
      questions: {
        id: string;
        text: string;
        /** option.value is the id of the profile it leans towards */
        options: { value: string; label: string }[];
      }[];
      profiles: { id: string; title: string; description: string }[];
    }
  | {
      kind: "checkin";
      exerciseId: string;
      title: string;
      intro?: string;
      fields: {
        id: string;
        label: string;
        type: "scale" | "text" | "choices";
        options?: string[];
      }[];
      cadence?: "once" | "weekly" | "monthly";
      /** A final statement in its own box at the bottom. */
      statement?: string;
    }
  | {
      /** Mixed-field reflection worksheet a member may share with their
         linked partner as one deliberate act. Individual fields are private
         by default; the couple section is designed to be completed together. */
      kind: "worksheet";
      exerciseId: string;
      title: string;
      intro?: string;
      fields: {
        id: string;
        label: string;
        type: "text" | "scale" | "choices";
        /** scale: ordered single-choice labels; choices: multi-select. */
        options?: string[];
        hint?: string;
        /** true shows the hint in its own "Hint" box rather than small text. */
        hintBox?: boolean;
        /** Optional section heading rendered above this field. */
        section?: string;
      }[];
      coupleSection?: {
        title: string;
        intro: string;
        groundRules: string[];
        /** hint: optional help shown in a "Hint" box under the question. */
        fields: { id: string; label: string; hint?: string }[];
      };
      /** Shown beside the share toggle when a partner is linked. */
      partnerNote: string;
      closing?: {
        heading: string;
        body: string;
        question: string;
        pull: string;
      };
      /** A final statement in its own box at the bottom. */
      statement?: string;
    }
  | {
      /** The programme's signature activity: each partner answers the
         individual questions privately in their own login, chooses whether
         to share, and — once both have shared — sees the answers side by
         side before completing the "Coming Back Together" questions as one
         joint record owned by the couple. Members without a linked partner
         complete both halves privately. */
      kind: "pairedReflection";
      exerciseId: string;
      /** e.g. "Part 1" — rendered as a tracked eyebrow above the title. */
      eyebrow?: string;
      title: string;
      intro?: string;
      /** Ground Rules is mostly written together, so it leads with that half. */
      order?: "individualFirst" | "togetherFirst";
      individual: {
        title: string;
        intro?: string;
        questions: PairedQuestion[];
      };
      together: {
        title: string;
        intro?: string;
        /** How to come back together, as the therapists describe it. */
        steps?: string[];
        /** hintBox: show the hint in its own "Hint" box rather than plain text. */
        questions: { id: string; label: string; hint?: string; hintBox?: boolean }[];
      };
      /** Check-in style comparisons: my question id -> the partner question
         it should sit beside (e.g. "How do I think you are?" beside their
         "How am I?"). Defaults to same-id pairing. */
      compare?: Record<string, string>;
      /** Shown beneath the side-by-side reveal. */
      revealNote?: string;
      /** A quote at the very end. A last line starting "—" is shown as the
          attribution, outside the speech marks. */
      closing?: { text: string };
      /** A final statement in its own box at the very end. */
      statement?: string;
    }
  /* ---- Engagement blocks: the therapists' words, broken into things to
     look at, open and tap rather than long columns of text. Icons are
     lucide names resolved in src/components/course/blocks/courseIcons.ts. */
  | {
      /** Grid of icon + title + short body. */
      kind: "iconCards";
      heading?: string;
      intro?: string;
      columns?: 2 | 3 | 4;
      items: { icon: string; title: string; body?: string }[];
      /** A statement shown beneath the cards (not a card of its own). */
      note?: string;
    }
  | {
      /** Click-to-open sections; body uses prose conventions (paragraphs, "- " lists). */
      kind: "accordion";
      heading?: string;
      intro?: string;
      items: { icon?: string; title: string; body: string }[];
      /** A statement shown beneath the cards (not a card of its own). */
      note?: string;
    }
  | {
      /** Two columns set against each other, e.g. "Instead of… / Try…". */
      kind: "contrast";
      heading?: string;
      intro?: string;
      columns: [
        ContrastColumn,
        ContrastColumn,
      ];
      note?: string;
      /** "off" shows each point as written, without speech marks added around it. */
      speechMarks?: "off";
    }
  | {
      /** Cards that turn over on tap — one memory, two experiences. */
      kind: "flipCards";
      heading?: string;
      intro?: string;
      items: { frontLabel?: string; front: string; backLabel?: string; back: string }[];
      /** A statement shown beneath the cards (not a card of its own). */
      note?: string;
      /** "off" shows each card as written, without speech marks added around it. */
      speechMarks?: "off";
    }
  | {
      /** One-tap choice with a gentle written response. No right answers;
         the choice is saved (as a quiz selection) so it is there on return. */
      kind: "tapChoice";
      exerciseId: string;
      title: string;
      intro?: string;
      questions: {
        id: string;
        text: string;
        options: { value: string; label: string; response: string }[];
      }[];
      /** Ordinary text at the bottom of the card, after the questions. */
      closing?: string;
    }
  | {
      /** Numbered horizontal journey of steps. */
      kind: "flow";
      heading?: string;
      intro?: string;
      steps: { icon: string; title: string; body?: string }[];
      /** Paragraph(s) shown below all the steps, not inside any one step. */
      note?: string;
    }
  | {
      /** Short emphasised band. */
      kind: "callout";
      icon?: string;
      /** May be empty: a statement box with no heading. */
      title: string;
      body: string;
      tone?: "sage" | "dark";
    }
  | {
      /** A real photo from public/photos, faces in the upper third. */
      kind: "photo";
      src: string;
      alt: string;
      caption?: string;
      position?: string;
    }
  | {
      /** Branded PDF worksheet, served via an entitlement-gated action. */
      kind: "download";
      title: string;
      description: string;
      blobPath: string;
      fileLabel: string;
    };

/** Wording for the screen at the end of a lesson ("Well Done"). Any box
   left empty falls back to the standard wording in finish.ts. Stored in
   the editor as a {kind:"finish"} entry at the end of the lesson's blocks,
   so no extra database column is needed. */
export interface LessonFinishText {
  heading?: string;
  message?: string;
  buttonLabel?: string;
}

export interface Lesson {
  /** Globally unique across the course (used as the URL segment). */
  id: string;
  title: string;
  summary: string;
  estimatedMinutes: number;
  /** Free-preview lessons render for signed-out visitors too. */
  preview?: boolean;
  blocks: LessonBlock[];
  /** Custom wording for the end-of-lesson screen. */
  finish?: LessonFinishText;
}

/* A module's overview for people choosing what to buy: Esther's own words,
   shown on the programme page and on a locked module. The four section
   headings are fixed (see components/programme/ModuleOverview.tsx) so every
   module reads the same way; each list is that section's bullet points. */
export interface ModuleOverview {
  /** One or two sentences under the module title. */
  tagline: string;
  /** The line that opens "Who Would Benefit?", e.g. "Individuals and couples who:". */
  audienceIntro?: string;
  whoWouldBenefit: string[];
  whatYouWillLearn: string[];
  /** Heading for howItCanHelp when it is not "How This Module Can Help". */
  helpHeading?: string;
  howItCanHelp: string[];
  whatsIncluded: string[];
  /** The closing line after the lists. */
  closing?: string;
  /** e.g. "Suitable as a standalone educational resource or alongside..." */
  standaloneNote?: string;
}

export interface CourseModule {
  id: string;
  /** 0 is the Introduction that precedes Module One. */
  number: number;
  title: string;
  lede: string;
  /** One distilled line, mirroring helpAreas' essence. */
  essence: string;
  /** Who it is for, what you learn, how it helps and what is included. */
  overview?: ModuleOverview;
  lessons: Lesson[];
}

export interface CourseReferralTerms {
  /** Percentage off every payment for a client who uses a partner's code. */
  discountPercent: number;
  /** Percentage of each of those payments (after the discount) earned by the partner. */
  commissionPercent: number;
  /** Added to the partner's code for this course (e.g. SARAH10-CALM). Leave
     out for the first course, whose codes are the partner's plain code. */
  codeSuffix?: string;
}

export interface Course {
  id: string;
  title: string;
  strapline: string;
  description: string;
  audience: string;
  /** Public-policy Mux playback id for the sales-page trailer. */
  trailerPlaybackId?: string;
  modules: CourseModule[];
  /** Referral partnership rates for this course. Leave out for a course
     with no referral scheme. Rates are set course by course. */
  referral?: CourseReferralTerms;
  valueAdds: { icon: string; title: string; description: string }[];
  faqs: { question: string; answer: string }[];
}
