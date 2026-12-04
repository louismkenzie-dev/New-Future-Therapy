"use client";

import MuxPlayer from "@mux/mux-player-react";
import { useAnalyticsConsent } from "@/lib/consent";
import type { PlaybackTokens } from "@/lib/mux";

/* The video at the top of the programme page. Course videos use Mux's
   signed policy, so the page passes short-lived tokens signed on the
   server. Mux Data analytics only attaches with cookie consent. */
export default function TrailerPlayer({
  playbackId,
  tokens,
  title,
}: {
  playbackId: string;
  tokens?: PlaybackTokens;
  title: string;
}) {
  const analyticsAllowed = useAnalyticsConsent();

  return (
    <div className="rounded-2xl overflow-hidden border border-grey-light shadow-sm bg-charcoal">
      <MuxPlayer
        playbackId={playbackId}
        streamType="on-demand"
        tokens={tokens}
        accentColor="#6B8C6F"
        envKey={analyticsAllowed ? process.env.NEXT_PUBLIC_MUX_DATA_ENV_KEY : undefined}
        metadata={{
          video_id: `trailer/${playbackId}`,
          video_title: title,
          player_name: "NewFuture Course Player",
        }}
        style={{ aspectRatio: "16 / 9", width: "100%" }}
      />
    </div>
  );
}
