"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Leaf, X } from "lucide-react";
import ReflectionsPanel, { type PanelMessage } from "@/components/reflections/ReflectionsPanel";
import type { VisualSceneEvent } from "@/components/course/visuals/VisualPanel";

/* NewFuture Reflections, docked beside every lesson. A tab on the right
   edge (laptops) or a "Reflect" button above the tab bar (phones); it never
   opens by itself. Opening it pauses any lesson video. It knows which
   visual-lesson moment was on screen, and "Your turn" graphics can open it
   with a ready-made starter. One conversation per lesson, carried over
   between visits. */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function pauseVideos() {
  document.querySelectorAll("mux-player").forEach((el) => {
    (el as unknown as HTMLMediaElement).pause?.();
  });
}

export default function ReflectionsDock({
  courseId,
  lessonId,
  lessonTitle,
  sessionId,
  initialMessages,
}: {
  courseId: string;
  lessonId: string;
  lessonTitle: string;
  sessionId?: string;
  initialMessages: PanelMessage[];
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [scene, setScene] = useState<VisualSceneEvent | null>(null);
  const [starter, setStarter] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const reduce = useReducedMotion();

  const show = (prompt?: string) => {
    pauseVideos();
    if (prompt) setStarter(prompt);
    setMounted(true);
    setOpen(true);
  };

  useEffect(() => {
    const onScene = (e: Event) => setScene((e as CustomEvent<VisualSceneEvent>).detail);
    const onReflect = (e: Event) => show((e as CustomEvent<{ prompt?: string }>).detail?.prompt);
    window.addEventListener("nf:visual-scene", onScene);
    window.addEventListener("nf:reflect", onReflect);
    return () => {
      window.removeEventListener("nf:visual-scene", onScene);
      window.removeEventListener("nf:reflect", onReflect);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const invitation =
    starter ??
    (scene
      ? `I would like to reflect on the part about ${scene.label.replace(/[“”"]/g, "")}.`
      : "I would like to reflect on this lesson.");

  return (
    <>
      {/* Laptops: a tab on the right edge. */}
      <button
        type="button"
        onClick={() => show()}
        aria-expanded={open}
        aria-controls="reflections-dock"
        className={`hidden md:flex fixed right-0 top-1/2 -translate-y-1/2 z-[70] flex-col items-center gap-2 w-11 py-5 rounded-l-2xl bg-sage-dark text-cream shadow-sm hover:bg-charcoal transition-colors duration-200 print:hidden ${
          open ? "md:hidden" : ""
        }`}
      >
        <Leaf size={16} />
        <span className="font-body text-sm tracking-wide [writing-mode:vertical-rl] rotate-180">
          Reflect
        </span>
      </button>

      {/* Phones: a pill above the tab bar. */}
      {!open && (
        <button
          type="button"
          onClick={() => show()}
          aria-controls="reflections-dock"
          className="md:hidden fixed right-4 bottom-[calc(72px+env(safe-area-inset-bottom,0px))] z-[85] inline-flex items-center gap-2 min-h-[48px] px-5 rounded-full bg-sage-dark text-cream shadow-sm font-body text-sm print:hidden"
        >
          <Leaf size={16} />
          Reflect
        </button>
      )}

      <AnimatePresence>
        {open && (
          <motion.div
            key="backdrop"
            className="fixed inset-0 z-[95] bg-charcoal/30"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduce ? undefined : { opacity: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Kept mounted after first open so the conversation stays put. */}
      {mounted && (
        <motion.aside
          id="reflections-dock"
          role="dialog"
          aria-modal="true"
          aria-label="NewFuture Reflections"
          initial={false}
          animate={open ? "open" : "closed"}
          variants={{
            open: { x: 0, y: 0, opacity: 1, pointerEvents: "auto" as const },
            closed: { opacity: 0, pointerEvents: "none" as const },
          }}
          transition={{ duration: reduce ? 0 : 0.5, ease: EASE }}
          className="fixed z-[100] bg-cream flex flex-col inset-x-0 bottom-0 h-[88dvh] rounded-t-2xl border-t border-grey-light md:inset-y-0 md:left-auto md:right-0 md:h-full md:w-[440px] md:rounded-none md:border-t-0 md:border-l"
          style={{ visibility: open ? "visible" : "hidden" }}
        >
          <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-grey-light">
            <div className="min-w-0">
              <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em] mb-1">
                Reflections
              </p>
              <p className="font-heading text-2xl font-light text-charcoal leading-tight truncate">
                {lessonTitle}
              </p>
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Reflections"
              className="inline-flex items-center justify-center w-11 h-11 -mr-2 rounded-full text-muted hover:text-charcoal hover:bg-sage-pale transition-colors duration-200 shrink-0"
            >
              <X size={20} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 md:p-5">
            <ReflectionsPanel
              courseId={courseId}
              lessonId={lessonId}
              sceneId={scene?.sceneId}
              sessionId={sessionId}
              initialMessages={initialMessages}
              invitation={invitation}
              placeholder="What is coming up for you as you work through this lesson?"
            />
          </div>
        </motion.aside>
      )}
    </>
  );
}
