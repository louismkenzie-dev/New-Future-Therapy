import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, FadeOut, ReduceMotion } from "react-native-reanimated";
import { EyeOff } from "lucide-react-native";
import type { AppVisuals } from "@/lib/api";
import { tap } from "@/lib/haptics";
import { colors, fonts, radius, touch } from "@/theme";
import { FloatingLeaves } from "./motifs";
import { EASE } from "./motion";
import VisualScene from "./Scene";

/* The animated graphics under a lesson video. Follows the player's
   playhead and shows whichever scene is due, with chapter chips underneath
   that jump the video to each moment. Pausing holds the current scene;
   skipping back brings the right one back. Same scenes and timings as the
   website (the server sends both). */

export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function activeScene(times: number[], time: number): number {
  let active = 0;
  for (let i = 0; i < times.length; i++) if (times[i] <= time + 0.25) active = i;
  return active;
}

export default function VisualPanel({
  visuals,
  time,
  onSeek,
  onHide,
  onReflect,
}: {
  visuals: AppVisuals;
  time: number;
  onSeek: (seconds: number) => void;
  onHide: () => void;
  onReflect?: (prompt?: string) => void;
}) {
  const { scenes, times } = visuals;
  const active = activeScene(times, time);
  const scene = scenes[active];
  const [height, setHeight] = useState(480);

  // Keep the active chip in view.
  const chips = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const chipX = useRef<number[]>([]);
  const [rowWidth, setRowWidth] = useState(0);
  useEffect(() => {
    const x = chipX.current[active];
    if (x !== undefined && rowWidth) chips.current?.scrollTo({ x: Math.max(0, x - rowWidth / 3), animated: true });
  }, [active, rowWidth]);

  // Consecutive ladder scenes share one ladder, so its light can glide.
  const sceneKey = scene.template === "ladder" ? "ladder" : scene.id;

  return (
    <View style={{ gap: 12 }}>
      <View style={styles.panel} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
        <FloatingLeaves height={height} />
        <View pointerEvents="none" style={styles.blob} />
        <View style={styles.head}>
          <Text style={styles.where} accessibilityLabel={`Graphic ${active + 1} of ${scenes.length}, from ${clock(times[active])}`}>
            {clock(times[active])} · {active + 1} of {scenes.length}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Hide the graphics"
            onPress={() => {
              tap();
              onHide();
            }}
            hitSlop={6}
            style={styles.hide}
          >
            <EyeOff size={16} color={colors.sageDark} strokeWidth={2} />
            <Text style={styles.hideText}>Hide graphics</Text>
          </Pressable>
        </View>
        <Animated.View
          key={sceneKey}
          entering={FadeIn.duration(500).easing(EASE).reduceMotion(ReduceMotion.System)}
          exiting={FadeOut.duration(300).reduceMotion(ReduceMotion.System)}
          style={styles.scene}
          accessibilityLiveRegion="polite"
        >
          <VisualScene scene={scene} onReflect={onReflect} />
        </Animated.View>
      </View>

      {/* Chapter chips: tap to jump the video to that moment. */}
      <ScrollView
        ref={chips}
        horizontal
        showsHorizontalScrollIndicator={false}
        onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}
        contentContainerStyle={{ gap: 8, paddingRight: 8 }}
        accessibilityLabel="Moments in this video"
      >
        {scenes.map((s, i) => {
          const on = i === active;
          const past = i < active;
          return (
            <Pressable
              key={s.id}
              onLayout={(e) => {
                chipX.current[i] = e.nativeEvent.layout.x;
              }}
              accessibilityRole="button"
              accessibilityLabel={`${s.label}, at ${clock(times[i])}`}
              accessibilityState={{ selected: on }}
              onPress={() => {
                tap();
                onSeek(times[i] + 0.05);
              }}
              style={[styles.chip, past && styles.chipPast, on && styles.chipOn]}
            >
              <Text style={[styles.chipText, past && { color: colors.sageDark }, on && { color: colors.cream }]}>{s.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.sagePale,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: "rgba(196,217,198,0.5)",
    overflow: "hidden",
    minHeight: 380,
  },
  blob: { position: "absolute", right: -60, top: -70, width: 220, height: 220, borderRadius: 110, backgroundColor: "rgba(196,217,198,0.3)" },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: 18, paddingRight: 8 },
  where: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    letterSpacing: 2.4,
    color: colors.sageDark,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  hide: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: touch, paddingHorizontal: 10 },
  hideText: { fontFamily: fonts.body, fontSize: 14, color: colors.sageDark },
  scene: { paddingHorizontal: 18, paddingBottom: 22 },
  chip: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.greyLight,
    backgroundColor: colors.white,
  },
  chipPast: { borderColor: colors.sageLight },
  chipOn: { backgroundColor: colors.sageDark, borderColor: colors.sageDark },
  chipText: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
});
