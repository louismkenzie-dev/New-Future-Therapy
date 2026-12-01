"use client";

import { motion, useReducedMotion } from "motion/react";
import type { LucideIcon } from "lucide-react";

/* Drawn, moving illustrations for the visual-lesson scenes. Everything is
   abstract — leaves, ellipses, lines and lucide icons in the single green
   family — and follows the "slow exhale" motion language: lines draw
   themselves, shapes drift and breathe; nothing bounces, spins or zooms.
   With reduced motion every illustration renders complete and still. */

export const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/* A stroke that draws itself. */
export function useDraw() {
  const reduce = useReducedMotion();
  return (delay = 0, duration = 1.6) =>
    reduce
      ? {}
      : {
          initial: { pathLength: 0, opacity: 0 },
          animate: { pathLength: 1, opacity: 1 },
          transition: {
            pathLength: { duration, ease: EASE, delay },
            opacity: { duration: 0.2, delay },
          },
        };
}

const LEAF = "M160 14 C 222 52 222 128 160 170 C 98 128 98 52 160 14 Z";

/* A leaf that draws its outline, then grows its veins. */
export function LeafMotif() {
  const draw = useDraw();
  const reduce = useReducedMotion();
  const veins = [
    "M160 64 L 188 44", "M160 64 L 132 44",
    "M160 96 L 196 72", "M160 96 L 124 72",
    "M160 128 L 190 106", "M160 128 L 130 106",
  ];
  return (
    <svg viewBox="0 0 320 184" className="w-full h-full" aria-hidden="true">
      <motion.ellipse
        cx="110" cy="100" rx="74" ry="52" className="fill-sage-light/40"
        animate={reduce ? undefined : { cx: [110, 122, 110] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.ellipse
        cx="220" cy="84" rx="60" ry="44" className="fill-sage/15"
        animate={reduce ? undefined : { cx: [220, 208, 220] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.path d={LEAF} className="fill-sage-dark/10 stroke-sage-dark" strokeWidth="2" strokeLinejoin="round" {...draw(0.1, 2)} />
      <motion.path d="M160 26 L 160 170" className="stroke-sage-dark" strokeWidth="2" strokeLinecap="round" fill="none" {...draw(0.9, 1.2)} />
      {veins.map((d, i) => (
        <motion.path key={d} d={d} className="stroke-sage" strokeWidth="1.75" strokeLinecap="round" fill="none" {...draw(1.4 + i * 0.12, 0.7)} />
      ))}
    </svg>
  );
}

/* Rings that spread slowly outward from an icon, like a pebble in water. */
export function RippleMotif({ icon: Icon }: { icon?: LucideIcon }) {
  const reduce = useReducedMotion();
  return (
    <div className="relative w-full h-full flex items-center justify-center" aria-hidden="true">
      <svg viewBox="0 0 320 184" className="absolute inset-0 w-full h-full">
        {[0, 1, 2].map((i) => (
          <motion.circle
            key={i} cx="160" cy="92" fill="none" className="stroke-sage" strokeWidth="1.5"
            initial={reduce ? { r: 44 + i * 22, opacity: 0.4 - i * 0.1 } : { r: 30, opacity: 0 }}
            animate={reduce ? undefined : { r: [30, 104], opacity: [0.55, 0] }}
            transition={{ duration: 6, repeat: Infinity, delay: i * 2, ease: "easeOut" }}
          />
        ))}
      </svg>
      <span className="relative inline-flex items-center justify-center w-20 h-20 rounded-full bg-sage-dark text-cream">
        {Icon ? (
          <Icon size={36} strokeWidth={1.5} className="nf-draw" />
        ) : (
          <span className="w-3 h-3 rounded-full bg-sage-light" />
        )}
      </span>
    </div>
  );
}

/* Two presences settling into the same rhythm, with warmth passing between. */
export function PairMotif() {
  const reduce = useReducedMotion();
  const draw = useDraw();
  const pulse = (delay: number) =>
    reduce ? {} : { animate: { r: [34, 40, 34] }, transition: { duration: 7, repeat: Infinity, ease: "easeInOut" as const, delay } };
  return (
    <svg viewBox="0 0 320 184" className="w-full h-full" aria-hidden="true">
      <motion.path
        d="M104 92 C 130 60 150 124 160 92 C 170 60 190 124 216 92"
        fill="none" className="stroke-sage" strokeWidth="2" strokeLinecap="round" {...draw(0.5, 1.8)}
      />
      <motion.circle cx="80" cy="92" r="34" className="fill-sage-light" {...pulse(0)} />
      <motion.circle cx="240" cy="92" r="34" className="fill-sage-dark" {...pulse(0.6)} />
      <circle cx="80" cy="92" r="52" fill="none" className="stroke-sage-light" strokeWidth="1" />
      <circle cx="240" cy="92" r="52" fill="none" className="stroke-sage-light" strokeWidth="1" />
      {!reduce &&
        [0, 1].map((i) => (
          <motion.circle
            key={i} r="4" cy="92" className="fill-sage-dark"
            initial={{ cx: i ? 216 : 104, opacity: 0 }}
            animate={{ cx: i ? [216, 104] : [104, 216], opacity: [0, 1, 1, 0] }}
            transition={{ duration: 4, repeat: Infinity, delay: 2 + i * 2, ease: "easeInOut" }}
          />
        ))}
    </svg>
  );
}

function wavePath(amplitude: number, frequency: number): string {
  const points: string[] = [];
  for (let i = 0; i <= 48; i++) {
    const x = 16 + i * 6;
    const y = 92 + Math.sin((i / 48) * Math.PI * 2 * frequency) * amplitude;
    points.push(`${i === 0 ? "M" : "L"}${x} ${y.toFixed(1)}`);
  }
  return points.join(" ");
}

/* A line that moves between agitation and calm — and back, as we all do. */
export function WaveMotif() {
  const reduce = useReducedMotion();
  const calm = wavePath(16, 1.5);
  const active = wavePath(54, 5);
  return (
    <svg viewBox="0 0 320 184" className="w-full h-full" aria-hidden="true">
      <line x1="16" x2="304" y1="92" y2="92" className="stroke-sage-light" strokeWidth="1" strokeDasharray="3 6" />
      <motion.path
        fill="none" className="stroke-sage-dark" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
        initial={{ d: reduce ? calm : active }}
        animate={reduce ? undefined : { d: [active, calm, calm, active] }}
        transition={{ duration: 10, times: [0, 0.4, 0.7, 1], repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.circle
        cx="160" r="7" className="fill-sage"
        initial={{ cy: 92 }}
        animate={reduce ? undefined : { cy: [60, 92, 92, 60] }}
        transition={{ duration: 10, times: [0, 0.4, 0.7, 1], repeat: Infinity, ease: "easeInOut" }}
      />
    </svg>
  );
}

/* Opening quotation marks that draw themselves. */
export function QuoteMarks() {
  const draw = useDraw();
  return (
    <svg viewBox="0 0 96 64" className="w-20 h-14" aria-hidden="true">
      <motion.path d="M38 8 C 18 14 8 28 10 48 C 11 58 30 58 31 46 C 32 36 22 34 18 36 C 18 26 26 18 38 14" fill="none" className="stroke-sage" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...draw(0, 1.4)} />
      <motion.path d="M84 8 C 64 14 54 28 56 48 C 57 58 76 58 77 46 C 78 36 68 34 64 36 C 64 26 72 18 84 14" fill="none" className="stroke-sage" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...draw(0.5, 1.4)} />
    </svg>
  );
}

/* A pen line writing across ruled paper. */
export function PenMotif() {
  const draw = useDraw();
  return (
    <svg viewBox="0 0 320 120" className="w-full h-full" aria-hidden="true">
      {[36, 68, 100].map((y) => (
        <line key={y} x1="24" x2="296" y1={y} y2={y} className="stroke-sage-light" strokeWidth="1" />
      ))}
      <motion.path d="M28 30 C 44 12 52 44 68 28 S 92 14 108 30 S 132 42 150 26 S 178 16 196 30 S 224 40 240 28" fill="none" className="stroke-sage-dark" strokeWidth="2.5" strokeLinecap="round" {...draw(0.3, 2.4)} />
      <motion.path d="M28 62 C 46 46 56 76 74 60 S 100 48 118 62 S 146 72 166 58" fill="none" className="stroke-sage-dark" strokeWidth="2.5" strokeLinecap="round" {...draw(2.4, 1.8)} />
      <motion.path d="M28 94 C 40 82 50 104 64 92" fill="none" className="stroke-sage" strokeWidth="2.5" strokeLinecap="round" {...draw(4, 0.8)} />
    </svg>
  );
}

/* Small leaves drifting up behind the scene. */
export function FloatingLeaves() {
  const reduce = useReducedMotion();
  if (reduce) return null;
  const leaves = [
    { left: "8%", size: 22, duration: 26, delay: 0 },
    { left: "78%", size: 30, duration: 32, delay: 6 },
    { left: "46%", size: 18, duration: 22, delay: 12 },
  ];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {leaves.map((leaf) => (
        <motion.svg
          key={leaf.left} viewBox="0 0 24 32" width={leaf.size} height={leaf.size * 1.33}
          className="absolute bottom-0 text-sage-light/60"
          style={{ left: leaf.left }}
          initial={{ y: 40, opacity: 0, rotate: -8 }}
          animate={{ y: -640, opacity: [0, 1, 1, 0], rotate: 8 }}
          transition={{ duration: leaf.duration, delay: leaf.delay, repeat: Infinity, ease: "linear" }}
        >
          <path d="M12 2 C 21 9 21 22 12 30 C 3 22 3 9 12 2 Z" fill="currentColor" />
          <path d="M12 6 L 12 30" stroke="var(--color-sage-pale)" strokeWidth="1" />
        </motion.svg>
      ))}
    </div>
  );
}
