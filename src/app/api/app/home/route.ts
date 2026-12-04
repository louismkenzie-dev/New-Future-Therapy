import { courses, flattenLessons, moduleLabel } from "@/lib/content/courses";
import { loadCourse } from "@/lib/content/courses/live";
import { lessonThumbnailSrc } from "@/lib/content/courses/thumbnails";
import { canOpenModule } from "@/lib/dal/entitlement";
import { getAppAccess, getAppMember, json, UNAUTHORISED } from "@/lib/app/auth";
import type { AppHome, AppLessonStatus } from "@/lib/app/types";

export const dynamic = "force-dynamic";

/* Everything the app's Home and Programme screens need, in one request:
   who is signed in, what they can open, the modules and their progress. */
export async function GET(request: Request) {
  const member = await getAppMember(request);
  if (!member) return UNAUTHORISED();

  const { entitlement, needsAgreement } = await getAppAccess(member);
  const body: AppHome = {
    member: { displayName: member.displayName, email: member.email },
    access: { active: entitlement.active, needsAgreement },
    course: null,
  };
  if (!entitlement.active || needsAgreement) return json(body);

  const course = (await loadCourse(courses[0].id)) ?? courses[0];
  const { data: rows } = await member.supabase
    .from("lesson_progress")
    .select("lesson_id, status")
    .eq("course_id", course.id);
  const progress = new Map<string, AppLessonStatus>(
    (rows ?? []).map((r) => [r.lesson_id as string, r.status as AppLessonStatus])
  );

  const origin = new URL(request.url).origin;
  const flat = flattenLessons(course);
  const next = flat.find(
    (f) => canOpenModule(entitlement, f.module) && progress.get(f.lesson.id) !== "completed"
  );

  body.course = {
    id: course.id,
    title: course.title,
    completedLessons: flat.filter((f) => progress.get(f.lesson.id) === "completed").length,
    totalLessons: flat.length,
    nextLessonId: next?.lesson.id ?? null,
    modules: course.modules
      .filter((m) => m.lessons.length > 0)
      .map((m) => ({
        id: m.id,
        number: m.number,
        label: moduleLabel(m),
        title: m.title,
        essence: m.essence,
        locked: !canOpenModule(entitlement, m),
        lessons: m.lessons.map((l) => {
          const thumbnail = lessonThumbnailSrc(l.id);
          return {
            id: l.id,
            title: l.title,
            summary: l.summary,
            minutes: l.estimatedMinutes,
            status: progress.get(l.id) ?? "not_started",
            thumbnail: thumbnail ? `${origin}${thumbnail}` : null,
          };
        }),
      })),
  };
  return json(body);
}
