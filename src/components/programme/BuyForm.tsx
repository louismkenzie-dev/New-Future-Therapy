import { ArrowRight } from "lucide-react";
import { buyProgramme } from "@/app/actions/billing";
import { SIGNUPS_OPEN } from "@/lib/launch";
import { formatPence } from "@/lib/billing/plans";

/** The buy button for the whole programme or one module, with the
   agreement to start straight away that UK law asks for on digital
   content. Shows a calm "opening soon" or "price to be confirmed" instead
   while either is the case. */
export default function BuyForm({
  courseId,
  scope,
  moduleId,
  pricePence,
  label,
  from = "page",
  variant = "primary",
  forceOpen = false,
  testOnePound = false,
}: {
  courseId: string;
  scope: "programme" | "module";
  moduleId?: string;
  pricePence: number | null;
  label: string;
  from?: "page" | "learn";
  variant?: "primary" | "secondary";
  /** Show the real form while checkout is closed (named testers only). */
  forceOpen?: boolean;
  /** Ask for a £1 test payment instead (honoured for named testers only). */
  testOnePound?: boolean;
}) {
  if (pricePence === null) {
    return (
      <p className="font-body text-sm text-sage-dark bg-sage-pale border border-sage-light/50 px-6 py-3 rounded-full text-center">
        Price to be confirmed
      </p>
    );
  }
  if (!SIGNUPS_OPEN && !forceOpen) {
    return (
      <p className="font-body text-sm text-sage-dark bg-sage-pale border border-sage-light/50 px-6 py-3 rounded-full text-center">
        Opening soon · {formatPence(pricePence)}
      </p>
    );
  }
  const id = `start-now-${scope}-${moduleId ?? "all"}`;
  return (
    <form action={buyProgramme} className="space-y-4">
      <input type="hidden" name="courseId" value={courseId} />
      <input type="hidden" name="scope" value={scope} />
      {moduleId && <input type="hidden" name="moduleId" value={moduleId} />}
      <input type="hidden" name="from" value={from} />
      {testOnePound && <input type="hidden" name="testOnePound" value="1" />}
      <label htmlFor={id} className="flex items-start gap-3 font-body text-sm text-muted leading-relaxed cursor-pointer">
        <input id={id} name="startNow" type="checkbox" required className="mt-1 h-5 w-5 shrink-0 accent-sage-dark" />
        <span>
          I would like access straight away, and I understand that once I start, I can no longer cancel for a
          refund under the 14-day cooling-off period.
        </span>
      </label>
      <button
        type="submit"
        className={
          variant === "primary"
            ? "w-full inline-flex items-center justify-center gap-2 min-h-[44px] font-body text-sm bg-sage-dark text-cream px-8 py-4 rounded-full hover:bg-charcoal transition-colors duration-200"
            : "w-full inline-flex items-center justify-center gap-2 min-h-[44px] font-body text-sm border border-sage-dark text-sage-dark px-8 py-4 rounded-full hover:bg-sage-pale transition-colors duration-200"
        }
      >
        {label} · {formatPence(pricePence)}
        <ArrowRight size={16} aria-hidden />
      </button>
    </form>
  );
}
