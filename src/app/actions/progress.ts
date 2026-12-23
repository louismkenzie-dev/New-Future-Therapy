"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { getUser } from "@/lib/auth/session";
import { getLessonLive } from "@/lib/content/courses/live";
import { nudgeIfModuleFinished } from "@/lib/app/push";

/* Lesson progress writes go through the RLS-enforced client — a member can
   only ever touch their own rows. Signed-out viewers of preview lessons are
   silently ignored. */

export async function saveVideoPosition(
  courseId: string,
  lessonId: string,
  seconds: number
): Promise<void> {
  const user = await getUser();
  if (!user || !(await getLessonLive(courseId, lessonId))) return;

  const supabase = await createServerSupabase();
  await supabase.from("lesson_progress").upsert(
    {
      user_id: user.id,
      course_id: courseId,
      lesson_id: lessonId,
      video_position_seconds: Math.max(0, Math.floor(seconds)),
    },
    { onConflict: "user_id,course_id,lesson_id" }
  );
}

export async function setLessonComplete(formData: FormData): Promise<void> {
  const courseId = formData.get("courseId")?.toString() ?? "";
  const lessonId = formData.get("lessonId")?.toString() ?? "";
  const completed = formData.get("completed")?.toString() === "true";

  const user = await getUser();
  if (!user || !(await getLessonLive(courseId, lessonId))) return;

  const supabase = await createServerSupabase();
  await supabase.from("lesson_progress").upsert(
    {
      user_id: user.id,
      course_id: courseId,
      lesson_id: lessonId,
      status: completed ? "completed" : "in_progress",
      completed_at: completed ? new Date().toISOString() : null,
    },
    { onConflict: "user_id,course_id,lesson_id" }
  );
  if (completed) after(() => nudgeIfModuleFinished(user.id, courseId, lessonId));

  revalidatePath("/learn");
  revalidatePath(`/learn/${courseId}`);
  revalidatePath(`/learn/${courseId}/${lessonId}`);
}

export async function markLessonCompleteFromPlayer(
  courseId: string,
  lessonId: string
): Promise<void> {
  const user = await getUser();
  if (!user || !(await getLessonLive(courseId, lessonId))) return;

  const supabase = await createServerSupabase();
  await supabase.from("lesson_progress").upsert(
    {
      user_id: user.id,
      course_id: courseId,
      lesson_id: lessonId,
      status: "completed",
      completed_at: new Date().toISOString(),
    },
    { onConflict: "user_id,course_id,lesson_id" }
  );
  after(() => nudgeIfModuleFinished(user.id, courseId, lessonId));

  revalidatePath("/learn");
  revalidatePath(`/learn/${courseId}`);
}

/* The end-of-lesson primary action: mark complete and go straight on to
   the next lesson (or the certificate after the last one). The destination
   is worked out here, never taken from the form. */
export async function completeAndContinue(formData: FormData): Promise<void> {
  const { courseId, entry } = await completeFromForm(formData);
  redirect(
    entry.next
      ? `/learn/${courseId}/${entry.next.lesson.id}`
      : `/learn/${courseId}/certificate`
  );
}

/* Testers, at the end of a module: mark the lesson complete, then open the
   short check-in about that module. */
export async function completeAndShareFeedback(formData: FormData): Promise<void> {
  const { entry } = await completeFromForm(formData);
  redirect(`/learn/feedback/${entry.module.id}`);
}

async function completeFromForm(formData: FormData) {
  const courseId = formData.get("courseId")?.toString() ?? "";
  const lessonId = formData.get("lessonId")?.toString() ?? "";

  const user = await getUser();
  const entry = await getLessonLive(courseId, lessonId);
  if (!entry) redirect("/learn");
  if (user) {
    const supabase = await createServerSupabase();
    await supabase.from("lesson_progress").upsert(
      {
        user_id: user.id,
        course_id: courseId,
        lesson_id: lessonId,
        status: "completed",
        completed_at: new Date().toISOString(),
      },
      { onConflict: "user_id,course_id,lesson_id" }
    );
    after(() => nudgeIfModuleFinished(user.id, courseId, lessonId));
    revalidatePath("/learn");
    revalidatePath(`/learn/${courseId}`);
    revalidatePath(`/learn/${courseId}/${lessonId}`);
  }
  return { courseId, entry };
}
