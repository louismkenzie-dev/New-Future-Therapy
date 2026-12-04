"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check } from "lucide-react";
import { PATH_REASONS, PATH_STORAGE_KEY, START_PATH, type PathAnswers } from "@/lib/billing/bundles";

/* The "Your Tailored Path" card in Ways to Begin. For someone new it leads
   into the three questions, with a few of the answers lighting up in turn;
   for someone who has already answered, it leads back to their path. */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const SAMPLE = PATH_REASONS.slice(0, 5);

export default function YourPathCard({ saving }: { saving: string }) {
  const reduce = useReducedMotion();
  const [answered, setAnswered] = useState(false);
  const [lit, setLit] = useState(0);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(PATH_STORAGE_KEY) ?? "null") as PathAnswers | null;
      setAnswered(Boolean(saved?.reasons?.length));
    } catch {
      /* No saved answers. */
    }
  }, []);

  useEffect(() => {
    if (reduce) return;
    const timer = window.setInterval(() => setLit((i) => (i + 1) % SAMPLE.length), 2200);
    return () => window.clearInterval(timer);
  }, [reduce]);

  return (
    <div className="relative bg-sage-dark rounded-2xl shadow-sm p-8 md:p-10 overflow-hidden h-full flex flex-col">
      <span className="pointer-events-none absolute -right-20 -top-24 w-72 h-72 rounded-full bg-sage/40 blur-3xl" aria-hidden />
      <div className="relative flex-1">
        <p className="font-body text-xs text-sage-light uppercase tracking-[0.25em] mb-3">Recommended if You Are New</p>
        <h3 className="font-heading text-3xl font-light text-cream">Your Tailored Path</h3>
        <p className="font-body text-base text-sage-light leading-relaxed mt-4">
          Tell us what brings you here, and we will suggest the modules that fit, {saving}.
        </p>
        <ul className="mt-6 space-y-2.5" aria-hidden>
          {SAMPLE.map((r, i) => {
            const on = !reduce && i === lit;
            return (
              <motion.li
                key={r.id}
                className="flex items-center gap-3 rounded-full border px-4 py-2.5 font-body text-sm"
                animate={{
                  backgroundColor: on ? "rgba(245,243,239,1)" : "rgba(245,243,239,0)",
                  borderColor: on ? "rgba(245,243,239,1)" : "rgba(196,217,198,0.35)",
                  color: on ? "#2D2926" : "#C4D9C6",
                }}
                transition={{ duration: 0.9, ease: EASE }}
              >
                <span
                  className={`inline-flex items-center justify-center w-5 h-5 rounded-full border transition-colors duration-700 ${
                    on ? "bg-sage-dark border-sage-dark text-cream" : "border-sage-light/50 text-transparent"
                  }`}
                >
                  <Check size={12} strokeWidth={3} />
                </span>
                {r.title}
              </motion.li>
            );
          })}
        </ul>
      </div>
      <div className="relative mt-8">
        <Link
          href={START_PATH}
          className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] font-body text-sm bg-cream text-charcoal px-8 py-4 rounded-full hover:bg-white transition-colors duration-200"
        >
          {answered ? "Return to Your Tailored Path" : "Find Your Starting Point"}
          <ArrowRight size={16} aria-hidden />
        </Link>
        <p className="font-body text-xs text-sage-light mt-4 text-center">Three short questions. No account needed.</p>
      </div>
    </div>
  );
}
