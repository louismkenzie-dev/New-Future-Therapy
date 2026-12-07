import type {
  AppAccount,
  AppAccountRequest,
  AppAccountResult,
  AppAgreement,
  AppCompanion,
  AppDeviceRequest,
  AppOfflineLesson,
  AppTogether,
  AppTogetherRequest,
  AppTogetherResult,
  AppExerciseRequest,
  AppExerciseResult,
  AppHome,
  AppLesson,
  AppJourney,
  AppJourneyRequest,
  AppJourneyResult,
  AppCloserLookRequest,
  AppCloserLookResult,
} from "../../../src/lib/app/types";
import { SITE_URL } from "./config";
import { supabase } from "./supabase";

/* The website's endpoints for the app (src/app/api/app in the repository
   root). The response types are imported from the website itself. */

export type {
  AppAccount,
  AppAgreement,
  AppExerciseState,
  AppResponseData,
  AppBlock,
  AppHome,
  AppLesson,
  AppLessonStatus,
  AppVisuals,
  AppVisualScene,
  AppVisualItem,
  AppLessonSummary,
  AppModule,
  AppCalmState,
  AppCardDeck,
  AppCheckin,
  AppCompanion,
  AppConversationCard,
  AppMilestone,
  AppOfflineLesson,
  AppReactionType,
  AppSettings,
  AppSharedItem,
  AppTogether,
  AppJourney,
  AppJourneyEntry,
  AppJourneyTopic,
  AppLessonJournal,
  AppCloserLookResult,
} from "../../../src/lib/app/types";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    /** A sentence from the website, already in the practice's voice. */
    public detail?: string
  ) {
    super(code);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw new ApiError(401, "signed-out");

  let response: Response;
  try {
    response = await fetch(`${SITE_URL}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${session.access_token}`,
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
      },
    });
  } catch {
    throw new ApiError(0, "offline");
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string; message?: string } | null;
    throw new ApiError(response.status, body?.error ?? "failed", body?.message);
  }
  return (await response.json()) as T;
}

export const getHome = () => request<AppHome>("/api/app/home");

export const getLesson = (lessonId: string) =>
  request<AppLesson>(`/api/app/lessons/${encodeURIComponent(lessonId)}`);

export const saveProgress = (input: {
  courseId: string;
  lessonId: string;
  completed?: boolean;
  videoPositionSeconds?: number;
}) =>
  request<{ ok: true }>("/api/app/progress", { method: "POST", body: JSON.stringify(input) });

export const getAgreement = () => request<AppAgreement>("/api/app/agreement");

export const acceptAgreement = (version: string) =>
  request<{ ok: true; acceptedAt: string }>("/api/app/agreement", {
    method: "POST",
    body: JSON.stringify({ agree: true, version }),
  });

/** Save or share an exercise. Returns the exercise as it now stands. */
export const sendExercise = (input: AppExerciseRequest) =>
  request<AppExerciseResult>("/api/app/exercises", { method: "POST", body: JSON.stringify(input) });

export const getAccount = () => request<AppAccount>("/api/app/account");

export const sendAccount = (input: AppAccountRequest) =>
  request<AppAccountResult>("/api/app/account", { method: "POST", body: JSON.stringify(input) });

export const getTogether = () => request<AppTogether>("/api/app/together");

export const sendTogether = (input: AppTogetherRequest) =>
  request<AppTogetherResult>("/api/app/together", { method: "POST", body: JSON.stringify(input) });

export const getCompanion = () => request<AppCompanion>("/api/app/companion");

export const getJourney = () => request<AppJourney>("/api/app/journey");

export const sendJourney = (input: AppJourneyRequest) =>
  request<AppJourneyResult>("/api/app/journey", { method: "POST", body: JSON.stringify(input) });

export const askCloserLook = (input: AppCloserLookRequest) =>
  request<AppCloserLookResult>("/api/app/closer-look", { method: "POST", body: JSON.stringify(input) });

export const sendDevice = (input: AppDeviceRequest) =>
  request<{ ok: true }>("/api/app/devices", { method: "POST", body: JSON.stringify(input) });

export const getOfflineLesson = (lessonId: string) =>
  request<AppOfflineLesson>(`/api/app/lessons/${encodeURIComponent(lessonId)}/offline`);

/** Asks for a password reset email. Works signed out. */
export async function requestPasswordReset(email: string): Promise<string> {
  let response: Response;
  try {
    response = await fetch(`${SITE_URL}/api/app/password-reset`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
  } catch {
    throw new ApiError(0, "offline");
  }
  const body = (await response.json().catch(() => null)) as { error?: string; message?: string } | null;
  if (!response.ok) throw new ApiError(response.status, body?.error ?? "failed", body?.message);
  return body?.message ?? "";
}

/** A plain sentence for anything that goes wrong, in the practice's voice. */
export function friendlyError(error: unknown): string {
  if (error instanceof ApiError && error.detail) return error.detail;
  if (error instanceof ApiError && error.code === "offline") {
    return "We could not reach New Future Therapy. Please check your connection and try again.";
  }
  return "Something went wrong on our side. Please try again in a moment.";
}
