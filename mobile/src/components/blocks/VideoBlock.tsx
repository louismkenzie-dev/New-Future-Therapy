import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { useVideoPlayer, VideoView } from "expo-video";
import { Clock, Headphones, Play } from "lucide-react-native";
import { colors, fonts, heroShadow, radius } from "@/theme";
import { Body, Small } from "@/components/ui";
import { saveProgress } from "@/lib/api";
import { tap } from "@/lib/haptics";

/* A lesson's video (or audio practice). Shows the branded thumbnail with a
   large play button first; once playing it uses the phone's own player
   controls, so captions, AirPlay and full screen all behave as expected.
   The place reached is remembered for next time. */

export default function VideoBlock({
  streamUrl,
  posterUrl,
  title,
  durationSeconds,
  audioOnly,
  startAt,
  track,
}: {
  streamUrl: string | null;
  posterUrl: string | null;
  title: string;
  durationSeconds: number;
  audioOnly?: boolean;
  startAt?: number | null;
  /** Where to save the place reached. Omit for audio practices. */
  track?: { courseId: string; lessonId: string };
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
}: {
  streamUrl: string;
  posterUrl: string | null;
  title: string;
  durationSeconds: number;
  audioOnly?: boolean;
  startAt?: number | null;
  track?: { courseId: string; lessonId: string };
}) {
  const [started, setStarted] = useState(false);
  const lastSaved = useRef(0);
  const position = useRef(0);

  const player = useVideoPlayer({ uri: streamUrl, metadata: { title, artist: "New Future Therapy" } }, (p) => {
    p.staysActiveInBackground = Boolean(audioOnly);
    // Pick up where the member left off, unless they had nearly finished.
    if (startAt && startAt > 5 && (!durationSeconds || startAt < durationSeconds - 15)) {
      p.currentTime = startAt;
    }
  });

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

  return (
    <View style={[styles.frame, audioOnly && styles.audioFrame]}>
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        nativeControls={started}
        contentFit="contain"
        allowsPictureInPicture
        fullscreenOptions={{ enable: true }}
      />
      {!started && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Play ${title || (audioOnly ? "audio practice" : "video")}${durationSeconds ? `, ${minutes} minutes` : ""}`}
          onPress={() => {
            tap();
            setStarted(true);
            player.play();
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
          </View>
          {durationSeconds > 0 && (
            <View style={styles.length}>
              <Small style={styles.lengthText}>{minutes} min</Small>
            </View>
          )}
        </Pressable>
      )}
    </View>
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
  playWrap: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center" },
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
