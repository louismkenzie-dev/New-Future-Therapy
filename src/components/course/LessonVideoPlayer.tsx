"use client";

import { useEffect, useRef, useState } from "react";
import MuxPlayer from "@mux/mux-player-react";
import type MuxPlayerElement from "@mux/mux-player";
import { PlayCircle, Headphones, Captions, CaptionsOff, Sparkles } from "lucide-react";
import WordCaptions from "@/components/course/WordCaptions";
import VisualPanel from "@/components/course/visuals/VisualPanel";
import type { VisualScene } from "@/lib/content/courses/visuals";
import type { PlaybackTokens } from "@/lib/mux";
import { useAnalyticsConsent } from "@/lib/consent";
import {
  saveVideoPosition,
  markLessonCompleteFromPlayer,
} from "@/app/actions/progress";

const SAVE_INTERVAL_SECONDS = 15;

interface LessonVideoPlayerProps {
  playbackId: string;
  tokens: PlaybackTokens;
  title: string;
  courseId: string;
  lessonId: string;
  startTime?: number;
  /** Only signed-in members get their position saved. */
  canTrack: boolean;
  audioOnly?: boolean;
  /** Branded thumbnail shown before playback; Mux's own still otherwise. */
  poster?: string;
  /** Animated graphics shown beside the video, with their start times. */
  visuals?: { scenes: VisualScene[]; times: number[] } | null;
  /** Whether "Your turn" graphics may open Reflections. */
  canReflect?: boolean;
}

const VISUALS_KEY = "nf-show-visuals";

export default function LessonVideoPlayer({
  playbackId,
  tokens,
  title,
  courseId,
  lessonId,
  startTime,
  canTrack,
  audioOnly = false,
  poster,
  visuals,
  canReflect = false,
}: LessonVideoPlayerProps) {
  const lastSavedRef = useRef(0);
  const playerRef = useRef<MuxPlayerElement | null>(null);
  const [captionsOn, setCaptionsOn] = useState(true);
  const analyticsAllowed = useAnalyticsConsent();
  const hasVisuals = Boolean(visuals && visuals.scenes.length && !audioOnly);
  const [showVisuals, setShowVisuals] = useState(true);

  // Remember a member's choice to hide the graphics (best effort).
  useEffect(() => {
    try {
      if (window.localStorage.getItem(VISUALS_KEY) === "off") setShowVisuals(false);
    } catch {
      // Storage blocked — visuals stay on.
    }
  }, []);
  const chooseVisuals = (on: boolean) => {
    setShowVisuals(on);
    try {
      window.localStorage.setItem(VISUALS_KEY, on ? "on" : "off");
    } catch {
      // Storage blocked — the choice lasts for this visit only.
    }
  };

  if (!playbackId) {
    return (
      <div
        className={`rounded-2xl border border-grey-light bg-sage-pale flex flex-col items-center justify-center gap-3 text-sage-dark ${
          audioOnly ? "py-10" : "aspect-video"
        }`}
      >
        {audioOnly ? (
          <Headphones size={40} strokeWidth={1.5} />
        ) : (
          <PlayCircle size={48} strokeWidth={1.5} />
        )}
        <p className="font-body text-sm text-center px-6">
          {audioOnly
            ? "This audio practice is being recorded — it will appear here soon."
            : "This video is being prepared for the programme — it will appear here soon."}
        </p>
      </div>
    );
  }

  const player = (
    <div className="relative rounded-2xl overflow-hidden border border-grey-light shadow-sm bg-charcoal">
      <MuxPlayer
        ref={playerRef}
        playbackId={playbackId}
        defaultHiddenCaptions
        tokens={tokens}
        streamType="on-demand"
        audio={audioOnly}
        poster={audioOnly ? undefined : poster}
        startTime={startTime && startTime > 5 ? startTime : undefined}
        accentColor="#6B8C6F"
        envKey={analyticsAllowed ? process.env.NEXT_PUBLIC_MUX_DATA_ENV_KEY : undefined}
        metadata={{
          video_id: `${courseId}/${lessonId}`,
          video_title: title,
          video_series: courseId,
          player_name: "NewFuture Course Player",
        }}
        onTimeUpdate={(event) => {
          if (!canTrack) return;
          const player = event.currentTarget as HTMLVideoElement | null;
          const time = player?.currentTime ?? 0;
          if (Math.abs(time - lastSavedRef.current) >= SAVE_INTERVAL_SECONDS) {
            lastSavedRef.current = time;
            void saveVideoPosition(courseId, lessonId, time);
          }
        }}
        onEnded={() => {
          if (!canTrack) return;
          void markLessonCompleteFromPlayer(courseId, lessonId);
        }}
        style={{
          aspectRatio: audioOnly ? undefined : "16 / 9",
          width: "100%",
          /* Our word-by-word captions replace the player's own. */
          ["--captions-button" as string]: "none",
        }}
      />
      {!audioOnly && (
        <>
          <WordCaptions playerRef={playerRef} enabled={captionsOn} />
          <button
            type="button"
            onClick={() => setCaptionsOn((v) => !v)}
            aria-pressed={captionsOn}
            aria-label={captionsOn ? "Hide subtitles" : "Show subtitles"}
            className="absolute top-3 right-3 inline-flex items-center justify-center w-11 h-11 rounded-full bg-charcoal/60 text-cream/90 hover:bg-charcoal/80 transition-colors duration-200"
          >
            {captionsOn ? <Captions size={18} /> : <CaptionsOff size={18} />}
          </button>
        </>
      )}
    </div>
  );

  if (!hasVisuals || !visuals) return player;

  /* Video left, graphics right — wider than the lesson column on large
     screens (centred on it). On phones and tablets they stack, and the
     video stays pinned to the top of the screen so it is still in view
     while the graphic beneath it is read.

     The player keeps the same place in the tree whether the graphics are
     shown or hidden, so switching them never reloads the video or loses
     its position. */
  return (
    <div
      className={
        showVisuals ? "lg:w-[min(76rem,calc(100vw-7rem))] lg:ml-[50%] lg:-translate-x-1/2" : undefined
      }
    >
      <div
        className={
          showVisuals
            ? "grid gap-4 lg:gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-start"
            : undefined
        }
      >
        <div
          className={
            showVisuals
              ? "sticky top-0 z-20 -mx-5 px-5 py-2 bg-cream md:mx-0 md:px-0 lg:top-4 lg:py-0 lg:bg-transparent"
              : undefined
          }
        >
          {player}
        </div>
        {showVisuals ? (
          <VisualPanel
            scenes={visuals.scenes}
            times={visuals.times}
            playerRef={playerRef as unknown as React.RefObject<HTMLVideoElement | null>}
            canReflect={canReflect}
            onHide={() => chooseVisuals(false)}
          />
        ) : (
          <button
            type="button"
            onClick={() => chooseVisuals(true)}
            className="mt-3 inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full border border-sage-light bg-white font-body text-sm text-sage-dark hover:border-sage transition-colors duration-200"
          >
            <Sparkles size={15} />
            Show Visuals
          </button>
        )}
      </div>
    </div>
  );
}
