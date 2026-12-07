import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { useEvent } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import { Captions, CaptionsOff, Clock, Eye, Gauge, Headphones, Maximize, Play, RotateCcw } from "lucide-react-native";
import { colors, fonts, heroShadow, radius, touch } from "@/theme";
import { Body, Small } from "@/components/ui";
import VisualPanel, { clock } from "@/components/visuals/VisualPanel";
import { saveProgress, type AppVisuals } from "@/lib/api";
import { tap } from "@/lib/haptics";
import { readPref, writePref } from "@/lib/prefs";

/* A lesson's video (or audio practice). Shows the branded thumbnail with a
   large play button first (and where the member left off); once playing it
   uses the phone's own player controls, so AirPlay, picture in picture and
   full screen behave as expected. Full screen turns to landscape.

   Under the video: large, plain buttons for the things people most often
   reach for (back ten seconds, speed, captions, full screen), and the
   animated graphics that follow along with what is being said, with
   chapter chips to jump to each moment. Speed, captions and whether the
   graphics show are remembered on this phone. */

const PREFS_KEY = "video-prefs";
const SPEEDS = [1, 1.25, 1.5, 0.75] as const;
type VideoPrefs = { rate: number; captions: boolean; hideVisuals: boolean };
const DEFAULT_PREFS: VideoPrefs = { rate: 1, captions: false, hideVisuals: false };

export default function VideoBlock({
  streamUrl,
  posterUrl,
  title,
  durationSeconds,
  audioOnly,
  startAt,
  track,
  visuals,
  onReflect,
  onPlay,
}: {
  streamUrl: string | null;
  posterUrl: string | null;
  title: string;
  durationSeconds: number;
  audioOnly?: boolean;
  startAt?: number | null;
  /** Where to save the place reached. Omit for audio practices. */
  track?: { courseId: string; lessonId: string };
  /** The animated graphics for this video, when the lesson has them. */
  visuals?: AppVisuals | null;
  /** Opens Reflections about this lesson (the graphics' "Your turn"). */
  onReflect?: (prompt?: string) => void;
  /** Playback started: the player's top edge, from the top of the window,
     so the screen can bring the video and its graphics into view. */
  onPlay?: (windowY: number) => void;
}) {
  if (!streamUrl) {
    return (
      <View style={[styles.frame, styles.waiting]}>
        <Clock size={28} color={colors.sageDark} strokeWidth={2} />
        <Body style={{ textAlign: "center", color: colors.charcoal }}>
          This {audioOnly ? "audio practice" : "video"} is on its way.
        </Body>
        <Small style={{ textAlign: "center" }}>
          You can carry on with the rest of the lesson in the meantime.
        </Small>
      </View>
    );
  }
  return (
    <Player
      streamUrl={streamUrl}
      posterUrl={posterUrl}
      title={title}
      durationSeconds={durationSeconds}
      audioOnly={audioOnly}
      startAt={startAt}
      track={track}
      visuals={audioOnly ? null : visuals}
      onReflect={onReflect}
      onPlay={onPlay}
    />
  );
}

