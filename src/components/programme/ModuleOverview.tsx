import { Check, ChevronDown } from "lucide-react";
import type { ModuleOverview as Overview } from "@/lib/content/courses";

/* A module's overview in Esther's words: who would benefit, what you will
   learn, how it can help and what is included, then the closing line and
   the standalone note. The headings are fixed so every module reads the
   same way; the words come from the module's `overview` in its content
   file. */

const SECTIONS: { heading: string; key: keyof Pick<Overview, "whoWouldBenefit" | "whatYouWillLearn" | "howItCanHelp" | "whatsIncluded"> }[] = [
  { heading: "Who Would Benefit?", key: "whoWouldBenefit" },
  { heading: "What You Will Learn", key: "whatYouWillLearn" },
  { heading: "How This Module Can Help", key: "howItCanHelp" },
  { heading: "What’s Included?", key: "whatsIncluded" },
];

export default function ModuleOverview({ overview }: { overview: Overview }) {
  return (
    <div>
      <div className="space-y-7">
        {SECTIONS.map(({ heading, key }) => {
          const points = overview[key];
          if (!points.length) return null;
          return (
            <section key={key}>
              <h4 className="font-heading text-xl font-medium text-charcoal mb-3">{heading}</h4>
              {key === "whoWouldBenefit" && overview.audienceIntro && (
                <p className="font-body text-base text-muted leading-relaxed mb-3">{overview.audienceIntro}</p>
              )}
              <ul className="space-y-2.5">
                {points.map((p) => (
                  <li key={p} className="flex gap-3 font-body text-base text-muted leading-relaxed">
                    <Check size={18} className="text-sage-dark shrink-0 mt-1" aria-hidden />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      {overview.closing && (
        <p className="font-heading text-2xl font-light italic text-charcoal leading-snug mt-8">{overview.closing}</p>
      )}
      {overview.standaloneNote && (
        <p className="font-body text-sm text-muted leading-relaxed mt-4">{overview.standaloneNote}</p>
      )}
    </div>
  );
}

/** The overview folded away behind a "See What This Module Offers" toggle,
   for module cards. */
export function ModuleOverviewToggle({ overview }: { overview: Overview }) {
  return (
    <details className="group mt-5 rounded-xl border border-sage-light/50 bg-sage-pale">
      <summary className="flex items-center justify-between gap-3 cursor-pointer list-none min-h-[44px] px-5 py-3 font-body text-sm text-sage-dark">
        See What This Module Offers
        <ChevronDown size={16} aria-hidden className="transition-transform duration-300 group-open:rotate-180" />
      </summary>
      <div className="px-5 pb-6 pt-1">
        <ModuleOverview overview={overview} />
      </div>
    </details>
  );
}
