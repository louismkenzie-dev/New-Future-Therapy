"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { courseIcon } from "@/components/course/blocks/courseIcons";
import type { VisualScene as Scene, VisualItem } from "@/lib/content/courses/visuals";
import {
  EASE,
  LeafMotif,
  PairMotif,
  PenMotif,
  QuoteMarks,
  RippleMotif,
  WaveMotif,
  useDraw,
} from "./motifs";

/* The animated scene templates. Each pairs a drawn, moving illustration
   with a few words from the lesson. Motion follows the site's "slow exhale"
   language: fade and a gentle rise (0.9s, ease [0.22, 1, 0.36, 1]), lines
   that draw themselves, one thing lighting up after another. Nothing
   bounces, spins or zooms in. With reduced motion everything is shown
   complete and still. */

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

/* Steps through a set of items on a slow beat, so one lights up after
   another. Tapping an item chooses it and holds it for a while. Returns -1
   with reduced motion (callers then show every item in full). */
function useCycle(count: number, everyMs: number): [number, (i: number) => void] {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const holdUntil = useRef(0);
  useEffect(() => {
    if (reduce || count < 2) return;
    const timer = window.setInterval(() => {
      if (Date.now() < holdUntil.current) return;
      setActive((i) => (i + 1) % count);
    }, everyMs);
    return () => window.clearInterval(timer);
  }, [reduce, count, everyMs]);
  const choose = (i: number) => {
    holdUntil.current = Date.now() + 12000;
    setActive(i);
  };
  return [reduce ? -1 : Math.min(active, count - 1), choose];
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  const rise = useRise();
  return (
    <motion.p {...rise(0)} className="font-body text-xs text-sage-dark uppercase tracking-[0.25em] mb-2.5">
      {children}
    </motion.p>
  );
}

/* Headline whose words rise into place one after another. */
function Title({ text, large = false }: { text: string; large?: boolean }) {
  const reduce = useReducedMotion();
  const words = text.split(" ");
  return (
    <h3
      className={`font-heading font-light text-charcoal leading-[1.1] text-balance ${
        large ? "text-[1.75rem] sm:text-4xl" : "text-2xl sm:text-3xl"
      }`}
    >
      {words.map((word, i) => (
        <span key={i} className="inline-block overflow-hidden align-bottom pb-[0.12em] -mb-[0.12em]">
          <motion.span
            className="inline-block"
            initial={reduce ? false : { y: "105%" }}
            animate={{ y: 0 }}
            transition={{ duration: 0.9, ease: EASE, delay: 0.1 + i * 0.06 }}
          >
            {word}
            {i < words.length - 1 ? " " : ""}
          </motion.span>
        </span>
      ))}
    </h3>
  );
}

function Body({ children, delay = 0.35 }: { children: React.ReactNode; delay?: number }) {
  const rise = useRise();
  return (
    <motion.p {...rise(delay)} className="font-body text-base text-muted leading-relaxed mt-3">
      {children}
    </motion.p>
  );
}

function Stage({ children, tall = false }: { children: React.ReactNode; tall?: boolean }) {
  return <div className={`relative mx-auto w-full max-w-sm ${tall ? "h-40 sm:h-48" : "h-32 sm:h-44"} mb-4`}>{children}</div>;
}

function KeyIdea({ scene }: { scene: Scene }) {
  const Icon = scene.icon ? courseIcon(scene.icon) : undefined;
  const motif = scene.icon ? "ripple" : (scene.motif ?? "leaf");
  return (
    <div>
      <Stage>
        {motif === "leaf" && <LeafMotif />}
        {motif === "ripple" && <RippleMotif icon={Icon} />}
        {motif === "pair" && <PairMotif />}
        {motif === "wave" && <WaveMotif />}
      </Stage>
      {scene.eyebrow && <Eyebrow>{scene.eyebrow}</Eyebrow>}
      <Title text={scene.title} large />
      {scene.body && <Body>{scene.body}</Body>}
    </div>
  );
}

/* Ideas arranged around a centre. Lines grow out to each one, then a small
   light travels from the centre to whichever idea is being shown. */
