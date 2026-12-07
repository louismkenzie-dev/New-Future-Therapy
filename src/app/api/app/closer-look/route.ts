import { getLessonLive } from "@/lib/content/courses/live";
import { canOpenModule } from "@/lib/dal/entitlement";
import { LIMITS, rateLimit } from "@/lib/rateLimit";
import { getAppAccess, getAppMember, UNAUTHORISED } from "@/lib/app/auth";
import { askCloserLook, starterQuestions } from "@/lib/closerLook";
import type { AppCloserLookRequest, AppCloserLookResult } from "@/lib/app/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/* Take a Closer Look for the app: the same educational guide as the
   website, on Claude in the cloud (it explains the course, so it is not
   part of the on-device Reflections promise). The question is screened
   before the model sees it (fail safe). Nothing is saved.

   Plain Response.json, not json(): answers are prose and must not pass
   through the app's sentence-case title rewriting. */

function reply(body: AppCloserLookResult, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  const member = await getAppMember(request);
  if (!member) return UNAUTHORISED();

  let input: Partial<AppCloserLookRequest>;
  try {
    input = await request.json();
  } catch {
    return reply({ kind: "error" }, 400);
  }
  const courseId = typeof input.courseId === "string" ? input.courseId : "";
  const lessonId = typeof input.lessonId === "string" ? input.lessonId : "";
  const question = typeof input.question === "string" ? input.question : "";

  const entry = await getLessonLive(courseId, lessonId);
  if (!entry) return reply({ kind: "not_found" }, 404);
  const { entitlement, needsAgreement } = await getAppAccess(member);
  if (!entitlement.active || needsAgreement || !canOpenModule(entitlement, entry.module)) {
    return reply({ kind: "no_access" }, 403);
  }

  // No question yet: the fixed starter questions, so the screen opens instantly.
  if (!question.trim()) {
    return reply({ kind: "starters", followUps: starterQuestions(entry.lesson.title) });
  }

  const [burstOk, dailyOk] = await Promise.all([
    rateLimit(LIMITS.chat, member.id),
    rateLimit(LIMITS.chatDaily, member.id),
  ]);
  if (!burstOk || !dailyOk) return reply({ kind: "rate_limited" });

  const result = await askCloserLook({ courseId, lessonId, question, history: input.history });
  // Always 200 with a kind, so the app can show the right words for each.
  return reply(result);
}
