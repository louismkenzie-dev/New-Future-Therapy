import type { LessonBlock } from "../content/courses/types";
import type { AgreementSection } from "../content/participationAgreement";
import type { IdentityAnswers, IdentityOption } from "../identity";
import type { VisualScene } from "../content/courses/visuals";

/* The shapes the iOS app receives from /api/app/*. The app imports these
   types directly (mobile/src/lib/api.ts), so the two cannot drift apart.
   Keep this file free of imports other than types. */

export type AppLessonStatus = "not_started" | "in_progress" | "completed";

export interface AppLessonSummary {
  id: string;
  title: string;
  summary: string;
  minutes: number;
  status: AppLessonStatus;
  /** Absolute address of the lesson's branded thumbnail, if it has one. */
  thumbnail: string | null;
}

export interface AppModule {
  id: string;
  number: number;
  /** "Introduction" or "Module N". */
  label: string;
  title: string;
  essence: string;
  /** Not included in what this member has bought. */
  locked: boolean;
  lessons: AppLessonSummary[];
}

export interface AppHome {
  member: { displayName: string; email: string };
  access: {
    active: boolean;
    needsAgreement: boolean;
  };
  /** null when the member has no access yet. */
  course: {
    id: string;
    title: string;
    modules: AppModule[];
    completedLessons: number;
    totalLessons: number;
    /** The first unfinished lesson in a module the member can open. */
    nextLessonId: string | null;
  } | null;
}

/** A lesson block as the app receives it: video and audio carry what the
   player needs, and photo addresses are absolute. */
export type AppBlock =
  | (Extract<LessonBlock, { kind: "video" | "audio" }> & {
      /** HLS address, already signed. null while the video is not recorded. */
      streamUrl: string | null;
      posterUrl: string | null;
      /** The animated graphics that play beside a video, in step with it:
         the same scenes as the website, with each scene's start time in
         seconds. Absent for audio, and when a lesson has none. */
      visuals?: AppVisuals | null;
    })
  | Exclude<LessonBlock, { kind: "video" | "audio" }>;

export type { VisualScene as AppVisualScene, VisualItem as AppVisualItem } from "../content/courses/visuals";

export interface AppVisuals {
  scenes: VisualScene[];
  /** Start time of each scene, in seconds, in the same order. */
  times: number[];
}

export interface AppLesson {
  courseId: string;
  lesson: {
    id: string;
    title: string;
    summary: string;
    minutes: number;
    blocks: AppBlock[];
  };
  module: { id: string; number: number; label: string; title: string };
  status: AppLessonStatus;
  videoPositionSeconds: number | null;
  /** The next lesson this member can open, if there is one. */
  nextLessonId: string | null;
  finish: { heading: string; message: string; firstButton: string; returnButton: string };
  /** This lesson on the website. */
  webUrl: string;
  /** The member's linked partner, when the link is active. */
  partnerName: string | null;
  /** Saved answers for each exercise in the lesson, by exercise id. */
  exercises: Record<string, AppExerciseState>;
}

/** The Couples Participation Agreement, with this member's acceptance. */
export interface AppAgreement {
  version: string;
  /** "August 2026". */
  updated: string;
  sections: AgreementSection[];
  confirmations: string[];
  /** When the member accepted the current version, or null. */
  acceptedAt: string | null;
  memberName: string;
}

/* ---- Exercises: what a member has written, and how the app saves it ---- */

/** A member's answers to one exercise. Mirrors the website's own record. */
export interface AppResponseData {
  /** journal / sharedJournal: one entry per prompt. */
  answers?: string[];
  /** quiz / tapChoice: question id -> chosen value. */
  selections?: Record<string, string>;
  /** checkin / pairedReflection: field id -> 1..10. */
  scales?: Record<string, number>;
  /** checkin / worksheet / pairedReflection: field id -> free text. */
  texts?: Record<string, string>;
  /** checkin / worksheet: field id -> chosen options. */
  choices?: Record<string, string[]>;
}

export interface AppSavedResponse {
  id: string;
  data: AppResponseData;
  isShared: boolean;
  updatedAt: string;
}

export interface AppExerciseState {
  /** The member's own saved answers, if any. */
  own: AppSavedResponse | null;
  /** Paired reflections only. */
  paired?: {
    /** null when the member has no linked partner. */
    partner: {
      saved: boolean;
      shared: boolean;
      /** Their answers: only once both partners have shared. */
      answers: AppResponseData | null;
    } | null;
    together: {
      texts: Record<string, string>;
      /** true when the texts come from the couple's old joint record (before
          7 Dec 2026) and have not been saved as the member's own yet. */
      joint: boolean;
      updatedByName: string | null;
      updatedAt: string;
    } | null;
    /** Sharing the "Questions Together" answers: each partner saves their
        own, shares them, and sees both side by side (from 7 Dec 2026).
        Absent from older servers. */
    togetherSharing?: {
      /** The member's own saved together answers. */
      own: { id: string; isShared: boolean } | null;
      /** The exercise id to share them under. */
      exerciseId: string;
      /** null when the member has no linked partner. */
      partner: {
        saved: boolean;
        shared: boolean;
        /** Their together answers: only once both have shared. */
        texts: Record<string, string> | null;
      } | null;
    };
  };
}

