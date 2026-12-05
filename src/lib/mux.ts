import "server-only";
import Mux from "@mux/mux-node";

/* Signed Mux playback tokens — generated server-side only, short-lived.
   Course videos use the signed playback policy, so a leaked URL is useless
   without a fresh token. */

let singleton: Mux | null = null;

function mux(): Mux {
  if (!singleton) {
    singleton = new Mux({
      tokenId: process.env.MUX_TOKEN_ID,
      tokenSecret: process.env.MUX_TOKEN_SECRET,
      jwtSigningKey:
        process.env.MUX_SIGNING_KEY_ID ?? process.env.MUX_SIGNING_KEY,
      jwtPrivateKey:
        process.env.MUX_SIGNING_KEY_PRIVATE_KEY ?? process.env.MUX_PRIVATE_KEY,
      timeout: 20_000,
    });
  }
  return singleton;
}

export interface PlaybackTokens {
  playback?: string;
  thumbnail?: string;
  storyboard?: string;
}

function signingConfigured(): boolean {
  return Boolean(
    (process.env.MUX_SIGNING_KEY_ID ?? process.env.MUX_SIGNING_KEY) &&
      (process.env.MUX_SIGNING_KEY_PRIVATE_KEY ?? process.env.MUX_PRIVATE_KEY)
  );
}

export async function getPlaybackTokens(
  playbackId: string
): Promise<PlaybackTokens> {
  if (!playbackId || !signingConfigured()) return {};
  try {
    const tokens = await mux().jwt.signPlaybackId(playbackId, {
      type: ["video", "thumbnail", "storyboard"],
      expiration: "6h",
    });
    return {
      playback: tokens["playback-token"],
      thumbnail: tokens["thumbnail-token"],
      storyboard: tokens["storyboard-token"],
    };
  } catch (error) {
    console.error("Mux token signing failed:", error);
    return {};
  }
}

/** A single frame from a signed video, as an image address that works for
   six hours, or null when signing is not set up (local and preview
   builds). The moment and width are part of the signature, so the address
   cannot be changed to pull other frames. */
export async function getVideoStill(
  playbackId: string,
  atSeconds: number,
  width = 960
): Promise<string | null> {
  if (!playbackId || !signingConfigured()) return null;
  try {
    const token = await mux().jwt.signPlaybackId(playbackId, {
      type: "thumbnail",
      expiration: "6h",
      params: { time: String(atSeconds), width: String(width) },
    });
    return `https://image.mux.com/${playbackId}/thumbnail.jpg?token=${token}`;
  } catch (error) {
    console.error("Mux still signing failed:", error);
    return null;
  }
}

/* The video's auto-generated English transcript, as timed cues — used to
   line visual-lesson graphics up with what is being said. Cached in memory
   per server instance; any failure simply returns null, and the graphics
   fall back to their estimated times. */
export interface TranscriptCue {
  start: number;
  text: string;
}

const transcriptCache = new Map<string, { at: number; cues: TranscriptCue[] | null }>();
const TRANSCRIPT_TTL_MS = 6 * 60 * 60 * 1000;

function vttSeconds(stamp: string): number {
  const parts = stamp.trim().split(":").map(Number);
  return parts.reduce((total, part) => total * 60 + part, 0);
}

export function parseVtt(vtt: string): TranscriptCue[] {
  const cues: TranscriptCue[] = [];
  for (const block of vtt.replace(/\r/g, "").split(/\n\n+/)) {
    const lines = block.split("\n");
    const timing = lines.findIndex((line) => line.includes("-->"));
    if (timing < 0) continue;
    const start = vttSeconds(lines[timing].split("-->")[0]);
    const text = lines
      .slice(timing + 1)
      .join(" ")
      .replace(/<[^>]+>/g, "")
      .trim();
    if (text && Number.isFinite(start)) cues.push({ start, text });
  }
  return cues;
}

export async function getTranscriptCues(
  playbackId: string
): Promise<TranscriptCue[] | null> {
  if (!playbackId || !process.env.MUX_TOKEN_ID) return null;
  const cached = transcriptCache.get(playbackId);
  if (cached && Date.now() - cached.at < TRANSCRIPT_TTL_MS) return cached.cues;

  let cues: TranscriptCue[] | null = null;
  try {
    const playback = await mux().video.playbackIds.retrieve(playbackId);
    if (playback.object?.type === "asset" && playback.object.id) {
      const asset = await mux().video.assets.retrieve(playback.object.id);
      const tracks = (asset.tracks ?? []).filter(
        (t) => t.type === "text" && t.status === "ready"
      );
      const track =
        tracks.find((t) => t.language_code?.startsWith("en")) ?? tracks[0];
      if (track?.id) {
        let url = `https://stream.mux.com/${playbackId}/text/${track.id}.vtt`;
        if (signingConfigured()) {
          const token = await mux().jwt.signPlaybackId(playbackId, {
            type: "video",
            expiration: "1h",
          });
          url += `?token=${encodeURIComponent(String(token))}`;
        }
        const response = await fetch(url, { cache: "no-store" });
        if (response.ok) cues = parseVtt(await response.text());
      }
    }
  } catch (error) {
    console.error("Mux transcript unavailable:", error);
  }
  // A failure is retried after a few minutes rather than hours.
  transcriptCache.set(playbackId, {
    at: cues ? Date.now() : Date.now() - TRANSCRIPT_TTL_MS + 5 * 60 * 1000,
    cues,
  });
  return cues;
}

export interface OfflineFile {
  status: "ready" | "preparing" | "unavailable";
  /** Signed MP4 (or M4A for audio) address, good for six hours. */
  url: string | null;
  bytes: number | null;
}

/** A downloadable copy of a signed video (720p MP4) or audio practice
   (M4A), for watching offline in the app. Mux makes the copy the first
   time anyone asks for it, so the first request returns "preparing" and
   the app tries again shortly. A 720p copy is skipped by Mux when the
   video is smaller than 720p; the "highest" copy is asked for instead. */
export async function getOfflineFile(playbackId: string, audioOnly: boolean): Promise<OfflineFile> {
  const none: OfflineFile = { status: "unavailable", url: null, bytes: null };
  if (!playbackId || !signingConfigured() || !process.env.MUX_TOKEN_ID) return none;
  try {
    const client = mux();
    const playback = await client.video.playbackIds.retrieve(playbackId);
    if (playback.object.type !== "asset") return none;
    const assetId = playback.object.id;
    const asset = await client.video.assets.retrieve(assetId);
    const files = asset.static_renditions?.files ?? [];

    const wanted = audioOnly ? ["audio-only"] : ["720p", "highest"];
    for (const resolution of wanted) {
      const file = files.find((f) => f.resolution === resolution);
      if (file?.status === "ready" && file.name) {
        const token = await client.jwt.signPlaybackId(playbackId, { type: "video", expiration: "6h" });
        return {
          status: "ready",
          url: `https://stream.mux.com/${playbackId}/${file.name}?token=${token}`,
          bytes: file.filesize ? Number(file.filesize) : null,
        };
      }
      if (file?.status === "preparing") return { status: "preparing", url: null, bytes: null };
      if (!file) {
        await client.video.assets.createStaticRendition(assetId, {
          resolution: resolution as "720p" | "highest" | "audio-only",
          passthrough: "app-offline",
        });
        return { status: "preparing", url: null, bytes: null };
      }
      // skipped or errored: try the next resolution.
    }
    return none;
  } catch (error) {
    console.error("Mux offline copy failed:", error);
    return none;
  }
}
