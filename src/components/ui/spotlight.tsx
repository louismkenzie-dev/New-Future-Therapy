"use client";

import * as React from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/* A soft sage glow that follows the pointer inside a card, like light
   through leaves. Decoration only: pointer-events none, hidden on touch
   screens and with reduced motion. Put it inside a card with
   `relative isolate overflow-hidden`; it sits behind the card's content. */
export function Spotlight({ className, size = 320 }: { className?: string; size?: number }) {
  const x = useMotionValue(-1000);
  const y = useMotionValue(-1000);
  const reduce = useReducedMotion();
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const card = ref.current?.parentElement;
    if (!card || reduce) return;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = card.getBoundingClientRect();
      x.set(e.clientX - r.left);
      y.set(e.clientY - r.top);
    };
    const leave = () => {
      x.set(-1000);
      y.set(-1000);
    };
    card.addEventListener("pointermove", move);
    card.addEventListener("pointerleave", leave);
    return () => {
      card.removeEventListener("pointermove", move);
      card.removeEventListener("pointerleave", leave);
    };
  }, [x, y, reduce]);

  const background = useMotionTemplate`radial-gradient(${size}px circle at ${x}px ${y}px, rgba(196, 217, 198, 0.45), transparent 70%)`;

  return (
    <motion.div
      ref={ref}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 -z-10 rounded-[inherit] opacity-0 transition-opacity duration-500 group-hover:opacity-100 pointer-coarse:hidden",
        className
      )}
      style={{ background }}
    />
  );
}