function Player({
  streamUrl,
  posterUrl,
  title,
  durationSeconds,
  audioOnly,
  startAt,
  track,
  visuals,
  onReflect,
  onPlay,
}: {
  streamUrl: string;
  posterUrl: string | null;
  title: string;
  durationSeconds: number;
  audioOnly?: boolean;
  startAt?: number | null;
  track?: { courseId: string; lessonId: string };
  visuals?: AppVisuals | null;
  onReflect?: (prompt?: string) => void;
  onPlay?: (windowY: number) => void;
}) {
  const [started, setStarted] = useState(false);
  const root = useRef<React.ComponentRef<typeof View>>(null);
  const [prefs, setPrefs] = useState<VideoPrefs>(DEFAULT_PREFS);
  const lastSaved = useRef(0);
  const position = useRef(0);
  const view = useRef<VideoView>(null);

  // Pick up where the member left off, unless they had nearly finished.
  const resumeAt =
    startAt && startAt > 5 && (!durationSeconds || startAt < durationSeconds - 15) ? Math.floor(startAt) : null;

  const player = useVideoPlayer({ uri: streamUrl, metadata: { title, artist: "New Future Therapy" } }, (p) => {
    p.staysActiveInBackground = Boolean(audioOnly);
    p.timeUpdateEventInterval = 0.5;
    if (resumeAt) p.currentTime = resumeAt;
  });

  const { currentTime } = useEvent(player, "timeUpdate", {
    currentTime: resumeAt ?? 0,
    currentLiveTimestamp: null,
    currentOffsetFromLive: null,
    bufferedPosition: 0,
  });
  const { availableSubtitleTracks } = useEvent(player, "availableSubtitleTracksChange", {
    availableSubtitleTracks: [],
    oldAvailableSubtitleTracks: [],
  });
  const captionTrack =
    availableSubtitleTracks.find((t) => t.language?.startsWith("en")) ?? availableSubtitleTracks[0] ?? null;

  // The member's speed, captions and graphics choices on this phone.
  useEffect(() => {
    let live = true;
    readPref<VideoPrefs>(PREFS_KEY, DEFAULT_PREFS).then((saved) => live && setPrefs(saved));
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    try {
      player.playbackRate = prefs.rate;
    } catch {
      // The player has already been released.
    }
  }, [player, prefs.rate]);
  useEffect(() => {
    if (!captionTrack) return;
    try {
      player.subtitleTrack = prefs.captions ? captionTrack : null;
    } catch {
      // The player has already been released.
    }
  }, [player, prefs.captions, captionTrack]);

  function change(next: Partial<VideoPrefs>) {
    tap();
    setPrefs((current) => {
      const merged = { ...current, ...next };
      writePref(PREFS_KEY, merged).catch(() => {});
      return merged;
    });
  }

  function start(at?: number) {
    if (at !== undefined) player.currentTime = at;
    // The first play carries on from where the member left off.
    else if (!started && resumeAt) player.currentTime = resumeAt;
    if (!started) {
      setStarted(true);
      // Bring the video, its controls and its graphics into view together.
      root.current?.measureInWindow((_x: number, y: number) => onPlay?.(y));
    }
    player.play();
  }

  useEffect(() => {
    if (!track) return;
    const save = () => {
      const seconds = Math.floor(position.current);
      if (Math.abs(seconds - lastSaved.current) < 5) return;
      lastSaved.current = seconds;
      saveProgress({ ...track, videoPositionSeconds: seconds }).catch(() => {});
    };
    const timer = setInterval(() => {
      try {
        position.current = player.currentTime;
      } catch {
        // The player has already been released.
      }
      save();
    }, 10_000);
    return () => {
      clearInterval(timer);
      try {
        position.current = player.currentTime;
      } catch {
        // Keep the last place we read.
      }
      save();
    };
  }, [player, track?.courseId, track?.lessonId]); // eslint-disable-line react-hooks/exhaustive-deps

  const minutes = Math.max(1, Math.round(durationSeconds / 60));
  const rateLabel = `${String(prefs.rate)}\u00d7`;

  return (
    <View ref={root} style={{ gap: 12 }}>
      <View style={[styles.frame, audioOnly && styles.audioFrame]}>
        <VideoView
          ref={view}
          player={player}
          style={StyleSheet.absoluteFill}
          nativeControls={started}
          contentFit="contain"
          allowsPictureInPicture
          startsPictureInPictureAutomatically={!audioOnly}
          fullscreenOptions={{ enable: true, orientation: "landscape", autoExitOnRotate: true }}
        />
        {!started && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${resumeAt ? "Carry on watching" : "Play"} ${title || (audioOnly ? "audio practice" : "video")}${
              resumeAt ? `, from ${clock(resumeAt)}` : durationSeconds ? `, ${minutes} minutes` : ""
            }`}
            onPress={() => {
              tap();
              start();
            }}
            style={StyleSheet.absoluteFill}
          >
            {posterUrl ? (
              <Image source={posterUrl} style={StyleSheet.absoluteFill} contentFit="cover" transition={400} />
            ) : (
              <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.sageDark }]} />
            )}
            <View style={styles.playWrap}>
              <View style={styles.play}>
                {audioOnly ? (
                  <Headphones size={26} color={colors.cream} strokeWidth={2} />
                ) : (
                  <Play size={26} color={colors.cream} strokeWidth={2} fill={colors.cream} style={{ marginLeft: 3 }} />
                )}
              </View>
              {resumeAt ? (
                <View style={styles.resume}>
                  <Text style={styles.resumeText}>Carry on from {clock(resumeAt)}</Text>
                </View>
              ) : null}
            </View>
            {durationSeconds > 0 && (
              <View style={styles.length}>
                <Small style={styles.lengthText}>{minutes} min</Small>
              </View>
            )}
          </Pressable>
        )}
      </View>

      {/* Plain, large controls under the picture. */}
      <View style={styles.tools}>
        <Tool
          icon={RotateCcw}
          label="10s"
          a11y="Back ten seconds"
          onPress={() => {
            tap();
            if (!started) return start(Math.max(0, (resumeAt ?? 0) - 10));
            player.seekBy(-10);
          }}
        />
        <Tool
          icon={Gauge}
          label={rateLabel}
          a11y={`Speed, ${String(prefs.rate)} times. Tap to change`}
          onPress={() => change({ rate: SPEEDS[(SPEEDS.indexOf(prefs.rate as (typeof SPEEDS)[number]) + 1) % SPEEDS.length] })}
        />
        {captionTrack ? (
          <Tool
            icon={prefs.captions ? Captions : CaptionsOff}
            label={prefs.captions ? "On" : "Off"}
            a11y={`Captions ${prefs.captions ? "on" : "off"}. Tap to turn ${prefs.captions ? "off" : "on"}`}
            on={prefs.captions}
            onPress={() => change({ captions: !prefs.captions })}
          />
        ) : null}
        {!audioOnly ? (
          <Tool
            icon={Maximize}
            label="Full"
            a11y="Full screen"
            onPress={() => {
              tap();
              if (!started) start();
              view.current?.enterFullscreen().catch(() => {});
            }}
          />
        ) : null}
      </View>

      {visuals && visuals.scenes.length > 1 ? (
        prefs.hideVisuals ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => change({ hideVisuals: false })}
            style={styles.showVisuals}
          >
            <Eye size={18} color={colors.sageDark} strokeWidth={2} />
            <Text style={styles.showVisualsText}>Show the graphics that follow the video</Text>
          </Pressable>
        ) : (
          <VisualPanel
            visuals={visuals}
            time={started ? currentTime : (resumeAt ?? 0)}
            onSeek={(seconds) => start(seconds)}
            onHide={() => change({ hideVisuals: true })}
            onReflect={onReflect}
          />
        )
      ) : null}
    </View>
  );
}

function Tool({
  icon: Icon,
  label,
  a11y,
  on,
  onPress,
}: {
  icon: typeof Play;
  label: string;
  a11y: string;
  on?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      onPress={onPress}
      style={({ pressed }) => [styles.tool, on && styles.toolOn, pressed && { backgroundColor: colors.sagePale }]}
    >
      <Icon size={18} color={colors.sageDark} strokeWidth={2} />
      <Text style={styles.toolText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frame: {
    aspectRatio: 16 / 9,
    borderRadius: radius.card,
    overflow: "hidden",
    backgroundColor: colors.charcoal,
    ...heroShadow,
  },
  audioFrame: { aspectRatio: 16 / 7 },
  waiting: {
    backgroundColor: colors.sagePale,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 24,
    shadowOpacity: 0,
    elevation: 0,
  },
  playWrap: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center", gap: 12 },
  resume: { backgroundColor: "rgba(45,41,38,0.72)", borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 6 },
  resumeText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.cream, fontVariant: ["lining-nums", "tabular-nums"] },
  tools: { flexDirection: "row", gap: 8 },
  tool: {
    flex: 1,
    minHeight: touch,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.greyLight,
    backgroundColor: colors.white,
  },
  toolOn: { borderColor: colors.sageLight, backgroundColor: colors.sagePale },
  toolText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.sageDark, fontVariant: ["lining-nums", "tabular-nums"] },
  showVisuals: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: touch,
    paddingHorizontal: 16,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: "rgba(196,217,198,0.5)",
    backgroundColor: colors.sagePale,
  },
  showVisualsText: { fontFamily: fonts.body, fontSize: 15, color: colors.sageDark, flex: 1 },
  play: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.sageDark,
    borderWidth: 3,
    borderColor: colors.cream,
    alignItems: "center",
    justifyContent: "center",
  },
  length: {
    position: "absolute",
    right: 12,
    bottom: 12,
    backgroundColor: "rgba(45,41,38,0.72)",
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  lengthText: { color: colors.cream, fontFamily: fonts.bodyMedium },
});
