import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Ellipse, Line, Path } from "react-native-svg";
import type { LucideIcon } from "lucide-react-native";
import { colors } from "@/theme";
import { DrawPath } from "./motion";

/* Drawn, moving illustrations for the lesson graphics. Everything is
   abstract: leaves, ellipses, lines and lucide icons in the single green
   family. Lines draw themselves, shapes drift and breathe. With reduced
   motion every illustration is complete and still. Mirrors the website's
   src/components/course/visuals/motifs.tsx. */

const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

const sageLight = (a: number) => `rgba(196,217,198,${a})`;
const sage = (a: number) => `rgba(107,140,111,${a})`;
const sageDark = (a: number) => `rgba(58,90,64,${a})`;

/* A value that drifts 0 → 1 → 0 forever, gently. */
function useDrift(duration: number, delay = 0) {
  const reduce = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    t.value = withDelay(
      delay,
      withRepeat(withTiming(1, { duration: duration / 2, easing: Easing.inOut(Easing.sin) }), -1, true, undefined, ReduceMotion.System)
    );
  }, [delay, duration, reduce, t]);
  return t;
}

const LEAF = "M160 14 C 222 52 222 128 160 170 C 98 128 98 52 160 14 Z";

/** A leaf that draws its outline, then grows its veins. */
export function LeafMotif() {
  const a = useDrift(12000);
  const b = useDrift(14000);
  const left = useAnimatedProps(() => ({ cx: 110 + a.value * 12 }));
  const right = useAnimatedProps(() => ({ cx: 220 - b.value * 12 }));
  const veins = ["M160 64 L 188 44", "M160 64 L 132 44", "M160 96 L 196 72", "M160 96 L 124 72", "M160 128 L 190 106", "M160 128 L 130 106"];
  return (
    <Svg viewBox="0 0 320 184" width="100%" height="100%">
      <AnimatedEllipse cx={110} cy={100} rx={74} ry={52} fill={sageLight(0.4)} animatedProps={left} />
      <AnimatedEllipse cx={220} cy={84} rx={60} ry={44} fill={sage(0.15)} animatedProps={right} />
      <DrawPath d={LEAF} length={380} delay={100} duration={2000} fill={sageDark(0.1)} stroke={colors.sageDark} strokeWidth={2} strokeLinejoin="round" />
      <DrawPath d="M160 26 L 160 170" length={150} delay={900} duration={1200} stroke={colors.sageDark} strokeWidth={2} strokeLinecap="round" fill="none" />
      {veins.map((d, i) => (
        <DrawPath key={d} d={d} length={46} delay={1400 + i * 120} duration={700} stroke={colors.sage} strokeWidth={1.75} strokeLinecap="round" fill="none" />
      ))}
    </Svg>
  );
}

function Ripple({ index }: { index: number }) {
  const reduce = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    t.value = withDelay(index * 2000, withRepeat(withTiming(1, { duration: 6000, easing: Easing.out(Easing.quad) }), -1, false, undefined, ReduceMotion.System));
  }, [index, reduce, t]);
  const props = useAnimatedProps(() => ({ r: 30 + t.value * 74, strokeOpacity: 0.55 * (1 - t.value) }));
  if (reduce) return <Circle cx={160} cy={92} r={44 + index * 22} fill="none" stroke={colors.sage} strokeWidth={1.5} strokeOpacity={0.4 - index * 0.1} />;
  return <AnimatedCircle cx={160} cy={92} r={30} fill="none" stroke={colors.sage} strokeWidth={1.5} animatedProps={props} />;
}

/** Rings that spread slowly outward from an icon, like a pebble in water. */
export function RippleMotif({ icon: Icon }: { icon?: LucideIcon }) {
  return (
    <View style={styles.centre}>
      <Svg viewBox="0 0 320 184" width="100%" height="100%" style={StyleSheet.absoluteFill}>
        {[0, 1, 2].map((i) => (
          <Ripple key={i} index={i} />
        ))}
      </Svg>
      <View style={styles.iconDisc}>
        {Icon ? <Icon size={34} color={colors.cream} strokeWidth={1.5} /> : <View style={styles.dot} />}
      </View>
    </View>
  );
}

/** Two presences settling into the same rhythm, with warmth passing between. */
export function PairMotif() {
  const reduce = useReducedMotion();
  const a = useDrift(7000);
  const b = useDrift(7000, 600);
  const travel = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    travel.value = withDelay(
      2000,
      withRepeat(withSequence(withTiming(1, { duration: 4000, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 4000, easing: Easing.inOut(Easing.sin) })), -1, false, undefined, ReduceMotion.System)
    );
  }, [reduce, travel]);
  const left = useAnimatedProps(() => ({ r: 34 + a.value * 6 }));
  const right = useAnimatedProps(() => ({ r: 34 + b.value * 6 }));
  const spark = useAnimatedProps(() => ({
    cx: 104 + travel.value * 112,
    opacity: Math.sin(travel.value * Math.PI),
  }));
  return (
    <Svg viewBox="0 0 320 184" width="100%" height="100%">
      <DrawPath d="M104 92 C 130 60 150 124 160 92 C 170 60 190 124 216 92" length={170} delay={500} duration={1800} fill="none" stroke={colors.sage} strokeWidth={2} strokeLinecap="round" />
      <AnimatedCircle cx={80} cy={92} r={34} fill={colors.sageLight} animatedProps={left} />
      <AnimatedCircle cx={240} cy={92} r={34} fill={colors.sageDark} animatedProps={right} />
      <Circle cx={80} cy={92} r={52} fill="none" stroke={colors.sageLight} strokeWidth={1} />
      <Circle cx={240} cy={92} r={52} fill="none" stroke={colors.sageLight} strokeWidth={1} />
      {!reduce && <AnimatedCircle cx={104} cy={92} r={4} fill={colors.sageDark} animatedProps={spark} />}
    </Svg>
  );
}

