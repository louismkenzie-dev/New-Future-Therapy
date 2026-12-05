import { after } from "next/server";
import { getLessonLive } from "@/lib/content/courses/live";
import { canOpenModule } from "@/lib/dal/entitlement";
import { getAppAccess, getAppMember, json, UNAUTHORISED } from "@/lib/app/auth";
import { nudgeIfModuleFinished } from "@/lib/app/push";

export const dynamic = "force-dynamic";

/* Lesson progress from the app: mark a lesson complete, or remember where
   a video was left. Written as the member, so row level security limits it
   to their own rows, exactly like the website's progress actions. */
export async function POST(request: Request) {
  const member = await getAppMember(request);
  if (!member) return UNAUTHORISED();

  let input: { courseId?: unknown; lessonId?: unknown; completed?: unknown; videoPositionSeconds?: unknown };
  try {
    input = await request.json();
  } catch {
    return json({ error: "bad-request" }, 400);
  }
  const courseId = typeof input.courseId === "string" ? input.courseId : "";
  const lessonId = typeof input.lessonId === "string" ? input.lessonId : "";

  const entry = await getLessonLive(courseId, lessonId);
  if (!entry) return json({ error: "not-found" }, 404);
  const { entitlement, needsAgreement } = await getAppAccess(member);
  if (!entitlement.active || needsAgreement || !canOpenModule(entitlement, entry.module)) {
    return json({ error: "no-access" }, 403);
  }

  const row: Record<string, unknown> = {
    user_id: member.id,
    course_id: courseId,
    lesson_id: lessonId,
  };
  if (typeof input.completed === "boolean") {
    row.status = input.completed ? "completed" : "in_progress";
    row.completed_at = input.completed ? new Date().toISOString() : null;
  }
  if (typeof input.videoPositionSeconds === "number" && Number.isFinite(input.videoPositionSeconds)) {
    row.video_position_seconds = Math.max(0, Math.floor(input.videoPositionSeconds));
  }
  if (Object.keys(row).length === 3) return json({ error: "bad-request" }, 400);

  const { error } = await member.supabase
    .from("lesson_progress")
    .upsert(row, { onConflict: "user_id,course_id,lesson_id" });
  if (error) {
    console.error("App progress save failed:", error);
    return json({ error: "save-failed" }, 500);
  }
  if (input.completed === true) after(() => nudgeIfModuleFinished(member.id, courseId, lessonId));
  return json({ ok: true });
}
