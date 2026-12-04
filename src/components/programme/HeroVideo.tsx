"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { Play } from "lucide-react";
import { useAnalyticsConsent } from "@/lib/consent";
import type { PlaybackTokens } from "@/lib/mux";

/* Laura and Esther's welcome, as the centrepiece of the programme page's
   opening. It shows a frame from the video with one large play button, and
   the player itself only loads when someone asks for it, which keeps the
   page light on a phone. Course videos use Mux's signed policy, so the page
   passes short-lived tokens signed on the server. */

const MuxPlayer = dynamic(() => import("@mux/mux-player-react"), { ssr: false });

export default function HeroVideo({
  playbackId,
  tokens,
  title,
  poster,
  posterAlt,
  remotePoster,
}: {
  playbackId?: string;
  tokens?: PlaybackTokens;
  title: string;
  poster: string;
  posterAlt: string;
  /** True for a still served by the video host (not resized by the site). */
  remotePoster: boolean;
}) {
  const analyticsAllowed = useAnalyticsConsent();
  const [playing, setPlaying] = useState(false);

  const still = (
    <>
      <Image
        src={poster}
        alt={posterAlt}
        fill
        priority
        unoptimized={remotePoster}
        sizes="(min-width: 1024px) 960px, 100vw"
        className="object-cover object-[50%_25%]"
      />
      <span className="absolute inset-0 bg-gradient-to-t from-charcoal/75 via-charcoal/10 to-transparent" aria-hidden />
    </>
  );

  return (
    <div
      id="welcome"
      className="relative aspect-video rounded-2xl overflow-hidden bg-charcoal border border-grey-light shadow-lg scroll-mt-28"
    >
      {playing && playbackId ? (
        <MuxPlayer
          playbackId={playbackId}
          streamType="on-demand"
          tokens={tokens}
          autoPlay
          playsInline
          accentColor="#6B8C6F"
          envKey={analyticsAllowed ? process.env.NEXT_PUBLIC_MUX_DATA_ENV_KEY : undefined}
          metadata={{
            video_id: `trailer/${playbackId}`,
            video_title: title,
            player_name: "NewFuture Course Player",
          }}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
        />
      ) : playbackId ? (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-label={`Play: ${title}`}
          className="group absolute inset-0 w-full h-full text-left"
        >
          {still}
          <span className="absolute inset-0 flex items-center justify-center" aria-hidden>
            <span className="relative inline-flex items-center justify-center w-16 h-16 md:w-24 md:h-24">
              <span className="nf-breathe absolute inset-0 rounded-full bg-cream/50" />
              <span className="relative inline-flex items-center justify-center w-full h-full rounded-full bg-cream text-sage-dark shadow-sm transition-colors duration-300 group-hover:bg-white">
                <Play className="w-6 h-6 md:w-9 md:h-9 translate-x-0.5" fill="currentColor" strokeWidth={0} />
              </span>
            </span>
          </span>
          <span className="absolute left-4 right-4 bottom-3.5 md:left-8 md:right-8 md:bottom-7 flex items-end justify-between gap-4">
            <span>
              <span className="block font-body text-xs text-sage-light uppercase tracking-[0.25em] mb-1">A Welcome</span>
              <span className="block font-heading text-2xl md:text-4xl font-light text-cream leading-tight">
                Meet Laura and Esther
              </span>
            </span>
            <span className="hidden sm:inline-flex shrink-0 items-center min-h-[36px] font-body text-sm text-cream border border-cream/50 px-4 rounded-full">
              Watch the Welcome
            </span>
          </span>
        </button>
      ) : (
        <>
          {still}
          <span className="absolute left-4 bottom-3.5 md:left-8 md:bottom-7">
            <span className="block font-body text-xs text-sage-light uppercase tracking-[0.25em] mb-1">A Welcome</span>
            <span className="block font-heading text-2xl md:text-4xl font-light text-cream leading-tight">
              Meet Laura and Esther
            </span>
          </span>
        </>
      )}
    </div>
  );
}
