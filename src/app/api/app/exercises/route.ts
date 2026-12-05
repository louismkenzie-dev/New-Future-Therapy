import { after } from "next/server";
import { findExerciseLive, getLessonLive } from "@/lib/content/courses/live";
import { canOpenModule } from "@/lib/dal/entitlement";
import { runAsMember } from "@/lib/supabase/server";
import { getAppAccess, getAppMember, json, UNAUTHORISED } from "@/lib/app/auth";
import { loadExerciseState, saveExercise } from "@/lib/app/exercises";
import { nudgeShared } from "@/lib/app/push";
import type { AppExerciseRequest, AppExerciseResult } from "@/lib/app/types";

export const dynamic = "force-dynamic";

/* Saving and sharing exercise answers from the app. Everything runs as the
   member, so row level security limits it to their own rows (and their
   couple's joint record), exactly like the website's own actions. */
export async function POST(request: Request) {
  const member = await getAppMember(request);
  if (!member) return UNAUTHORISED();

  let input: Partial<AppExerciseRequest>;
  try {
    input = await request.json();
  } catch {
    return json({ error: "bad-request" }, 400);
  }
  const courseId = typeof input.courseId === "string" ? input.courseId : "";
  const lessonId = typeof input.lessonId === "string" ? input.lessonId : "";
  const exerciseId = typeof input.exerciseId === "string" ? input.exerciseId : "";

  const [entry, block] = await Promise.all([
    getLessonLive(courseId, lessonId),
    findExerciseLive(courseId, lessonId, exerciseId),
  ]);
  if (!entry || !block) return json({ error: "not-found" }, 404);

  const { entitlement, needsAgreement } = await getAppAccess(member);
  if (!entitlement.active || needsAgreement || !canOpenModule(entitlement, entry.module)) {
    return json({ error: "no-access" }, 403);
  }

  const viewer = { id: member.id, name: member.displayName };

  return runAsMember(member.supabase, async () => {
    try {
      let message: string;
      if (input.action === "share") {
        // Sharing is a deliberate, separate act, and always reversible.
        const share = input.share === true;
        const { data: rows, error } = await member.supabase
          .from("exercise_responses")
          .update({ is_shared: share, shared_at: share ? new Date().toISOString() : null })
          .eq("user_id", member.id)
          .eq("course_id", courseId)
          .eq("lesson_id", lessonId)
          .eq("exercise_id", exerciseId)
          .in("exercise_kind", ["shared_journal", "worksheet", "paired_reflection"])
          .select("id");
        if (error) throw error;
        if (!rows?.length) return json({ error: "nothing-to-share", message: "Save your answers before sharing them." }, 400);
        if (share) after(() => nudgeShared(member.id, courseId, lessonId, exerciseId));
        message = share ? "Shared with your partner." : "No longer shared. This is private to you again.";
      } else if (input.action === "save") {
        const part = input.part === "together" ? "together" : input.part === "individual" ? "individual" : undefined;
        const data = input.data && typeof input.data === "object" ? input.data : {};
        const outcome = await saveExercise(viewer, courseId, lessonId, block, part, data);
        if (!outcome.ok) return json({ error: "invalid", message: outcome.message }, 400);
        message = outcome.message;
      } else {
        return json({ error: "bad-request" }, 400);
      }

      const body: AppExerciseResult = {
        message,
        state: await loadExerciseState(viewer, courseId, lessonId, block),
      };
      return json(body);
    } catch (error) {
      console.error("App exercise save failed:", error);
      return json({ error: "save-failed", message: "Something went wrong saving. Please try again." }, 500);
    }
  });
}
