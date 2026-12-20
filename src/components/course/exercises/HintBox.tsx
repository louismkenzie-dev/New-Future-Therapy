import { Lightbulb } from "lucide-react";
import { withBold } from "@/components/course/blocks/RichText";

/** A gentle prompt under a Questions Together question: a tinted panel
   headed "Hint", so it reads as help rather than part of the question. */
export default function HintBox({ hint }: { hint: string }) {
  return (
    <div className="flex gap-3 rounded-xl bg-sage-pale border border-sage-light/50 px-4 py-3 mb-3">
      <Lightbulb size={16} className="text-sage-dark shrink-0 mt-0.5" aria-hidden="true" />
      <div>
        <p className="font-body text-xs font-medium uppercase tracking-[0.15em] text-sage-dark mb-1">
          Hint
        </p>
        <p className="font-body text-sm text-muted leading-relaxed whitespace-pre-line">{withBold(hint)}</p>
      </div>
    </div>
  );
}
