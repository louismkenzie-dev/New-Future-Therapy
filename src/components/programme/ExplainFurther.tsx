import { ChevronDown } from "lucide-react";
import { MODULE_CROSS_REFERENCES } from "@/lib/billing/programme";

/** "Explain Further": short notes on ideas a module borrows from another,
   for someone who bought it on its own. Renders nothing until Esther's
   notes for the module are in. */
export default function ExplainFurther({ moduleId }: { moduleId: string }) {
  const refs = MODULE_CROSS_REFERENCES[moduleId] ?? [];
  if (!refs.length) return null;
  return (
    <details className="group rounded-xl border border-sage-light/50 bg-sage-pale">
      <summary className="flex items-center justify-between gap-3 cursor-pointer list-none min-h-[44px] px-5 py-3 font-body text-sm text-sage-dark">
        Explain Further: ideas from other modules
        <ChevronDown size={16} aria-hidden className="transition-transform duration-300 group-open:rotate-180" />
      </summary>
      <ul className="px-5 pb-5 space-y-4">
        {refs.map((r) => (
          <li key={r.idea}>
            <p className="font-body text-sm font-medium text-charcoal">{r.idea}</p>
            <p className="font-body text-sm text-muted leading-relaxed mt-1">{r.explanation}</p>
          </li>
        ))}
      </ul>
    </details>
  );
}
