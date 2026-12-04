import { useEffect, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { colors } from "@/theme";

/* "Slow exhale": soft sage rings that swell and settle behind whatever sits
   in the middle. Still when the phone asks for reduced motion. */

function Ring({ size, delay, tone }: { size: number; delay: number; tone: string }) {
  const breath = useSharedValue(0);
  useEffect(() => {
    breath.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, { duration: 4200, easing: Easing.inOut(Easing.sin), reduceMotion: ReduceMotion.System }),
        -1,
        true,
        undefined,
        ReduceMotion.System
      )
    );
  }, [breath, delay]);
  const style = useAnimatedStyle(() => ({
    opacity: 0.55 + breath.value * 0.45,
    transform: [{ scale: 0.92 + breath.value * 0.1 }],
  }));
  return (
    <Animated.View
      style={[
        { position: "absolute", width: size, height: size, borderRadius: size, backgroundColor: tone },
        style,
      ]}
    />
  );
}

export default function Breathing({
  size = 240,
  onDark,
  children,
}: {
  size?: number;
  onDark?: boolean;
  children?: ReactNode;
}) {
  const tones = onDark
    ? ["rgba(196,217,198,0.08)", "rgba(196,217,198,0.12)", "rgba(196,217,198,0.18)"]
    : ["rgba(196,217,198,0.28)", "rgba(196,217,198,0.45)", colors.white];
  return (
    <View style={[styles.wrap, { width: size, height: size }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Ring size={size} delay={0} tone={tones[0]} />
      <Ring size={size * 0.74} delay={500} tone={tones[1]} />
      <Ring size={size * 0.5} delay={1000} tone={tones[2]} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center" },
});
