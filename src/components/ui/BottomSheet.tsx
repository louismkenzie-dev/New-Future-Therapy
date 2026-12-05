"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls, useReducedMotion } from "motion/react";
import { X } from "lucide-react";

/* A sheet that rises from the bottom of the screen on phones, and sits as
   a centred panel on larger screens. Closes with the X, the backdrop,
   Escape, or by dragging its handle down. The page behind does not scroll
   while it is open, and focus returns to whatever opened it. */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function BottomSheet({
  open,
  onClose,
  title,
  eyebrow,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  children: ReactNode;
  /** Stays fixed at the bottom of the sheet (a button, usually). */
  footer?: ReactNode;
}) {
  const reduce = useReducedMotion();
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const drag = useDragControls();

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = before;
      window.removeEventListener("keydown", onKey);
      opener?.focus?.();
    };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center">
          <motion.div
            className="absolute inset-0 bg-charcoal/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.4 }}
            onClick={onClose}
            aria-hidden
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className="relative w-full md:max-w-2xl max-h-[90dvh] md:max-h-[85dvh] flex flex-col bg-cream rounded-t-2xl md:rounded-2xl border border-grey-light shadow-xl outline-none"
            initial={reduce ? { opacity: 0 } : { y: "100%" }}
            animate={reduce ? { opacity: 1 } : { y: 0 }}
            exit={reduce ? { opacity: 0 } : { y: "100%" }}
            transition={{ duration: reduce ? 0 : 0.55, ease: EASE }}
            drag={reduce ? false : "y"}
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 110 || info.velocity.y > 600) onClose();
            }}
          >
            <div
              className="shrink-0 pt-3 pb-1 flex justify-center md:hidden touch-none cursor-grab"
              onPointerDown={(e) => drag.start(e)}
              aria-hidden
            >
              <span className="w-10 h-1.5 rounded-full bg-grey-light" />
            </div>
            <div className="shrink-0 flex items-start justify-between gap-4 px-6 pt-3 md:pt-6 pb-4">
              <div>
                {eyebrow && <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em] mb-1.5">{eyebrow}</p>}
                <h2 id={titleId} className="font-heading text-3xl font-light text-charcoal leading-tight">
                  {title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="shrink-0 inline-flex items-center justify-center w-11 h-11 -mr-2 rounded-full text-charcoal hover:bg-sage-pale transition-colors duration-200"
              >
                <X size={20} aria-hidden />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain px-6 pb-6" data-lenis-prevent>
              {children}
            </div>
            {footer && (
              <div className="shrink-0 border-t border-grey-light bg-cream px-6 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] md:rounded-b-2xl">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
