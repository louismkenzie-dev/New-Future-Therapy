import Link from "next/link";
import { ArrowRight, Lock } from "lucide-react";
import type { CourseModule } from "@/lib/content/courses";
import { moduleLabel } from "@/lib/content/courses";
import { formatMinutes, totalTime } from "@/lib/content/courses/timing";
import {
  STANDALONE_CAVEAT,
  fullProgrammePrice,
  isSoldSeparately,
  modulePrice,
} from "@/lib/billing/programme";
import BuyForm from "./BuyForm";
import ModuleOverview from "./ModuleOverview";

/** Shown in place of a lesson from a module the member has not bought:
   what the module covers, and the ways to open it. */
export default function LockedModule({
  courseId,
  module,
}: {
  courseId: string;
  module: CourseModule;
}) {
  const time = totalTime(module.lessons);
  const single = isSoldSeparately(courseId, module);
  return (
    <section className="bg-cream px-5 md:px-6 py-16 md:py-24">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-grey-light shadow-sm p-6 md:p-10">
        <span className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-sage-pale text-sage-dark mb-5">
          <Lock size={20} aria-hidden />
        </span>
        <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em] mb-2">{moduleLabel(module)}</p>
        <h1 className="font-heading text-3xl md:text-4xl font-light text-charcoal leading-tight">{module.title}</h1>
        <p className="font-body text-base text-muted leading-relaxed mt-4">{module.overview?.tagline ?? module.lede}</p>
        <p className="font-body text-sm text-muted mt-4">
          {module.lessons.length} {module.lessons.length === 1 ? "lesson" : "lessons"} · about{" "}
          {formatMinutes(time.totalMinutes)} of video, reading and reflection
        </p>
        {module.overview && (
          <div className="mt-8 pt-8 border-t border-grey-light">
            <ModuleOverview overview={module.overview} />
          </div>
        )}
        <p className="font-body text-base text-charcoal leading-relaxed mt-8">
          This module is not part of your programme yet. You can add it on its own, or open every module at
          once with the full programme.
        </p>
        <div className="mt-6 grid gap-6">
          {single && (
            <BuyForm
              courseId={courseId}
              scope="module"
              moduleId={module.id}
              pricePence={modulePrice(courseId, module.id)}
              label="Add This Module"
              from="learn"
            />
          )}
          <BuyForm
            courseId={courseId}
            scope="programme"
            pricePence={fullProgrammePrice(courseId)}
            label="Unlock the Full Programme"
            from="learn"
            variant={single ? "secondary" : "primary"}
          />
        </div>
        {single && <p className="font-body text-sm text-muted leading-relaxed mt-6">{STANDALONE_CAVEAT}</p>}
        <Link
          href={`/learn/${courseId}`}
          className="inline-flex items-center gap-2 min-h-[44px] mt-6 font-body text-sm text-sage-dark hover:text-charcoal transition-colors duration-200"
        >
          Back to Your Programme
          <ArrowRight size={15} aria-hidden />
        </Link>
      </div>
    </section>
  );
}