/** Sent to POST /api/app/exercises. */
export type AppExerciseRequest =
  | {
      action: "save";
      courseId: string;
      lessonId: string;
      exerciseId: string;
      /** Paired reflections: which half is being saved. */
      part?: "individual" | "together";
      data: AppResponseData;
    }
  | {
      action: "share";
      courseId: string;
      lessonId: string;
      exerciseId: string;
      share: boolean;
    };

export interface AppExerciseResult {
  message: string;
  state: AppExerciseState;
}

/* ---- Account: details, plan and partner link ---- */

export interface AppAccount {
  displayName: string;
  pronouns: string;
  /** Gender and sexual orientation, optional and private to the member.
     Null until the database table exists (the app hides the section). */
  identity: {
    answers: IdentityAnswers;
    consentedAt: string | null;
  } | null;
  /** The pick-lists and wording, from src/lib/identity.ts, so the app and
     website always offer the same choices. */
  choices: {
    pronouns: IdentityOption[];
    gender: IdentityOption[];
    orientation: IdentityOption[];
    selfDescribe: { value: string; label: string };
    preferNot: { value: string; label: string };
    consentText: string;
    privacyNote: string;
  };
  /** What Reflections may know about how they describe themselves, in
     plain sentences, or null. Built only from what they chose to share. */
  reflectionsNote: string | null;
  email: string;
  /** What the member has, in words. Never a price. */
  plan: string;
  canInvitePartner: boolean;
  couple: {
    status: "pending" | "active" | "suspended";
    isOwner: boolean;
    partnerName: string | null;
  } | null;
}

/** Sent to POST /api/app/account. */
export type AppAccountRequest =
  | { action: "profile"; name: string; pronouns: string }
  | ({ action: "identity"; consent: boolean } & IdentityAnswers)
  | { action: "identity-remove" }
  | { action: "password"; password: string }
  | { action: "invite" }
  | { action: "accept"; token: string }
  | { action: "unlink" };

export interface AppAccountResult {
  message: string;
  /** Present after "invite": the private link to send to a partner. */
  inviteUrl?: string;
  account: AppAccount;
}

/* ---- Engagement: reminders, partner nudges, milestones, check-ins ---- */

/** What a member wants to hear about, and what their partner may see. */
export interface AppSettings {
  nudgeShares: boolean;
  nudgeMilestones: boolean;
  nudgeResponses: boolean;
  nudgePauses: boolean;
  shareMilestones: boolean;
  shareCheckins: boolean;
}

/** Sent to POST /api/app/devices. */
export type AppDeviceRequest =
  | { action: "register"; token: string; platform: "ios" | "android" }
  | { action: "remove"; token: string };

export type AppReactionType = "i_hear_you" | "thank_you" | "this_moved_me" | "lets_talk";

/** Something a partner has shared, flattened to question and answer pairs. */
export interface AppSharedItem {
  responseId: string;
  lessonId: string;
  lessonTitle: string;
  /** "Module 3 · Attachment". */
  moduleTitle: string;
  exerciseTitle: string;
  items: { prompt: string; answer: string }[];
  sharedAt: string | null;
  /** This member's response to it, if they have sent one. */
  reaction: { type: AppReactionType; reply: string | null } | null;
}

/** Something the partner has shared and this member has not shared yet: which
    exercise, never the answers. */
export interface AppWaitingShare {
  lessonId: string;
  exerciseId: string;
  moduleTitle: string;
  exerciseTitle: string;
  sharedAt: string | null;
}

export interface AppMilestone {
  id: string;
  title: string;
  detail: string;
  /** When it was reached. */
  at: string;
  /** Whose milestone: this member, their partner, or both of them. */
  who: "me" | "partner" | "both";
}

/** One day's check-in. 1..5 on each scale. */
export interface AppCheckin {
  date: string;
  wellbeing: number;
  connection: number;
  shared: boolean;
}

/** Everything the Together tab shows. */
export interface AppTogether {
  partner: { name: string } | null;
  /** Can this member invite a partner (Joint Couples)? */
  canInvitePartner: boolean;
  practice: {
    /** Weeks (Monday to Sunday, UK time) in which either partner practised. */
    weeks: number;
    /** Has there been practice this week? */
    thisWeek: boolean;
    /** The Monday of the week practice began, or null. */
    since: string | null;
  };
  milestones: AppMilestone[];
  /** What both partners have shared: the partner's side. */
  shared: AppSharedItem[];
  /** Shared by the partner, hidden until this member shares theirs too. */
  waiting: AppWaitingShare[];
  checkins: {
    mine: AppCheckin[];
    /** Only the check-ins the partner chose to share. */
    partner: AppCheckin[];
  };
  settings: AppSettings;
}

