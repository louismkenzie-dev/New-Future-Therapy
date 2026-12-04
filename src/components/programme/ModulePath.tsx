"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, Clock } from "lucide-react";
import ModuleEmblem from "@/components/course/ModuleEmblem";
import BottomSheet from "@/components/ui/BottomSheet";
import ModuleOverview from "@/components/programme/ModuleOverview";
import type { ModuleOverview as Overview } from "@/lib/content/courses";
import { START_PATH } from "@/lib/billing/bundles";

/* The modules on a phone: a single path to follow with a thumb, rather
   than a stack of tall cards. Each stop opens a sheet with what the module
   offers. Larger screens keep the card grid. */

export interface PathModule {
  id: string;
  label: string;
  title: string;
  tagline: string;
  meta: string;
  price: string;
  overview?: Overview;
}

export default function ModulePath({ modules }: { modules: PathModule[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = modules.find((m) => m.id === openId);

  return (
    <>
      <ol className="relative">
        <span className="absolute left-7 top-8 bottom-8 w-px bg-sage-light" aria-hidden />
        {modules.map((m) => (
          <li key={m.id} className="relative pb-3 last:pb-0">
            <button
              type="button"
              onClick={() => setOpenId(m.id)}
              aria-haspopup="dialog"
              className="w-full flex items-center gap-4 text-left"
            >
              <span className="relative z-10 shrink-0 rounded-full bg-cream">
                <ModuleEmblem moduleId={m.id} />
              </span>
              <span className="flex-1 min-w-0 bg-white rounded-2xl border border-grey-light shadow-sm px-4 py-3.5 flex items-center gap-3 active:border-sage-light transition-colors duration-200">
                <span className="flex-1 min-w-0">
                  <span className="block font-body text-xs text-sage-dark uppercase tracking-[0.2em] mb-0.5">{m.label}</span>
                  <span className="block font-body text-base font-medium text-charcoal leading-snug">{m.title}</span>
                  <span className="block font-body text-sm text-muted mt-0.5">{m.meta}</span>
                </span>
                <ChevronRight size={18} className="shrink-0 text-sage-dark" aria-hidden />
              </span>
            </button>
          </li>
        ))}
      </ol>

      <BottomSheet
        open={Boolean(open)}
        onClose={() => setOpenId(null)}
        eyebrow={open?.label}
        title={open?.title ?? ""}
        footer={
          <Link
            href={START_PATH}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] font-body text-sm bg-sage-dark text-cream px-8 rounded-full"
          >
            Find Your Starting Point
            <ArrowRight size={16} aria-hidden />
          </Link>
        }
      >
        {open && (
          <div>
            <p className="font-body text-base text-muted leading-relaxed">{open.tagline}</p>
            <p className="flex flex-wrap gap-x-5 gap-y-1 font-body text-sm text-muted mt-4">
              <span className="inline-flex items-center gap-1.5">
                <Clock size={15} aria-hidden />
                {open.meta}
              </span>
              <span className="text-charcoal">{open.price}</span>
            </p>
            {open.overview && (
              <div className="mt-6 pt-6 border-t border-grey-light">
                <ModuleOverview overview={open.overview} />
              </div>
            )}
          </div>
        )}
      </BottomSheet>
    </>
  );
}
