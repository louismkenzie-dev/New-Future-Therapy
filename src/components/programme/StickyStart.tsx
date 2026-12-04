"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { START_PATH } from "@/lib/billing/bundles";

/* On phones, the way in to the three questions stays within reach of a
   thumb: a bar that rises from the bottom once the opening has scrolled
   away, and steps aside again at the very end of the page. */
export default function StickyStart({ note }: { note: string }) {
  const reduce = useReducedMotion();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const fromEnd = document.documentElement.scrollHeight - (y + window.innerHeight);
      setShow(y > 520 && fromEnd > 420);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="md:hidden fixed inset-x-0 bottom-0 z-40 bg-cream/95 backdrop-blur-sm border-t border-grey-light px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] print:hidden"
          initial={reduce ? { opacity: 0 } : { y: "100%" }}
          animate={reduce ? { opacity: 1 } : { y: 0 }}
          exit={reduce ? { opacity: 0 } : { y: "100%" }}
          transition={{ duration: reduce ? 0 : 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="flex items-center gap-3">
            <p className="flex-1 font-body text-sm text-muted leading-snug">{note}</p>
            <Link
              href={START_PATH}
              className="shrink-0 inline-flex items-center justify-center gap-2 min-h-[48px] font-body text-sm bg-sage-dark text-cream px-6 rounded-full"
            >
              Get Started
              <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
