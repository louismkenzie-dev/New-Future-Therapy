"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { Captions, Play } from "lucide-react";
import VisualScene from "@/components/course/visuals/VisualScene";
import { EASE } from "@/components/course/visuals/motifs";
import type { VisualScene as Scene } from "@/lib/content/courses/visuals";

/* A working miniature of a lesson for the programme page: Laura and Esther
   on the left, and on the right the same animated graphics members see
   beside every video, stepping through a short demo on their own.

   DEMO ONLY. The scenes below use words already public on this page (module
   titles, ledes and the practice's own phrases), so nothing from inside the
   lessons is given away. */

const DEMO_SCENES: Scene[] = [
  {
    id: "demo-story",
    template: "keyIdea",
    motif: "pair",
    approx: 0,
    label: "Your story",
    eyebrow: "Module 1 · Your Relationship Journey",
    title: "Every relationship has a story",
    body: "A beginning, a middle and where it is right now. Before anything else, we start with yours.",
  },
  {
    id: "demo-ladder",
    template: "ladder",
    approx: 0,
    label: "Your nervous system",
    eyebrow: "Module 2 · Your Nervous System",
    title: "Why we respond the way we do",
    items: [
      { icon: "sun", title: "Settled", body: "Safe, open and connected" },
      { icon: "zap", title: "Activated", body: "Ready to protect yourself" },
      { icon: "battery-low", title: "Shut down", body: "Overwhelmed or withdrawn" },
    ],
  },
  {
    id: "demo-orbit",
    template: "orbit",
    approx: 0,
    label: "How we work",
    eyebrow: "Throughout the Programme",
    title: "Compassion, curiosity and connection",
    items: [
      { icon: "hand-heart", title: "Compassion", body: "For yourself and each other" },
      { icon: "search", title: "Curiosity", body: "Instead of blame" },
      { icon: "heart-handshake", title: "Connection", body: "Finding your way back" },
    ],
  },
  {
    id: "demo-breath",
    template: "breath",
    approx: 0,
    label: "A moment to settle",
    eyebrow: "Practices You Can Use",
    title: "A moment to settle",
    body: "Short practices sit inside the lessons, ready whenever you need them.",
  },
  {
    id: "demo-turn",
    template: "yourTurn",
    approx: 0,
    label: "Your turn",
    eyebrow: "Then It Is Your Turn",
    title: "Reflect privately, share only what you choose",
    body: "Each lesson ends with questions for you, and conversations for you both.",
  },
];

const SCENE_MS = 8000;

export default function LessonDemo({
  imageSrc,
  imageAlt,
  remote = false,
  priority = false,
}: {
  imageSrc: string;
  imageAlt: string;
  /** True for a still served by the video host (not resized by the site). */
  remote?: boolean;
  priority?: boolean;
}) {
  const reduce = useReducedMotion();
  const frame = useRef<HTMLDivElement>(null);
  const inView = useInView(frame, { margin: "-10% 0px -10% 0px" });
  const [active, setActive] = useState(0);
  const holdUntil = useRef(0);

  useEffect(() => {
    if (reduce || !inView) return;
    const timer = window.setInterval(() => {
      if (Date.now() < holdUntil.current) return;
      setActive((i) => (i + 1) % DEMO_SCENES.length);
    }, SCENE_MS);
    return () => window.clearInterval(timer);
  }, [reduce, inView]);

  const choose = (i: number) => {
    holdUntil.current = Date.now() + 20000;
    setActive(i);
  };
  const scene = DEMO_SCENES[active];

  return (
    <div ref={frame} className="rounded-2xl bg-white border border-grey-light shadow-lg overflow-hidden text-left">
      {/* Title bar */}
      <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-3 border-b border-grey-light">
        <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em] truncate">
          A Lesson, in Miniature
        </p>
        <span className="shrink-0 font-body text-xs text-sage-dark bg-sage-pale border border-sage-light/50 px-3 py-1 rounded-full">
          Demo
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr]">
        {/* The video side */}
        <div className="p-4 sm:p-6 lg:pr-3">
          <div className="relative rounded-xl overflow-hidden bg-charcoal aspect-video max-lg:hidden">
            <Image
              src={imageSrc}
              alt={imageAlt}
              fill
              unoptimized={remote}
              priority={priority}
              sizes="(min-width: 1024px) 560px, 100vw"
              className="object-cover object-[50%_25%]"
            />
            <span className="absolute inset-0 bg-gradient-to-t from-charcoal/60 via-transparent to-transparent" aria-hidden />
            <a
              href="#welcome"
              className="absolute left-4 bottom-4 inline-flex items-center gap-2 min-h-[44px] font-body text-sm bg-cream/95 text-charcoal pl-4 pr-5 rounded-full hover:bg-white transition-colors duration-200"
            >
              <Play size={15} className="text-sage-dark" aria-hidden />
              Watch the Welcome
            </a>
            <span className="absolute right-4 bottom-4 hidden sm:inline-flex items-center justify-center w-11 h-11 rounded-full bg-charcoal/50 text-cream" aria-hidden>
              <Captions size={18} />
            </span>
          </div>
          {/* Progress through the demo */}
          <div className="lg:mt-4 flex gap-1.5" aria-hidden>
            {DEMO_SCENES.map((s, i) => (
              <span key={s.id} className="relative h-1 flex-1 rounded-full bg-grey-light overflow-hidden">
                {i < active && <span className="absolute inset-0 bg-sage" />}
                {i === active && (
                  <motion.span
                    key={`${s.id}-${inView}`}
                    className="absolute inset-0 bg-sage-dark origin-left"
                    initial={reduce ? false : { scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: reduce ? 0 : SCENE_MS / 1000, ease: "linear" }}
                  />
                )}
              </span>
            ))}
          </div>
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="list" aria-label="Moments in this demo">
            {DEMO_SCENES.map((s, i) => (
              <div role="listitem" key={s.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => choose(i)}
                  aria-current={i === active ? "step" : undefined}
                  className={`min-h-[44px] px-4 rounded-full font-body text-sm whitespace-nowrap border transition-colors duration-300 ${
                    i === active
                      ? "bg-sage-dark text-cream border-sage-dark"
                      : "bg-white text-muted border-grey-light hover:border-sage-light hover:text-charcoal"
                  }`}
                >
                  {s.label}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* The graphics side: the real lesson graphics, playing a demo */}
        <div className="p-4 sm:p-6 lg:pl-3 pt-0 lg:pt-6">
          <div className="relative h-full min-h-[24rem] lg:min-h-[26rem] rounded-xl bg-sage-pale border border-sage-light/50 overflow-hidden">
            <span className="pointer-events-none absolute -right-16 -top-20 w-64 h-64 rounded-full bg-sage-light/30 blur-2xl" aria-hidden />
            <div className="relative p-5 sm:p-7">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={scene.id}
                  initial={reduce ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={reduce ? undefined : { opacity: 0, y: -12 }}
                  transition={{ duration: 0.5, ease: EASE }}
                >
                  <VisualScene scene={scene} canReflect={false} />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