function wavePath(amplitude: number, frequency: number): string {
  "worklet";
  let d = "";
  for (let i = 0; i <= 48; i++) {
    const x = 16 + i * 6;
    const y = 92 + Math.sin((i / 48) * Math.PI * 2 * frequency) * amplitude;
    d += `${i === 0 ? "M" : "L"}${x} ${y.toFixed(1)} `;
  }
  return d;
}

/** A line that moves between agitation and calm, and back, as we all do. */
export function WaveMotif() {
  const reduce = useReducedMotion();
  const calm = useDrift(10000);
  const line = useAnimatedProps(() => ({ d: wavePath(54 - calm.value * 38, 5 - calm.value * 3.5) }));
  const dot = useAnimatedProps(() => ({ cy: 60 + calm.value * 32 }));
  return (
    <Svg viewBox="0 0 320 184" width="100%" height="100%">
      <Line x1={16} x2={304} y1={92} y2={92} stroke={colors.sageLight} strokeWidth={1} strokeDasharray={[3, 6]} />
      {reduce ? (
        <Path d={wavePath(16, 1.5)} fill="none" stroke={colors.sageDark} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <AnimatedPath d={wavePath(54, 5)} fill="none" stroke={colors.sageDark} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" animatedProps={line} />
      )}
      <AnimatedCircle cx={160} cy={reduce ? 92 : 60} r={7} fill={colors.sage} animatedProps={reduce ? undefined : dot} />
    </Svg>
  );
}

/** Opening quotation marks that draw themselves. */
export function QuoteMarks() {
  return (
    <Svg viewBox="0 0 96 64" width={80} height={54}>
      <DrawPath d="M38 8 C 18 14 8 28 10 48 C 11 58 30 58 31 46 C 32 36 22 34 18 36 C 18 26 26 18 38 14" length={150} duration={1400} fill="none" stroke={colors.sage} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      <DrawPath d="M84 8 C 64 14 54 28 56 48 C 57 58 76 58 77 46 C 78 36 68 34 64 36 C 64 26 72 18 84 14" length={150} delay={500} duration={1400} fill="none" stroke={colors.sage} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** A pen line writing across ruled paper. */
export function PenMotif() {
  return (
    <Svg viewBox="0 0 320 120" width="100%" height="100%">
      {[36, 68, 100].map((y) => (
        <Line key={y} x1={24} x2={296} y1={y} y2={y} stroke={colors.sageLight} strokeWidth={1} />
      ))}
      <DrawPath d="M28 30 C 44 12 52 44 68 28 S 92 14 108 30 S 132 42 150 26 S 178 16 196 30 S 224 40 240 28" length={300} delay={300} duration={2400} fill="none" stroke={colors.sageDark} strokeWidth={2.5} strokeLinecap="round" />
      <DrawPath d="M28 62 C 46 46 56 76 74 60 S 100 48 118 62 S 146 72 166 58" length={200} delay={2400} duration={1800} fill="none" stroke={colors.sageDark} strokeWidth={2.5} strokeLinecap="round" />
      <DrawPath d="M28 94 C 40 82 50 104 64 92" length={60} delay={4000} duration={800} fill="none" stroke={colors.sage} strokeWidth={2.5} strokeLinecap="round" />
    </Svg>
  );
}

function FloatingLeaf({ left, size, duration, delay, height }: { left: `${number}%`; size: number; duration: number; delay: number; height: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(delay, withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false, undefined, ReduceMotion.System));
  }, [delay, duration, t]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value < 0.15 ? t.value / 0.15 : t.value > 0.85 ? (1 - t.value) / 0.15 : 1,
    transform: [{ translateY: 40 - t.value * (height + 80) }, { rotate: `${-8 + t.value * 16}deg` }],
  }));
  return (
    <Animated.View style={[{ position: "absolute", bottom: 0, left }, style]}>
      <Svg viewBox="0 0 24 32" width={size} height={size * 1.33}>
        <Path d="M12 2 C 21 9 21 22 12 30 C 3 22 3 9 12 2 Z" fill={sageLight(0.6)} />
        <Path d="M12 6 L 12 30" stroke={colors.sagePale} strokeWidth={1} />
      </Svg>
    </Animated.View>
  );
}

/** Small leaves drifting up behind the scene. */
export function FloatingLeaves({ height }: { height: number }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: "hidden" }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <FloatingLeaf left="8%" size={22} duration={26000} delay={0} height={height} />
      <FloatingLeaf left="78%" size={30} duration={32000} delay={6000} height={height} />
      <FloatingLeaf left="46%" size={18} duration={22000} delay={12000} height={height} />
    </View>
  );
}

const styles = StyleSheet.create({
  centre: { flex: 1, alignItems: "center", justifyContent: "center" },
  iconDisc: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.sageDark, alignItems: "center", justifyContent: "center" },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.sageLight },
});
