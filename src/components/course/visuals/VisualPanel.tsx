"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EyeOff } from "lucide-react";
import VisualScene from "./VisualScene";
import { FloatingLeaves } from "./motifs";
import type { VisualScene as Scene } from "@/lib/content/courses/visuals";

/* The right-hand side of a visual lesson: follows the player's playhead and
   shows whichever scene is due, with chapter chips underneath that jump the
   video to each moment. Pausing the video holds the current scene; skipping
   back brings the right one back. The active scene is announced on a window
   event so Reflections can know what the member was just watching. */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export interface VisualSceneEvent {
  sceneId: string;
  label: string;
}

function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export default function VisualPanel({
  scenes,
  times,
  playerRef,
  canReflect,
  onHide,
}: {
  scenes: Scene[];
  times: number[];
  playerRef: React.RefObject<HTMLVideoElement | null>;
  canReflect: boolean;
  onHide: () => void;
}) {
  const [time, setTime] = useState(0);
  const reduce = useReducedMotion();
  const chipsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let player: HTMLVideoElement | null = null;
    let poll = 0;
    const onTime = () => setTime(player?.currentTime ?? 0);
    // The player element mounts a beat after this panel; wait for it.
    const bind = () => {
      player = playerRef.current;
      if (!player) {
        poll = window.setTimeout(bind, 200);
        return;
      }
      onTime();
      player.addEventListener("timeupdate", onTime);
      player.addEventListener("seeked", onTime);
    };
    bind();
    return () => {
      window.clearTimeout(poll);
      player?.removeEventListener("timeupdate", onTime);
      player?.removeEventListener("seeked", onTime);
    };
  }, [playerRef]);

  let active = 0;
  for (let i = 0; i < times.length; i++) if (times[i] <= time + 0.25) active = i;
  const scene = scenes[active];

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent<VisualSceneEvent>("nf:visual-scene", {
        detail: { sceneId: scene.id, label: scene.label },
      })
    );
    // Keep the active chip in view without moving the page.
    const row = chipsRef.current;
    const chip = row?.querySelector<HTMLElement>(`[data-scene="${scene.id}"]`);
    if (row && chip) {
      row.scrollTo({
        left: chip.offsetLeft - row.clientWidth / 2 + chip.clientWidth / 2,
        behavior: reduce ? "auto" : "smooth",
      });
    }
  }, [scene.id, scene.label, reduce]);

  const seek = (i: number) => {
    const player = playerRef.current;
    if (!player) return;
    player.currentTime = times[i] + 0.05;
    setTime(times[i] + 0.05);
    void player.play?.()?.catch?.(() => {});
  };

  // Consecutive ladder scenes share one ladder, so its marker can glide.
  const sceneKey = scene.template === "ladder" ? "ladder" : scene.id;

  return (
    <div className="flex flex-col h-full min-w-0">
      <div className="relative flex-1 rounded-2xl bg-sage-pale border border-sage-light/50 overflow-hidden min-h-[20rem] lg:min-h-[36rem]">
        <FloatingLeaves />
        {/* Soft decoration, as behind the site's heroes. */}
        <span
          className="pointer-events-none absolute -right-16 -top-20 w-64 h-64 rounded-full bg-sage-light/30 blur-2xl"
          aria-hidden="true"
        />
        <div className="relative flex items-center justify-between px-4 sm:px-6 pt-2 sm:pt-4">
          <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em]">
            {clock(times[active])} · {active + 1} of {scenes.length}
          </p>
          <button
            type="button"
            onClick={onHide}
            className="inline-flex items-center gap-1.5 min-h-[44px] -mr-2 px-2 font-body text-sm text-sage-dark hover:text-charcoal transition-colors duration-200"
          >
            <EyeOff size={15} />
            Hide Visuals
          </button>
        </div>
        <div className="relative px-4 sm:px-6 pb-6 sm:pb-7 pt-1 sm:pt-2">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={sceneKey}
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduce ? undefined : { opacity: 0, y: -12 }}
              transition={{ duration: 0.5, ease: EASE }}
            >
              <VisualScene scene={scene} canReflect={canReflect} />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Chapter chips: tap to jump the video to that moment. */}
      <div
        ref={chipsRef}
        className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]"
        role="list"
        aria-label="Moments in this video"
      >
        {scenes.map((s, i) => (
          <div role="listitem" key={s.id} className="shrink-0">
            <button
              type="button"
              data-scene={s.id}
              onClick={() => seek(i)}
              aria-current={i === active ? "step" : undefined}
              aria-label={`${s.label}, at ${clock(times[i])}`}
              className={`min-h-[44px] px-4 rounded-full font-body text-sm whitespace-nowrap border transition-colors duration-300 ${
                i === active
                  ? "bg-sage-dark text-cream border-sage-dark"
                  : i < active
                    ? "bg-white text-sage-dark border-sage-light"
                    : "bg-white text-muted border-grey-light hover:border-sage-light hover:text-charcoal"
              }`}
            >
              {s.label}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