function Orbit({ scene }: { scene: Scene }) {
  const items = scene.items ?? [];
  const [active, choose] = useCycle(items.length, 3600);
  const reduce = useReducedMotion();
  const draw = useDraw();
  const rise = useRise();
  const n = items.length;
  const points = items.map((_, i) => {
    const angle = (-90 + (i * 360) / n + (n === 2 ? 90 : 0)) * (Math.PI / 180);
    return { x: 50 + 38 * Math.cos(angle), y: 50 + 36 * Math.sin(angle) };
  });
  return (
    <div>
      {scene.eyebrow && <Eyebrow>{scene.eyebrow}</Eyebrow>}
      <Title text={scene.title} />
      <div className="relative mx-auto w-full max-w-sm h-44 sm:h-52 mt-4">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full" aria-hidden="true">
          {points.map((p, i) => (
            <motion.line
              key={i} x1="50" y1="50" x2={p.x} y2={p.y}
              className={active === i ? "stroke-sage-dark" : "stroke-sage-light"}
              strokeWidth="1.5" vectorEffect="non-scaling-stroke"
              {...draw(0.3 + i * 0.2, 1)}
            />
          ))}
        </svg>
        {!reduce && active >= 0 && (
          <motion.span
            key={active}
            className="absolute w-2.5 h-2.5 -ml-[5px] -mt-[5px] rounded-full bg-sage-dark"
            initial={{ left: "50%", top: "50%", opacity: 0 }}
            animate={{ left: `${points[active].x}%`, top: `${points[active].y}%`, opacity: [0, 1, 1, 0] }}
            transition={{ duration: 1.4, ease: EASE }}
            aria-hidden="true"
          />
        )}
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-sage-light ring-8 ring-sage-light/30" aria-hidden="true" />
        {items.map((item, i) => {
          const Icon = courseIcon(item.icon);
          const on = active === i;
          return (
            <motion.button
              key={item.title}
              type="button"
              onClick={() => choose(i)}
              aria-label={item.title}
              aria-pressed={on}
              {...rise(0.5 + i * 0.2)}
              style={{ left: `${points[i].x}%`, top: `${points[i].y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center justify-center w-12 h-12 rounded-full border transition-colors duration-700 ${
                on ? "bg-sage-dark border-sage-dark text-cream" : "bg-white border-sage-light text-sage-dark"
              }`}
            >
              <Icon size={20} strokeWidth={1.75} />
            </motion.button>
          );
        })}
      </div>
      <ul className="mt-4 space-y-1.5">
        {items.map((item, i) => {
          const on = active === i || active === -1;
          return (
            <motion.li key={item.title} {...rise(0.7 + i * 0.15)}>
              <button
                type="button"
                onClick={() => choose(i)}
                className={`w-full text-left rounded-xl px-4 py-2.5 min-h-[44px] transition-colors duration-700 ${
                  active === i ? "bg-white border border-grey-light shadow-sm" : "border border-transparent"
                }`}
              >
                <span className={`font-body text-base leading-snug ${on ? "text-charcoal font-medium" : "text-muted"}`}>
                  {item.title}
                </span>
                {item.body && on && (
                  <motion.span
                    initial={reduce ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.7, ease: EASE }}
                    className="block font-body text-base text-muted leading-snug mt-0.5"
                  >
                    {item.body}
                  </motion.span>
                )}
              </button>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}

/* A winding path with stops. The path draws itself, then a marker walks
   from stop to stop, each one lighting as it is reached. */
function Journey({ scene, brief = false }: { scene: Scene; brief?: boolean }) {
  const items = scene.items ?? [];
  const [active, choose] = useCycle(items.length, brief ? 1800 : 3800);
  const reduce = useReducedMotion();
  const draw = useDraw();
  const rise = useRise();
  const bends = Math.max(2, items.length);
  let path = "M12 0";
  for (let i = 0; i < bends; i++) {
    const y0 = (i * 100) / bends;
    const y1 = ((i + 1) * 100) / bends;
    const side = i % 2 ? 2 : 22;
    path += ` C ${side} ${y0 + (y1 - y0) * 0.33}, ${side} ${y0 + (y1 - y0) * 0.66}, 12 ${y1}`;
  }
  return (
    <div>
      {scene.eyebrow && <Eyebrow>{scene.eyebrow}</Eyebrow>}
      <Title text={scene.title} large={brief} />
      {scene.body && <Body>{scene.body}</Body>}
      <div className="relative mt-5">
        <svg viewBox="0 0 24 100" preserveAspectRatio="none" className="absolute left-3 top-4 bottom-4 w-6 h-[calc(100%-2rem)]" aria-hidden="true">
          <motion.path d={path} fill="none" className="stroke-sage-light" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" {...draw(0.3, 2.2)} />
        </svg>
        <ol className="relative space-y-2">
          {items.map((item, i) => {
            const Icon = item.icon ? courseIcon(item.icon) : null;
            const reached = active === -1 || i <= active;
            const on = active === i;
            return (
              <motion.li key={`${i}-${item.title}`} {...rise(0.5 + i * (brief ? 0.15 : 0.25))}>
                <button
                  type="button"
                  onClick={() => choose(i)}
                  className="w-full text-left flex items-start gap-4 min-h-[48px] py-1"
                >
                  <span className="relative shrink-0">
                    {on && (
                      <motion.span
                        layoutId={`journey-${scene.id}`}
                        transition={{ duration: reduce ? 0 : 0.9, ease: EASE }}
                        className="absolute -inset-1.5 rounded-full border-2 border-sage"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`relative inline-flex items-center justify-center w-12 h-12 rounded-full border font-heading text-xl transition-colors duration-700 ${
                        reached ? "bg-sage-dark border-sage-dark text-cream" : "bg-white border-sage-light text-sage-dark"
                      }`}
                    >
                      {Icon ? <Icon size={20} strokeWidth={1.75} /> : i + 1}
                    </span>
                  </span>
                  <span className="min-w-0 pt-2.5">
                    <span className={`block font-body text-base leading-snug transition-colors duration-700 ${on || active === -1 ? "text-charcoal font-medium" : "text-muted"}`}>
                      {item.title}
                    </span>
                    {item.body && (on || active === -1) && (
                      <motion.span
                        initial={reduce ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.7, ease: EASE }}
                        className="block font-body text-base text-muted leading-snug mt-0.5"
                      >
                        {item.body}
                      </motion.span>
                    )}
                  </span>
                </button>
              </motion.li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

/* A drawn ladder. A light rests on the rung being spoken about and glides
   to the next; before any rung is named it moves gently up and down. */
const RUNG_HEIGHT = 80;
function Ladder({ scene }: { scene: Scene }) {
  const rungs = scene.items ?? [];
  const lit = scene.highlight;
  const reduce = useReducedMotion();
  const draw = useDraw();
  const rise = useRise();
  const height = rungs.length * RUNG_HEIGHT;
  const rungY = (i: number) => RUNG_HEIGHT / 2 + i * RUNG_HEIGHT;
  const roaming = lit === undefined && !reduce;
  return (
    <div>
      {/* Keyed so the words rise afresh while the ladder itself stays put. */}
      <div key={scene.id} className="min-h-[8.5rem]">
        {scene.eyebrow && <Eyebrow>{scene.eyebrow}</Eyebrow>}
        <Title text={scene.title} />
        {scene.body && <Body>{scene.body}</Body>}
      </div>
      <div className="flex gap-3 mt-4">
        <svg viewBox={`0 0 88 ${height}`} className="w-[88px] shrink-0" style={{ height }} aria-hidden="true">
          <motion.path d={`M24 4 L 24 ${height - 4}`} className="stroke-sage-dark" strokeWidth="3" strokeLinecap="round" fill="none" {...draw(0, 1.4)} />
          <motion.path d={`M64 4 L 64 ${height - 4}`} className="stroke-sage-dark" strokeWidth="3" strokeLinecap="round" fill="none" {...draw(0.15, 1.4)} />
          {rungs.map((_, i) => (
            <motion.path key={i} d={`M24 ${rungY(i)} L 64 ${rungY(i)}`} className="stroke-sage" strokeWidth="3" strokeLinecap="round" fill="none" {...draw(0.8 + i * 0.25, 0.6)} />
          ))}
          <motion.circle
            cx="44" r="15" className="fill-sage-light/70"
            initial={{ cy: rungY(lit ?? 0) }}
            animate={{ cy: roaming ? rungs.map((_, i) => rungY(i)).concat(rungY(0)) : rungY(lit ?? 0) }}
            transition={roaming ? { duration: 9, repeat: Infinity, ease: "easeInOut" } : { duration: reduce ? 0 : 1.2, ease: EASE }}
          />
          <motion.circle
            cx="44" r="7" className="fill-sage-dark"
            initial={{ cy: rungY(lit ?? 0) }}
            animate={{ cy: roaming ? rungs.map((_, i) => rungY(i)).concat(rungY(0)) : rungY(lit ?? 0) }}
            transition={roaming ? { duration: 9, repeat: Infinity, ease: "easeInOut" } : { duration: reduce ? 0 : 1.2, ease: EASE }}
          />
        </svg>
        <ol className="flex-1 min-w-0">
          {rungs.map((rung, i) => {
            const Icon = courseIcon(rung.icon);
            const on = lit === i;
            const dim = lit !== undefined && !on;
            return (
              <motion.li
                key={rung.title}
                {...rise(0.6 + i * 0.3)}
                style={{ height: RUNG_HEIGHT }}
                className="flex items-center"
                aria-current={on ? "true" : undefined}
              >
                <div
                  className={`w-full flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 transition-[background-color,border-color,color,opacity] duration-700 ${
                    on ? "bg-sage-dark border-sage-dark text-cream" : "bg-white border-grey-light text-charcoal"
                  } ${dim ? "opacity-55" : ""}`}
                >
                  <Icon size={18} strokeWidth={1.75} className={`shrink-0 ${on ? "text-sage-light" : "text-sage-dark"}`} />
                  <div className="min-w-0">
                    <p className="font-body text-base font-medium leading-tight">{rung.title}</p>
                    {rung.body && (
                      <p className={`font-body text-sm leading-snug ${on ? "text-cream/90" : "text-muted"}`}>{rung.body}</p>
                    )}
                  </div>
                </div>
              </motion.li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

/* Two things that start as one and move apart, so the difference shows. */
function Split({ scene }: { scene: Scene }) {
  const rise = useRise();
  const reduce = useReducedMotion();
  const draw = useDraw();
  const [a, b] = scene.items ?? [];
  const badge = (item: VisualItem | undefined, dark: boolean, from: number) => {
    if (!item) return null;
    const Icon = courseIcon(item.icon);
    return (
      <motion.span
        initial={reduce ? false : { x: from, opacity: 0.4 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 1.6, ease: EASE, delay: 0.3 }}
        className={`relative inline-flex items-center justify-center w-16 h-16 rounded-full ${
          dark ? "bg-sage-dark text-cream" : "bg-white border border-sage-light text-sage-dark"
        }`}
      >
        <Icon size={26} strokeWidth={1.5} />
      </motion.span>
    );
  };
  const card = (item: VisualItem | undefined, dark: boolean, delay: number) =>
    item && (
      <motion.div
        {...rise(delay)}
        className={`rounded-2xl p-4 ${dark ? "bg-sage-dark text-cream" : "bg-white border border-grey-light shadow-sm text-charcoal"}`}
      >
        <p className={`font-body text-xs uppercase tracking-[0.2em] mb-2 ${dark ? "text-sage-light" : "text-sage-dark"}`}>
          {item.title}
        </p>
        <ul className="space-y-1">
          {(item.lines ?? (item.body ? [item.body] : [])).map((line) => (
            <li key={line} className={`font-body text-base leading-snug ${dark ? "text-cream" : "text-muted"}`}>
              {line}
            </li>
          ))}
        </ul>
      </motion.div>
    );
  return (
    <div>
      {scene.eyebrow && <Eyebrow>{scene.eyebrow}</Eyebrow>}
      <Title text={scene.title} />
      <div className="relative flex items-center justify-between max-w-[17rem] mx-auto my-5" aria-hidden="true">
        <svg viewBox="0 0 100 10" preserveAspectRatio="none" className="absolute inset-x-8 top-1/2 h-2 -translate-y-1/2 w-[calc(100%-4rem)]">
          <motion.path d="M0 5 L 100 5" className="stroke-sage" strokeWidth="2" strokeDasharray="1 7" strokeLinecap="round" vectorEffect="non-scaling-stroke" fill="none" {...draw(0.9, 1.2)} />
        </svg>
        {badge(a, false, 100)}
        {badge(b, true, -100)}
      </div>
      <div className="grid grid-cols-1 gap-3">
        {card(a, false, 0.9)}
        {card(b, true, 1.4)}
      </div>
    </div>
  );
}

/* One moment, two sides: the card turns over on a slow beat (or on tap). */
function Flip({ scene }: { scene: Scene }) {
  const sides = scene.items ?? [];
  const [active, choose] = useCycle(sides.length, 5200);
  const reduce = useReducedMotion();
  const shown = active === -1 ? sides : [sides[active]];
  return (
    <div>
      {scene.eyebrow && <Eyebrow>{scene.eyebrow}</Eyebrow>}
      <Title text={scene.title} />
      <button
        type="button"
        onClick={() => choose((Math.max(0, active) + 1) % sides.length)}
        className="relative block w-full text-left mt-5 min-h-[11.5rem]"
        aria-label="Turn the card over"
      >
        <span className="absolute inset-0 translate-x-2 translate-y-2 rounded-2xl bg-sage-light/50" aria-hidden="true" />
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={active}
            initial={reduce ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -18 }}
            transition={{ duration: 0.7, ease: EASE }}
            className="relative block space-y-3"
          >
            {shown.map((side) => {
              const dark = sides.indexOf(side) % 2 === 1;
              return (
                <span
                  key={side.title}
                  className={`block rounded-2xl p-5 min-h-[11.5rem] ${
                    dark ? "bg-sage-dark text-cream" : "bg-white border border-grey-light shadow-sm text-charcoal"
                  }`}
                >
                  <span className={`block font-body text-xs uppercase tracking-[0.2em] mb-3 ${dark ? "text-sage-light" : "text-sage-dark"}`}>
                    {side.title}
                  </span>
                  <span className={dark ? "block font-body text-lg leading-relaxed" : "block font-heading text-[1.75rem] italic font-light leading-snug"}>
                    {side.body}
                  </span>
                </span>
              );
            })}
          </motion.span>
        </AnimatePresence>
      </button>
      {active >= 0 && (
        <div className="flex justify-center gap-2 mt-5" aria-hidden="true">
          {sides.map((_, i) => (
            <span key={i} className={`h-1.5 rounded-full transition-all duration-700 ${i === active ? "w-8 bg-sage-dark" : "w-1.5 bg-sage-light"}`} />
          ))}
        </div>
      )}
    </div>
  );
}

/* A pull quote whose words light up one at a time. */
function Quote({ scene }: { scene: Scene }) {
  const reduce = useReducedMotion();
  const words = scene.title.split(" ");
  return (
    <div>
      <QuoteMarks />
      <p className="font-heading text-[1.75rem] sm:text-3xl italic font-light text-charcoal leading-snug mt-3">
        {words.map((word, i) => (
          <motion.span
            key={i}
            initial={reduce ? false : { opacity: 0.18 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.8 + i * 0.14 }}
          >
            {word}{" "}
          </motion.span>
        ))}
      </p>
      {scene.body && <Body delay={1}>{scene.body}</Body>}
    </div>
  );
}

/* Rings that fill over six seconds and empty over eight, with a count. */
function Breath({ scene }: { scene: Scene }) {
  const reduce = useReducedMotion();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const timer = window.setInterval(() => setTick((t) => (t + 1) % 14), 1000);
    return () => window.clearInterval(timer);
  }, [reduce]);
  const breathingIn = tick < 6;
  const count = breathingIn ? tick + 1 : tick - 5;
  const swell = (from: number) =>
    reduce ? undefined : { scale: [from, 1, from] };
  const timing = { duration: 14, times: [0, 6 / 14, 1], ease: "easeInOut" as const, repeat: Infinity };
  return (
    <div className="text-center">
      {scene.eyebrow && <Eyebrow>{scene.eyebrow}</Eyebrow>}
      <Title text={scene.title} />
      <div className="relative mx-auto my-6 w-52 h-52 flex items-center justify-center">
        <motion.span className="absolute inset-0 rounded-full border border-sage-light" animate={swell(0.7)} transition={timing} aria-hidden="true" />
        <motion.span className="absolute inset-4 rounded-full bg-sage-light/50" animate={swell(0.6)} transition={timing} aria-hidden="true" />
        <motion.span className="absolute inset-12 rounded-full bg-sage/30" animate={swell(0.55)} transition={timing} aria-hidden="true" />
        <span className="relative">
          <span className="block font-heading text-2xl italic text-sage-dark leading-tight">
            {reduce ? "Slowly" : breathingIn ? "Breathe in" : "Breathe out"}
          </span>
          {!reduce && (
            <span className="block font-heading text-4xl font-light text-sage-dark tabular-nums" aria-hidden="true">
              {count}
            </span>
          )}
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
      <div className="relative w-full max-w-sm h-24 sm:h-28 mb-4">
        <PenMotif />
      </div>
      {scene.eyebrow && <Eyebrow>{scene.eyebrow}</Eyebrow>}
      <Title text={scene.title} large />
      {scene.body && <Body>{scene.body}</Body>}
      {canReflect && scene.reflectPrompt && (
        <motion.div {...rise(0.6)} className="mt-6">
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(new CustomEvent("nf:reflect", { detail: { prompt: scene.reflectPrompt } }))
            }
            className="inline-flex items-center gap-2 min-h-[48px] font-body text-sm bg-sage-dark text-cream px-6 py-3 rounded-full hover:bg-charcoal transition-colors duration-200"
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
    case "intro":
      return <Journey scene={scene} brief />;
    case "keyIdea":
      return <KeyIdea scene={scene} />;
    case "orbit":
      return <Orbit scene={scene} />;
    case "journey":
      return <Journey scene={scene} />;
    case "ladder":
      return <Ladder scene={scene} />;
    case "split":
      return <Split scene={scene} />;
    case "flip":
      return <Flip scene={scene} />;
    case "quote":
      return <Quote scene={scene} />;
    case "breath":
      return <Breath scene={scene} />;
    case "yourTurn":
      return <YourTurn scene={scene} canReflect={canReflect} />;
  }
}