/** Sent to POST /api/app/together. */
export type AppTogetherRequest =
  | { action: "react"; responseId: string; reaction: AppReactionType; reply?: string }
  /** Shared or not follows the member's shareCheckins setting. */
  | { action: "checkin"; date: string; wellbeing: number; connection: number }
  | { action: "pause" }
  | { action: "settings"; settings: Partial<AppSettings> };

export interface AppTogetherResult {
  message: string;
  together: AppTogether;
}

/* ---- Companion content: conversation cards and the calm-down tool ---- */

export interface AppConversationCard {
  id: string;
  prompt: string;
  /** "Module 4, Part 2: The Importance of Appreciation". */
  source: string;
  lessonId: string;
}

export interface AppCardDeck {
  moduleId: string;
  /** "Module 4". */
  label: string;
  title: string;
  /** Sensitive decks are never shown in the home-screen widget. */
  private: boolean;
  cards: AppConversationCard[];
}

export interface AppCalmState {
  id: "ventral" | "sympathetic" | "dorsal";
  title: string;
  body: string;
  /** What may help in this state. */
  helps: string[];
}

export interface AppCompanion {
  cards: {
    intro: string;
    howTo: string[];
    decks: AppCardDeck[];
  };
  calm: {
    pause: { title: string; body: string; source: string };
    ladder: { question: string; states: AppCalmState[]; source: string };
    breathing: { title: string; steps: string[]; inSeconds: number; outSeconds: number; breaths: number; gentler: string; source: string };
    notice: { title: string; intro: string; items: { title: string; body: string }[]; source: string };
    returning: { title: string; body: string; source: string };
    support: string;
  };
  /** The member's own Regulation and Reconnection Plan, if they saved one. */
  plan: {
    lessonId: string;
    title: string;
    /** One section per state, as the worksheet groups them. */
    sections: { title: string; items: { label: string; answer: string }[] }[];
  } | null;
}

/** GET /api/app/lessons/[lessonId]/offline */
export interface AppOfflineLesson {
  /** Each video block, by its position in the lesson's blocks. */
  videos: {
    blockIndex: number;
    status: "ready" | "preparing" | "unavailable";
    /** A signed MP4 address, good for a few hours. */
    url: string | null;
    bytes: number | null;
  }[];
}

/* ------------------------------ Our Journey ------------------------------ */

export type AppJourneyTopic = "each_other" | "yourself" | "the_course" | "free";

export interface AppJourneyEntry {
  id: string;
  topic: AppJourneyTopic;
  topicLabel: string;
  prompt: string | null;
  text: string;
  createdAt: string;
}

export interface AppLessonJournal {
  id: string;
  lessonId: string;
  lessonTitle: string;
  moduleLabel: string;
  title: string;
  answers: { prompt: string; text: string }[];
  updatedAt: string;
}

/** GET /api/app/journey: the member's own journal. */
export interface AppJourney {
  /** False until the database table exists (the app says it is being set up). */
  ready: boolean;
  topics: { id: Exclude<AppJourneyTopic, "free">; label: string; detail: string; prompts: string[] }[];
  entries: AppJourneyEntry[];
  lessonJournals: AppLessonJournal[];
  maxChars: number;
  /** Page wording the team edits in Admin, Journal. Optional: the app keeps
      its own wording if the website does not send any. */
  copy?: {
    eyebrow: string;
    pageTitle: string;
    lede: string;
    newEyebrow: string;
    saveButton: string;
    entriesHeading: string;
    lessonsHeading: string;
  };
}

/** Sent to POST /api/app/journey. */
export type AppJourneyRequest =
  | { action: "create"; topic: AppJourneyTopic; prompt: string | null; text: string }
  | { action: "update"; id: string; text: string }
  /** Adds the member's own words to the end of an entry. */
  | { action: "append"; id: string; text: string }
  | { action: "delete"; id: string };

export interface AppJourneyResult {
  entry?: AppJourneyEntry;
  message: string;
}

/* --------------------------- Take a Closer Look --------------------------- */

/** Sent to POST /api/app/closer-look. An empty question returns starters. */
export interface AppCloserLookRequest {
  courseId: string;
  lessonId: string;
  question: string;
  history?: { role: "user" | "assistant"; content: string }[];
}

export type AppCloserLookResult =
  | { kind: "answer"; answer: string; followUps: string[] }
  | { kind: "starters"; followUps: string[] }
  | { kind: "crisis" }
  | { kind: "safety_unavailable" }
  | { kind: "unavailable" }
  | { kind: "rate_limited" }
  | { kind: "no_access" }
  | { kind: "not_found" }
  | { kind: "error" };
