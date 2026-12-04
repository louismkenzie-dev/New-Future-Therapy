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
  /** This lesson on the website, for the parts the app does not do yet. */
  webUrl: string;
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
