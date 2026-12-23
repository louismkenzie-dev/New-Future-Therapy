import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import LessonTimeSummary from "@/components/course/LessonTimeSummary";
import LessonFinish from "@/components/course/LessonFinish";
import LessonStepper, { type LessonStep } from "@/components/course/LessonStepper";
import {
  Block,
  stepLabel,
  type ReceivedReaction,
} from "@/components/course/LessonBlockRenderer";
import { moduleLabel } from "@/lib/content/courses";
import { getLessonLive } from "@/lib/content/courses/live";
import { getUser, type SessionUser } from "@/lib/auth/session";
import { canOpenModule, getEntitlement, requireEntitlement } from "@/lib/dal/entitlement";
import LockedModule from "@/components/programme/LockedModule";
import JourneyCopyProvider from "@/components/journey/JourneyCopyProvider";
import { getJourneyCopy } from "@/lib/journey/copy";
import CloserLookDock from "@/components/closerLook/CloserLookDock";
import { starterQuestions } from "@/lib/closerLook";
import { getProgressMap, type LessonProgressEntry } from "@/lib/dal/progress";
import {
  getOwnResponse,
  getOwnResponsesForLesson,
  type ResponseRecord,
} from "@/lib/dal/responses";
import { getActivePartner } from "@/lib/dal/couples";
import { getReactionsForResponses } from "@/lib/dal/reactions";
import { ownTesterFeedback } from "@/lib/feedback/store";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ courseId: string; lessonId: string }>;
}): Promise<Metadata> {
  const { courseId, lessonId } = await params;
  const entry = await getLessonLive(courseId, lessonId);
  return {
    title: entry ? entry.lesson.title : "Lesson",
    robots: { index: false },
  };
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ courseId: string; lessonId: string }>;
}) {
  const { courseId, lessonId } = await params;
  // Start the (cached) session lookup alongside the lesson load.
  const [entry] = await Promise.all([getLessonLive(courseId, lessonId), getUser()]);
  if (!entry) notFound();
  const { lesson, module, course, prev, next } = entry;
  const path = `/learn/${courseId}/${lessonId}`;

  // Free-preview lessons render for anyone; everything else is entitled-only.
  let user: SessionUser | null = null;
  let entitled = false;
  let tester = false;
  if (lesson.preview) {
    user = await getUser();
    if (user) {
      const entitlement = await getEntitlement(user.id, user.profile.complimentaryAccess);
      entitled = entitlement.active;
      tester = entitlement.source === "complimentary";
    }
  } else {
    const gate = await requireEntitlement(path);
    user = gate.user;
    // Bought single modules: the rest stay locked, with a way to add them.
    if (!canOpenModule(gate.entitlement, module)) {
      return <LockedModule courseId={course.id} module={module} />;
    }
    entitled = true;
    tester = gate.entitlement.source === "complimentary";
  }
  const interactive = Boolean(user);

  let responses = new Map<string, ResponseRecord>();
  let progress: LessonProgressEntry | undefined;
  let partner: { id: string; name: string } | null = null;
  let reactionsByResponse = new Map<string, ReceivedReaction[]>();
  let baselineCompare: Record<string, number> | undefined;

  if (user) {
    const [responsesMap, progressMap, activePartner] = await Promise.all([
      getOwnResponsesForLesson(user.id, courseId, lessonId),
      getProgressMap(courseId),
      getActivePartner(user.id),
    ]);
    responses = responsesMap;
    progress = progressMap.get(lessonId);
    partner = activePartner;

    const sharedResponseIds = [...responses.values()]
      .filter((r) => r.kind === "shared_journal")
      .map((r) => r.id);
    if (sharedResponseIds.length && partner) {
      const reactions = await getReactionsForResponses(sharedResponseIds);
      reactionsByResponse = new Map(
        [...reactions.entries()].map(([responseId, list]) => [
          responseId,
          list
            .filter((r) => r.reactorId !== user!.id)
            .map((r) => ({
              reactionType: r.reactionType,
              replyText: r.replyText,
              reactorName: partner!.name,
            })),
        ])
      );
    }

    // The Module 10 retake shows the Module 1 baseline alongside.
    if (lessonId === "looking-back-at-the-path") {
      const baseline = await getOwnResponse(user.id, courseId, "baseline-checkin");
      baselineCompare = baseline?.data.scales;
    }
  }

  const completed = progress?.status === "completed";
  const { nudgeText, nudgeButton } = await getJourneyCopy();

  // Testers are asked about a module once, on its last lesson.
  const endsModule = !next || next.module.id !== module.id;
  const askFeedback =
    Boolean(user) && tester && endsModule && !(await ownTesterFeedback(user!.id, "module", module.id));

  return (
    <>
      {/* Lesson header */}
      <section className="bg-sage-pale pt-3 pb-7 md:pt-6 md:pb-10 px-5 md:px-6">
        <div className="max-w-3xl mx-auto">
          {/* Back to the full module list, landing on this lesson's module. */}
          <Link
            href={`/learn/${courseId}#${module.id}`}
            className="inline-flex items-center gap-2 min-h-[44px] -ml-1 mb-2 md:mb-4 px-1 font-body text-sm text-sage-dark hover:text-charcoal transition-colors duration-200"
          >
            <ArrowLeft size={16} />
            All modules
          </Link>
          <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em] mb-3 md:mb-4">
            {moduleLabel(module)} · {module.title}
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl md:text-5xl font-light text-charcoal leading-tight">
            {lesson.title}
          </h1>
          <div className="flex flex-wrap items-center gap-5 mt-5">
            <LessonTimeSummary lesson={lesson} />
            {completed && (
              <span className="inline-flex items-center gap-1.5 font-body text-sm text-sage-dark">
                <CheckCircle2 size={15} />
                Completed
              </span>
            )}
          </div>
        </div>
      </section>

      {/* One snippet at a time */}
      <section className="pt-6 pb-8 md:py-16 px-5 md:px-6 bg-cream">
        <div className="max-w-3xl mx-auto">
          <JourneyCopyProvider copy={{ nudgeText, nudgeButton }}>
            <LessonStepper
              lessonId={lessonId}
              steps={lesson.blocks.map(
                (block, index): LessonStep => ({
                  label: stepLabel(block, index),
                  node: (
                    <Block
                      key={index}
                      block={block}
                      courseId={courseId}
                      lessonId={lessonId}
                      interactive={interactive}
                      viewer={user ? { id: user.id, name: user.profile.displayName } : null}
                      responses={responses}
                      partner={partner}
                      reactionsByResponse={reactionsByResponse}
                      startTime={progress?.videoPositionSeconds ?? undefined}
                      baselineCompare={baselineCompare}
                      canReflect={Boolean(user) && entitled}
                      lessonBlocks={lesson.blocks}
                      lessonTitle={lesson.title}
                    />
                  ),
                })
              )}
              finish={
                <LessonFinish
                  courseId={courseId}
                  lessonId={lessonId}
                  module={module}
                  prev={prev}
                  next={next}
                  completed={completed}
                  interactive={interactive}
                  text={lesson.finish}
                  askFeedback={askFeedback}
                />
              }
            />
          </JourneyCopyProvider>
        </div>
      </section>

      {user && entitled && (
        <CloserLookDock
          memberId={user.id}
          courseId={courseId}
          lessonId={lessonId}
          lessonTitle={lesson.title}
          starters={starterQuestions(lesson.title)}
        />
      )}
    </>
  );
}
