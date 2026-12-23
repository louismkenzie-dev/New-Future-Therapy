import type { Metadata } from "next";
import { redirect } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import TesterFeedbackForm from "@/components/feedback/TesterFeedbackForm";
import { moduleLabel } from "@/lib/content/courses";
import { loadCourse } from "@/lib/content/courses/live";
import { growingTogether } from "@/lib/content/courses/growing-together";
import { requireEntitlement } from "@/lib/dal/entitlement";
import { getProgressMap } from "@/lib/dal/progress";
import { PROGRESS_FINISHED, PROGRESS_NOT_STARTED } from "@/lib/feedback/questions";
import { ownTesterFeedback } from "@/lib/feedback/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Share your feedback",
  robots: { index: false },
};

export default async function FinalFeedbackPage() {
  const { user, entitlement } = await requireEntitlement("/learn/feedback");
  // The detailed form is for testers; everyone else has the site form.
  if (entitlement.source !== "complimentary") redirect("/feedback");

  const [course, progress, earlier] = await Promise.all([
    loadCourse(growingTogether.id),
    getProgressMap(growingTogether.id),
    ownTesterFeedback(user.id, "final"),
  ]);
  const modules = course?.modules ?? [];
  const name = (m: (typeof modules)[number]) => `${moduleLabel(m)}: ${m.title}`;

  // Their furthest module, worked out from the lessons they have opened.
  const done = (id: string) => progress.get(id)?.status === "completed";
  const furthest = modules.findLast((m) => m.lessons.some((l) => progress.has(l.id)));
  const finished = modules.length > 0 && modules.every((m) => m.lessons.every((l) => done(l.id)));
  const reached = finished ? PROGRESS_FINISHED : furthest ? name(furthest) : PROGRESS_NOT_STARTED;

  return (
    <>
      <PageHeader
        eyebrow="Your feedback"
        title="Tell us about the programme"
        lede="Please fill this in when you finish the programme, or if you decide to stop. It takes about ten minutes, and your honest answers help us shape it before it opens to everyone."
      />
      <section className="py-16 md:py-24 px-6 bg-cream">
        <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-grey-light shadow-sm p-6 md:p-10">
          <TesterFeedbackForm
            moduleNames={modules.map(name)}
            answers={earlier?.answers ?? { progress: reached }}
            mayQuote={earlier?.mayQuote}
            sentBefore={Boolean(earlier)}
            continueTo={{ href: "/learn", label: "Back to the programme" }}
          />
        </div>
      </section>
    </>
  );
}
