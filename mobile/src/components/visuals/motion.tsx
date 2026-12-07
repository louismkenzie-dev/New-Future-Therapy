import { useEffect, useRef, useState, type ReactNode } from "react";
import { Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { Path, type PathProps } from "react-native-svg";
import { motion } from "@/theme";

/* The "slow exhale" building blocks for the lesson graphics: things rise
   gently into place, lines draw themselves, one item lights after another.
   Nothing bounces, spins or zooms. With reduced motion everything is shown
   complete and still. A port of the website's
   src/components/course/visuals (Motion + SVG) to Reanimated. */

export const EASE = Easing.bezier(...motion.ease);

/* Fade and a 32px rise, 0.9s, after `delay` milliseconds. Driven by a
   shared value rather than a layout animation, so it behaves the same in
   every container (layout animations misplace items inside re-keyed
   scenes on the web build). */
export function Rise({ delay = 0, style, children }: { delay?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const reduce = useReducedMotion();
  const t = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) return;
    t.value = withDelay(delay, withTiming(1, { duration: motion.duration, easing: EASE }));
  }, [delay, reduce, t]);
  const animated = useAnimatedStyle(() => ({
    opacity: t.value,
    transform: [{ translateY: (1 - t.value) * motion.rise }],
  }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

/* A headline whose words rise into place one after another. Read out as
   one heading. */
export function Words({
  text,
  style,
  delay = 100,
  step = 60,
}: {
  text: string;
  style: StyleProp<TextStyle>;
  delay?: number;
  step?: number;
}) {
  const words = text.split(" ");
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={text} style={{ flexDirection: "row", flexWrap: "wrap" }}>
      {words.map((word, i) => (
        <Rise key={`${i}-${word}`} delay={delay + i * step}>
          <Text style={style}>
            {word}
            {i < words.length - 1 ? " " : ""}
          </Text>
        </Rise>
      ))}
    </View>
  );
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

/* A stroke that draws itself. `length` is the path's length (an estimate
   is fine, as long as it is not too short). */
export function DrawPath({
  length,
  delay = 0,
  duration = 1600,
  ...rest
}: PathProps & { length: number; delay?: number; duration?: number }) {
  const reduce = useReducedMotion();
  const progress = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) return;
    progress.value = withDelay(delay, withTiming(1, { duration, easing: EASE }));
  }, [delay, duration, progress, reduce]);
  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: length * (1 - progress.value),
  }));
  return <AnimatedPath {...rest} strokeDasharray={[length, length]} animatedProps={animatedProps} />;
}

/* Steps through a set of items on a slow beat, so one lights up after
   another. Tapping an item chooses it and holds it for a while. Returns -1
   with reduced motion (callers then show every item in full). */
export function useCycle(count: number, everyMs: number): [number, (i: number) => void] {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const holdUntil = useRef(0);
  useEffect(() => {
    if (reduce || count < 2) return;
    const timer = setInterval(() => {
      if (Date.now() < holdUntil.current) return;
      setActive((i) => (i + 1) % count);
    }, everyMs);
    return () => clearInterval(timer);
  }, [reduce, count, everyMs]);
  const choose = (i: number) => {
    holdUntil.current = Date.now() + 12000;
    setActive(i);
  };
  return [reduce ? -1 : Math.min(active, count - 1), choose];
}
