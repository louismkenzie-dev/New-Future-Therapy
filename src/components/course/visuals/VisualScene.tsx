"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { courseIcon } from "@/components/course/blocks/courseIcons";
import type { VisualScene as Scene } from "@/lib/content/courses/visuals";

/* The animated graphic templates. Motion follows the site's "slow exhale"
   language: fade and a gentle rise, 0.9s, ease [0.22, 1, 0.36, 1]; items
   arrive one after another. Nothing bounces, spins or zooms in. With
   reduced motion everything simply appears. */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function useRise() {
  const reduce = useReducedMotion();
  return (delay = 0) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 32 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.9, ease: EASE, delay },
        };
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  const rise = useRise();
  return (
    <motion.p
      {...rise(0)}
      className="font-body text-xs text-sage-dark uppercase tracking-[0.25em] mb-3"
    >
      {children}
    </motion.p>
  );
}

function Title({ children, large = false }: { children: React.ReactNode; large?: boolean }) {
  const rise = useRise();
  return (
    <motion.h3
      {...rise(0.1)}
      className={`font-heading font-light text-charcoal leading-tight text-balance ${
        large ? "text-3xl sm:text-4xl" : "text-2xl sm:text-3xl"
      }`}
    >
      {children}
    </motion.h3>
  );
}

function Body({ children, delay = 0.2 }: { children: React.ReactNode; delay?: number }) {
  const rise = useRise();
  return (
    <motion.p {...rise(delay)} className="font-body text-base text-muted leading-relaxed mt-3">
      {children}
    </motion.p>
  );
}

function KeyIdea({ scene }: { scene: Scene }) {
  const rise = useRise();
  return (
    <div>
      {scene.eyebrow && <Eyebrow>{scene.eyebrow}</Eyebrow>}
      <motion.span
        {...rise(0.05)}
        className="block w-8 h-0.5 bg-sage rounded-full mb-5"
        aria-hidden="true"
      />
      <Title large>{scene.title}</Title>
      {scene.body && <Body>{scene.body}</Body>}
    </div>
  );
}

