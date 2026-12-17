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
  // so the new modules open straight away.
  if (purchased && sessionId) {
    const user = await getUser();
    if (user) await confirmPurchaseOnReturn(sessionId, user.id);
  }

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
          {purchased && (
            <div className="flex items-start gap-3 bg-sage-pale border border-sage-light/60 rounded-2xl p-5">
              <CheckCircle2 size={18} className="text-sage-dark shrink-0 mt-0.5" aria-hidden />
              <p className="font-body text-sm text-sage-dark leading-relaxed">
                Thank you. Your purchase is complete and a receipt is on its way by email. If anything new does
                not show as open yet, give it a minute and refresh the page.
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
    </>
  );
}
