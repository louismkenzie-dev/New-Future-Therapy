import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import TesterFeedbackForm from "@/components/feedback/TesterFeedbackForm";
import { moduleLabel } from "@/lib/content/courses";
import { loadCourse } from "@/lib/content/courses/live";
import { growingTogether } from "@/lib/content/courses/growing-together";
import { requireEntitlement } from "@/lib/dal/entitlement";
import { ownTesterFeedback } from "@/lib/feedback/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "How was this module?",
  robots: { index: false },
};

export default async function ModuleFeedbackPage({ params }: { params: Promise<{ moduleId: string }> }) {
  const { moduleId } = await params;
  const { user, entitlement } = await requireEntitlement(`/learn/feedback/${encodeURIComponent(moduleId)}`);
  if (entitlement.source !== "complimentary") redirect("/feedback");

  const course = await loadCourse(growingTogether.id);
  const index = course?.modules.findIndex((m) => m.id === moduleId) ?? -1;
  if (!course || index < 0) notFound();
  const courseModule = course.modules[index];
  const nextLesson = course.modules.slice(index + 1).find((m) => m.lessons.length > 0)?.lessons[0];
  const earlier = await ownTesterFeedback(user.id, "module", moduleId);

  return (
    <>
      <PageHeader
        eyebrow={`${moduleLabel(courseModule)} · ${courseModule.title}`}
        title="How was this module?"
        lede="A few short questions, about two minutes. Answer as many or as few as you like."
      />
      <section className="py-16 md:py-24 px-6 bg-cream">
        <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-grey-light shadow-sm p-6 md:p-10">
          <TesterFeedbackForm
            moduleId={moduleId}
            moduleNames={[]}
            answers={earlier?.answers ?? {}}
            sentBefore={Boolean(earlier)}
            continueTo={
              nextLesson
                ? { href: `/learn/${course.id}/${nextLesson.id}`, label: "Continue the programme" }
                : { href: `/learn/${course.id}/certificate`, label: "See your certificate" }
            }
          />
        </div>
      </section>
    </>
  );
}
