import { NextResponse, type NextRequest } from "next/server";
import { getUser } from "@/lib/auth/session";
import { getEntitlement, canOpenModule } from "@/lib/dal/entitlement";
import { getLessonLive } from "@/lib/content/courses/live";
import { LIMITS, rateLimit } from "@/lib/rateLimit";
import { askCloserLook, type CloserLookResult } from "@/lib/closerLook";

/* Take a Closer Look on the website. Every request re-checks sign-in,
   access to the lesson's module and the rate limit; the question is
   screened before the model sees it (fail safe). Nothing goes to the AI
   service unless the member has agreed to that (the panel asks once and
   sends aiConsent with every question). We save nothing. */

export const maxDuration = 60;

const STATUS: Record<CloserLookResult["kind"], number> = {
  answer: 200,
  crisis: 200,
  safety_unavailable: 503,
  unavailable: 503,
  not_found: 404,
  error: 502,
};

export async function POST(request: NextRequest): Promise<Response> {
  const user = await getUser();
  if (!user) return NextResponse.json({ kind: "unauthenticated" }, { status: 401 });

  let body: { courseId?: unknown; lessonId?: unknown; sceneId?: unknown; question?: unknown; history?: unknown; aiConsent?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ kind: "bad_request" }, { status: 400 });
  }
  const courseId = typeof body.courseId === "string" ? body.courseId : "";
  const lessonId = typeof body.lessonId === "string" ? body.lessonId : "";
  const question = typeof body.question === "string" ? body.question : "";
  if (!courseId || !lessonId || !question.trim()) {
    return NextResponse.json({ kind: "bad_request" }, { status: 400 });
  }

  if (body.aiConsent !== true) return NextResponse.json({ kind: "consent_required" }, { status: 403 });

  const [entitlement, entry] = await Promise.all([
    getEntitlement(user.id, user.profile.complimentaryAccess),
    getLessonLive(courseId, lessonId),
  ]);
  if (!entry) return NextResponse.json({ kind: "not_found" }, { status: 404 });
  if (!entitlement.active || !canOpenModule(entitlement, entry.module)) {
    return NextResponse.json({ kind: "unentitled" }, { status: 403 });
  }

  const [burstOk, dailyOk] = await Promise.all([
    rateLimit(LIMITS.chat, user.id),
    rateLimit(LIMITS.chatDaily, user.id),
  ]);
  if (!burstOk || !dailyOk) return NextResponse.json({ kind: "rate_limited" }, { status: 429 });

  const result = await askCloserLook({
    courseId,
    lessonId,
    sceneId: typeof body.sceneId === "string" ? body.sceneId.slice(0, 80) : undefined,
    question,
    history: body.history,
  });
  return NextResponse.json(result, { status: STATUS[result.kind], headers: { "Cache-Control": "no-store" } });
}
