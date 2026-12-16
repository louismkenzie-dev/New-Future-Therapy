"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import BottomSheet from "@/components/ui/BottomSheet";
import ModuleOverview from "@/components/programme/ModuleOverview";
import type { ModuleOverview as Overview } from "@/lib/content/courses";
import { START_PATH } from "@/lib/billing/bundles";

/* "See What This Module Offers" on a module card. The overview opens over
   the page (a centred panel on larger screens, a sheet from the bottom on
   phones) so the cards beside it keep their shape. The ways to begin stay
   in view at the foot of the panel while the words scroll. */
export default function ModuleDetails({
  label,
  title,
  tagline,
  meta,
  price,
  overview,
  note,
  buttonLabel = "See What This Module Offers",
}: {
  label: string;
  title: string;
  tagline: string;
  meta: string;
  price: string;
  overview: Overview;
  /** Replaces the line under the price, e.g. for the Introduction. */
  note?: string;
  buttonLabel?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="mt-5 w-full inline-flex items-center justify-between gap-3 min-h-[44px] px-5 py-3 rounded-full border border-sage-light/50 bg-sage-pale font-body text-sm text-sage-dark text-left hover:border-sage-light hover:bg-white transition-colors duration-200"
      >
        {buttonLabel}
        <ArrowRight size={16} aria-hidden />
      </button>

      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        eyebrow={label}
        title={title}
        footer={<ModuleDetailsFooter price={price} note={note} onNavigate={() => setOpen(false)} />}
      >
        <p className="font-body text-base text-muted leading-relaxed">{tagline}</p>
        <p className="inline-flex items-center gap-1.5 font-body text-sm text-muted mt-4">
          <Clock size={15} aria-hidden />
          {meta}
        </p>
        <div className="mt-6 pt-6 border-t border-grey-light">
          <ModuleOverview overview={overview} />
        </div>
      </BottomSheet>
    </>
  );
}

/** The foot of a module's panel: its price, and the ways to begin. */
export function ModuleDetailsFooter({
  price,
  note = "Less as part of a tailored path or the full programme.",
  onNavigate,
}: {
  price: string;
  note?: string;
  onNavigate: () => void;
}) {
  return (
    <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-5">
      <p className="flex-1 font-body text-sm text-charcoal leading-snug">
        {price}
        <span className="block text-muted">{note}</span>
      </p>
      <div className="flex gap-3">
        <Link
          href="/couples-relationship-programme#options"
          onClick={onNavigate}
          className="flex-1 md:flex-none inline-flex items-center justify-center min-h-[48px] font-body text-sm border border-sage-dark text-sage-dark px-5 rounded-full hover:bg-sage-pale transition-colors duration-200"
        >
          Ways to Begin
        </Link>
        <Link
          href={START_PATH}
          className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 min-h-[48px] font-body text-sm bg-sage-dark text-cream px-5 rounded-full hover:bg-charcoal transition-colors duration-200"
        >
          Get Started
          <ArrowRight size={16} aria-hidden />
        </Link>
      </div>
    </div>
  );
}
