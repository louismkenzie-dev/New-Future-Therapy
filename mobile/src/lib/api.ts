import type { AppAgreement, AppHome, AppLesson } from "../../../src/lib/app/types";
import { SITE_URL } from "./config";
import { supabase } from "./supabase";

/* The website's endpoints for the app (src/app/api/app in the repository
   root). The response types are imported from the website itself. */

export type {
  AppAgreement,
  AppBlock,
  AppHome,
  AppLesson,
  AppLessonStatus,
  AppLessonSummary,
  AppModule,
} from "../../../src/lib/app/types";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string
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
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new ApiError(response.status, body?.error ?? "failed");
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

/** A plain sentence for anything that goes wrong, in the practice's voice. */
export function friendlyError(error: unknown): string {
  if (error instanceof ApiError && error.code === "offline") {
    return "We could not reach New Future Therapy. Please check your connection and try again.";
  }
  return "Something went wrong on our side. Please try again in a moment.";
}
