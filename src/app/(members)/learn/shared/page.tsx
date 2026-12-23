import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, HeartHandshake, Lock, Users } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import Reveal from "@/components/motion/Reveal";
import SharedResponseCard, {
  type SharedResponseView,
} from "@/components/course/SharedResponseCard";
import { requireEntitlement } from "@/lib/dal/entitlement";
import { getCoupleState } from "@/lib/dal/couples";
import { getPartnerSharesWaiting, getSharedFromPartner } from "@/lib/dal/responses";
import { getReactionsForResponses } from "@/lib/dal/reactions";
import { getBookmarkedResponseIds } from "@/lib/dal/learningPath";
import { moduleLabel } from "@/lib/content/courses";
import { findExerciseLive, getLessonLive } from "@/lib/content/courses/live";
import { flattenSharedAnswers, sharedExerciseTitle } from "@/lib/content/courses/sharedAnswers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shared with you",
  robots: { index: false },
};

export default async function SharedWithYouPage() {
  const { user, entitlement } = await requireEntitlement("/learn/shared");
  const couple = await getCoupleState(user.id);

  if (!couple || couple.status !== "active") {
    return (
      <>
        <PageHeader
          eyebrow="Shared with you"
          title="A space for two"
          lede="When you link accounts with a partner, the reflections they choose to share with you will gather here."
        />
        <section className="py-16 px-6 bg-cream">
          <div className="max-w-xl mx-auto text-center">
            <Reveal>
              <Users size={40} className="text-sage mx-auto mb-6" strokeWidth={1.5} />
              {couple?.status === "suspended" ? (
                <p className="font-body text-base text-muted leading-relaxed mb-8">
                  Your partner link is paused because the Joint couples plan
                  that covered it has ended. Everything you both wrote is safe —
                  resubscribing restores your shared space exactly as it was.
                </p>
              ) : (
                <p className="font-body text-base text-muted leading-relaxed mb-8">
                  {entitlement.canInvitePartner
                    ? "You are on the Joint couples plan — invite your partner from your account page, and this space will come alive."
                    : "Sharing is part of the Joint couples plan. With linked accounts, each of you can choose — reflection by reflection — what to share, and respond to each other gently."}
                </p>
              )}
              <Link
                href={
                  entitlement.canInvitePartner || couple?.status === "suspended"
                    ? "/account"
                    : "/courses"
                }
                className="inline-flex items-center gap-2 font-body text-sm bg-sage-dark text-cream px-8 py-4 rounded-full hover:bg-charcoal transition-colors duration-200"
              >
                {entitlement.canInvitePartner
                  ? "Invite your partner"
                  : couple?.status === "suspended"
                    ? "Go to your account"
                    : "Explore the couples plan"}
              </Link>
            </Reveal>
          </div>
        </section>
      </>
    );
  }

  const partnerName = couple.partnerName ?? "Your partner";
  const partnerFirst = partnerName.split(" ")[0];
  const [shared, waitingShares] = await Promise.all([
    getSharedFromPartner(user.id),
    couple.partnerId ? getPartnerSharesWaiting(user.id, couple.partnerId) : [],
  ]);
  const [reactions, bookmarked] = await Promise.all([
    getReactionsForResponses(shared.map((r) => r.id)),
    getBookmarkedResponseIds(),
  ]);

  const views: SharedResponseView[] = [];
  for (const response of shared) {
    const lessonEntry = await getLessonLive(response.courseId, response.lessonId);
    const block = await findExerciseLive(
      response.courseId,
      response.lessonId,
      response.exerciseId
    );
    if (!lessonEntry || !block) continue;

    const flat = flattenSharedAnswers(block, response.data, response.exerciseId);
    if (!flat) continue;
    const { prompts, answers } = flat;

    const own = (reactions.get(response.id) ?? []).find(
      (r) => r.reactorId === user.id
    );
    views.push({
      responseId: response.id,
      courseId: response.courseId,
      lessonId: response.lessonId,
      moduleTitle: `${moduleLabel(lessonEntry.module)} · ${lessonEntry.module.title}`,
      lessonTitle: lessonEntry.lesson.title,
      exerciseTitle: sharedExerciseTitle(block, response.exerciseId),
      prompts,
      answers,
      sharedAt: response.sharedAt,
      partnerName,
      existingReaction: own
        ? { reactionType: own.reactionType, replyText: own.replyText }
        : undefined,
      alreadyBookmarked: bookmarked.has(response.id),
    });
  }

  /* Shared by the partner, not yet by this member: titles only. */
  const waiting: { key: string; href: string; moduleTitle: string; exerciseTitle: string }[] = [];
  for (const share of waitingShares) {
    const [lessonEntry, block] = await Promise.all([
      getLessonLive(share.courseId, share.lessonId),
      findExerciseLive(share.courseId, share.lessonId, share.exerciseId),
    ]);
    if (!lessonEntry || !block) continue;
    waiting.push({
      key: `${share.lessonId}/${share.exerciseId}`,
      href: `/learn/${share.courseId}/${share.lessonId}`,
      moduleTitle: `${moduleLabel(lessonEntry.module)} · ${lessonEntry.module.title}`,
      exerciseTitle: sharedExerciseTitle(block, share.exerciseId),
    });
  }

  return (
    <>
      <PageHeader
        eyebrow="Shared with you"
        title={`From ${partnerName}`}
        lede="Answers you have both chosen to share. Read them twice — once to react, once to understand — and respond with care."
      />

      <section className="py-16 px-6 bg-cream">
        <div className="max-w-3xl mx-auto space-y-8">
          {waiting.length > 0 && (
            <Reveal>
              <div className="bg-sage-pale rounded-2xl border border-sage-light/50 p-6 sm:p-8">
                <p className="flex items-center gap-2 font-body text-xs text-sage-dark uppercase tracking-[0.25em] mb-3">
                  <Lock size={14} aria-hidden="true" />
                  Waiting for you
                </p>
                <p className="font-body text-base text-muted leading-relaxed">
                  {partnerFirst} has shared answers to the exercises below. You will
                  see each other&rsquo;s answers once you have shared yours too, so
                  neither of you reads the other first. There is no rush, and
                  sharing is always your choice.
                </p>
                <ul className="mt-5 divide-y divide-sage-light/50">
                  {waiting.map((item) => (
                    <li key={item.key}>
                      <Link
                        href={item.href}
                        className="group flex items-center gap-4 min-h-[44px] py-4"
                      >
                        <span className="flex-1">
                          <span className="block font-body text-sm text-muted">{item.moduleTitle}</span>
                          <span className="block font-body text-base font-medium text-charcoal group-hover:text-sage-dark transition-colors duration-200">
                            {item.exerciseTitle}
                          </span>
                        </span>
                        <ArrowRight size={18} className="shrink-0 text-sage-dark" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          )}
          {views.length === 0 && waiting.length === 0 && (
            <Reveal>
              <div className="text-center py-16">
                <HeartHandshake
                  size={40}
                  className="text-sage mx-auto mb-4"
                  strokeWidth={1.5}
                />
                <p className="font-body text-base text-muted leading-relaxed max-w-md mx-auto">
                  Nothing is shared between you yet. When you and {partnerName}{" "}
                  have both chosen to share your answers to an exercise, theirs
                  will appear here — in your own time, and always by choice.
                </p>
              </div>
            </Reveal>
          )}
          {views.map((view, index) => (
            <Reveal key={view.responseId} delay={Math.min(index * 0.05, 0.2)}>
              <SharedResponseCard response={view} />
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
