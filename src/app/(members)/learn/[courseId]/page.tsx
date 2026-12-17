import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import Reveal from "@/components/motion/Reveal";
import { CheckCircle2 } from "lucide-react";
import { canOpenModule, requireEntitlement } from "@/lib/dal/entitlement";
import { getProgressMap } from "@/lib/dal/progress";
import ModuleCard from "@/components/course/ModuleCard";
import { loadCourse } from "@/lib/content/courses/live";
import { getUser } from "@/lib/auth/session";
import { confirmPurchaseOnReturn } from "@/lib/dal/purchases";
import { getEntitlement } from "@/lib/dal/entitlement";
import { hasAcceptedAgreement } from "@/lib/dal/agreement";
import { getCoupleState } from "@/lib/dal/couples";
import { requireUser } from "@/lib/auth/session";
import { PURCHASE_CELEBRATION_ON, celebrationSummary } from "@/lib/billing/celebration";
import PurchaseCelebration from "@/components/purchase/PurchaseCelebration";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Programme Overview",
  robots: { index: false },
};

export default async function CourseOverviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ purchased?: string; session_id?: string }>;
}) {
  const { courseId } = await params;
  const { purchased, session_id: sessionId } = await searchParams;
  const course = await loadCourse(courseId);
  if (!course) notFound();

  // Back from checkout: record the purchase now if the webhook has not yet,
  // so the new modules open straight away. `paid` is set only when Stripe
  // itself confirms this member's session is paid, never from the address.
  let paid: Awaited<ReturnType<typeof confirmPurchaseOnReturn>> = null;
  if (purchased && sessionId) {
    const user = await getUser();
    if (user) paid = await confirmPurchaseOnReturn(sessionId, user.id);
  }

  // The upgrade moment: celebrate, then a guided welcome. It runs before
  // the agreement gate so a first-time buyer still sees it, and its last
  // step leads them through the agreement into their first lesson.
  if (paid && PURCHASE_CELEBRATION_ON) {
    const user = await requireUser(`/learn/${courseId}`);
    const [entitlement, agreed, couple, progressMap] = await Promise.all([
      getEntitlement(user.id, user.profile.complimentaryAccess),
      hasAcceptedAgreement(user.id),
      getCoupleState(user.id),
      getProgressMap(course.id),
    ]);
    const intro = course.modules.find((m) => m.number === 0);
    const summary = celebrationSummary(paid, course, {
      agreed: Boolean(agreed),
      introStarted: Boolean(intro?.lessons.some((l) => progressMap.has(l.id))),
      partner: {
        status: couple?.status === "active" ? "active" : couple?.status === "pending" ? "pending" : "none",
        name: couple?.partnerName ?? null,
        canInvite: entitlement.canInvitePartner,
      },
    });
    if (!agreed) {
      // Nothing behind the moment yet: the agreement comes first.
      return (
        <>
          <PageHeader eyebrow="Your Programme" title={course.title} lede={course.strapline} />
          <PurchaseCelebration summary={summary} />
        </>
      );
    }
    return <ProgrammeOverview course={course} courseId={courseId} celebration={summary} />;
  }

  return <ProgrammeOverview course={course} courseId={courseId} purchasedNote={purchased ? (paid ? "paid" : "pending") : undefined} />;
}

async function ProgrammeOverview({
  course,
  courseId,
  celebration,
  purchasedNote,
}: {
  course: NonNullable<Awaited<ReturnType<typeof loadCourse>>>;
  courseId: string;
  celebration?: ReturnType<typeof celebrationSummary>;
  purchasedNote?: "paid" | "pending";
}) {
  const { entitlement } = await requireEntitlement(`/learn/${courseId}`);
  const progress = await getProgressMap(course.id);

  return (
    <>
      <PageHeader
        eyebrow="Your Programme"
        title={course.title}
        lede={course.strapline}
      />

      <section className="py-16 px-6 bg-cream">
        <div className="max-w-4xl mx-auto space-y-8">
          {purchasedNote && (
            <div className="flex items-start gap-3 bg-sage-pale border border-sage-light/60 rounded-2xl p-5">
              <CheckCircle2 size={18} className="text-sage-dark shrink-0 mt-0.5" aria-hidden />
              <p className="font-body text-sm text-sage-dark leading-relaxed">
                {purchasedNote === "paid"
                  ? "Thank you. Your purchase is complete and a receipt is on its way by email. If anything new does not show as open yet, give it a minute and refresh the page."
                  : "Thank you. We are confirming your payment now. Your new modules open as soon as it is confirmed, so give it a minute and refresh the page."}
              </p>
            </div>
          )}
          {course.modules.map((module, index) => (
            <Reveal key={module.id} delay={Math.min(index * 0.05, 0.3)}>
              <ModuleCard
                module={module}
                courseId={course.id}
                lessonThumbnails
                locked={!canOpenModule(entitlement, module)}
                statusOf={(id) => {
                  const entry = progress.get(id);
                  if (!entry) return undefined;
                  return entry.status === "completed" ? "completed" : "started";
                }}
              />
            </Reveal>
          ))}
        </div>
      </section>
      {celebration && <PurchaseCelebration summary={celebration} />}
    </>
  );
}
