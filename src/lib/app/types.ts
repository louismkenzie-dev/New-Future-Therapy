import type { LessonBlock } from "../content/courses/types";
import type { AgreementSection } from "../content/participationAgreement";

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
    })
  | Exclude<LessonBlock, { kind: "video" | "audio" }>;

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
      /** true when it is the couple's joint record. */
      joint: boolean;
      updatedByName: string | null;
      updatedAt: string;
    } | null;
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