function Trio({ scene }: { scene: Scene }) {
  const rise = useRise();
  return (
    <div>
      {scene.eyebrow && <Eyebrow>{scene.eyebrow}</Eyebrow>}
      <Title>{scene.title}</Title>
      {scene.body && <Body>{scene.body}</Body>}
      <ul className="mt-6 space-y-3">
        {scene.items?.map((item, i) => {
          const Icon = courseIcon(item.icon);
          return (
            <motion.li
              key={item.title}
              {...rise(0.45 + i * 0.35)}
              className="flex items-start gap-4 bg-white rounded-2xl border border-grey-light shadow-sm px-4 py-3"
            >
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-sage-dark text-cream shrink-0">
                <Icon size={18} strokeWidth={1.75} />
              </span>
              <div className="min-w-0 pt-1.5">
                <p className="font-body text-base font-medium text-charcoal leading-snug">{item.title}</p>
                {item.body && (
                  <p className="font-body text-base text-muted leading-snug mt-0.5">{item.body}</p>
                )}
              </div>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}

/* Three rungs on a rail; the lit rung (if any) is marked by a dot that
   glides along the rail between scenes (shared layout id). */
function Ladder({ scene }: { scene: Scene }) {
  const rise = useRise();
  const reduce = useReducedMotion();
  const lit = scene.highlight;
  return (
    <div>
      {/* Keyed so the words rise afresh while the ladder itself stays put. */}
      <div key={scene.id} className="min-h-[9rem]">
        {scene.eyebrow && <Eyebrow>{scene.eyebrow}</Eyebrow>}
        <Title>{scene.title}</Title>
        {scene.body && <Body>{scene.body}</Body>}
      </div>
      <div className="relative mt-6 pl-8">
        <motion.span
          className="absolute left-3 top-3 bottom-3 w-0.5 bg-sage-light rounded-full origin-top"
          initial={reduce ? false : { scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ duration: 1.2, ease: EASE }}
          aria-hidden="true"
        />
        <ol className="space-y-3">
          {scene.items?.map((rung, i) => {
            const Icon = courseIcon(rung.icon);
            const on = lit === i;
            const dim = lit !== undefined && !on;
            return (
              <motion.li
                key={rung.title}
                {...(lit === undefined ? rise(0.4 + i * 0.4) : {})}
                className={`relative flex items-center gap-3 rounded-2xl border px-4 py-3 transition-colors duration-700 ${
                  on
                    ? "bg-sage-dark border-sage-dark text-cream"
                    : "bg-white border-grey-light text-charcoal"
                } ${dim ? "opacity-60" : ""}`}
                aria-current={on ? "true" : undefined}
              >
                {on && (
                  <motion.span
                    layoutId="ladder-marker"
                    transition={{ duration: reduce ? 0 : 0.9, ease: EASE }}
                    className="absolute -left-[25px] w-3 h-3 rounded-full bg-sage-dark ring-4 ring-sage-pale"
                    aria-hidden="true"
                  />
                )}
                <Icon size={18} strokeWidth={1.75} className={on ? "text-sage-light" : "text-sage-dark"} />
                <div className="min-w-0">
                  <p className="font-body text-base font-medium leading-snug">{rung.title}</p>
                  {rung.body && (
                    <p className={`font-body text-sm leading-snug ${on ? "text-cream/90" : "text-muted"}`}>
                      {rung.body}
                    </p>
                  )}
                </div>
              </motion.li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

function Contrast({ scene }: { scene: Scene }) {
  const rise = useRise();
  const [a, b] = scene.items ?? [];
  return (
    <div>
      {scene.eyebrow && <Eyebrow>{scene.eyebrow}</Eyebrow>}
      <Title>{scene.title}</Title>
      <div className="mt-6 space-y-3">
        {a && (
          <motion.div {...rise(0.4)} className="bg-white rounded-2xl border border-grey-light shadow-sm p-5">
            <p className="font-body text-xs text-sage-dark uppercase tracking-[0.2em] mb-2">{a.title}</p>
            <p className="font-heading text-2xl italic font-light text-charcoal leading-snug">{a.body}</p>
          </motion.div>
        )}
        {b && (
          <motion.div {...rise(1.1)} className="bg-sage-dark rounded-2xl p-5">
            <p className="font-body text-xs text-sage-light uppercase tracking-[0.2em] mb-2">{b.title}</p>
            <p className="font-body text-base text-cream leading-relaxed">{b.body}</p>
          </motion.div>
        )}
      </div>
    </div>
  );
}

/* A soft ellipse that fills over six seconds and empties over eight. */
function Breath({ scene }: { scene: Scene }) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<"in" | "out">("in");

  useEffect(() => {
    if (reduce) return;
    let timer: number;
    const cycle = (next: "in" | "out") => {
      setPhase(next);
      timer = window.setTimeout(() => cycle(next === "in" ? "out" : "in"), next === "in" ? 6000 : 8000);
    };
    cycle("in");
    return () => window.clearTimeout(timer);
  }, [reduce]);

  return (
    <div className="text-center">
      {scene.eyebrow && <Eyebrow>{scene.eyebrow}</Eyebrow>}
      <Title>{scene.title}</Title>
      <div className="relative mx-auto my-6 w-44 h-44 flex items-center justify-center" aria-hidden="true">
        <motion.span
          className="absolute inset-0 rounded-full bg-sage-light/60"
          animate={reduce ? undefined : { scale: [0.62, 1, 0.62] }}
          transition={{ duration: 14, times: [0, 6 / 14, 1], ease: "easeInOut", repeat: Infinity }}
          style={reduce ? { scale: 0.85 } : undefined}
        />
        <span className="absolute inset-8 rounded-full bg-sage/25" />
        <span className="relative font-heading text-2xl italic text-sage-dark">
          {reduce ? "Slowly" : phase === "in" ? "Breathe in" : "Breathe out"}
        </span>
      </div>
      {scene.body && <p className="font-body text-base text-muted leading-relaxed">{scene.body}</p>}
    </div>
  );
}

function YourTurn({ scene, canReflect }: { scene: Scene; canReflect: boolean }) {
  const rise = useRise();
  return (
    <div>
      {scene.eyebrow && <Eyebrow>{scene.eyebrow}</Eyebrow>}
      <Title large>{scene.title}</Title>
      {scene.body && <Body>{scene.body}</Body>}
      {canReflect && scene.reflectPrompt && (
        <motion.div {...rise(0.5)} className="mt-6">
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent("nf:reflect", { detail: { prompt: scene.reflectPrompt } })
              )
            }
            className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm bg-sage-dark text-cream px-6 py-3 rounded-full hover:bg-charcoal transition-colors duration-200"
          >
            Reflect on This
            <ArrowRight size={16} />
          </button>
        </motion.div>
      )}
    </div>
  );
}

export default function VisualScene({ scene, canReflect }: { scene: Scene; canReflect: boolean }) {
  switch (scene.template) {
    case "keyIdea":
      return <KeyIdea scene={scene} />;
    case "trio":
      return <Trio scene={scene} />;
    case "ladder":
      return <Ladder scene={scene} />;
    case "contrast":
      return <Contrast scene={scene} />;
    case "breath":
      return <Breath scene={scene} />;
    case "yourTurn":
      return <YourTurn scene={scene} canReflect={canReflect} />;
  }
}
