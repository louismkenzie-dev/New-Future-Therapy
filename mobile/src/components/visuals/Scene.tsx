import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  ReduceMotion,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Line, Path } from "react-native-svg";
import { NotebookPen } from "lucide-react-native";
import { courseIcon } from "@/components/icons";
import { Button, Eyebrow } from "@/components/ui";
import { tap } from "@/lib/haptics";
import type { AppVisualItem, AppVisualScene } from "@/lib/api";
import { cardShadow, colors, fonts, radius } from "@/theme";
import { EASE, DrawPath, Rise, Words, useCycle } from "./motion";
import { LeafMotif, PairMotif, PenMotif, QuoteMarks, RippleMotif, WaveMotif } from "./motifs";

/* The animated scene templates: a drawn, moving illustration with a few
   words from the lesson. One component per template, matching the
   website's src/components/course/visuals/VisualScene.tsx. */

type Scene = AppVisualScene;

function Title({ text, large }: { text: string; large?: boolean }) {
  return <Words text={text} style={[styles.title, large && styles.titleLarge]} />;
}

function Lede({ children, delay = 350 }: { children: string; delay?: number }) {
  return (
    <Rise delay={delay}>
      <Text style={styles.body}>{children}</Text>
    </Rise>
  );
}

function Top({ scene }: { scene: Scene }) {
  return scene.eyebrow ? (
    <Rise>
      <Eyebrow style={{ marginBottom: 8 }}>{scene.eyebrow}</Eyebrow>
    </Rise>
  ) : null;
}

function KeyIdea({ scene }: { scene: Scene }) {
  const Icon = scene.icon ? courseIcon(scene.icon) : undefined;
  const motif = scene.icon ? "ripple" : (scene.motif ?? "leaf");
  return (
    <View>
      <View style={styles.stage}>
        {motif === "leaf" && <LeafMotif />}
        {motif === "ripple" && <RippleMotif icon={Icon} />}
        {motif === "pair" && <PairMotif />}
        {motif === "wave" && <WaveMotif />}
      </View>
      <Top scene={scene} />
      <Title text={scene.title} large />
      {scene.body ? <Lede>{scene.body}</Lede> : null}
    </View>
  );
}

/* Ideas around a centre. Lines grow out to each, then a small light
   travels from the centre to whichever idea is being shown. */
const ORBIT_HEIGHT = 190;
function Orbit({ scene }: { scene: Scene }) {
  const items = scene.items ?? [];
  const [active, choose] = useCycle(items.length, 3600);
  const [width, setWidth] = useState(0);
  const n = items.length;
  const points = items.map((_, i) => {
    const angle = (-90 + (i * 360) / n + (n === 2 ? 90 : 0)) * (Math.PI / 180);
    return { x: width / 2 + width * 0.36 * Math.cos(angle), y: ORBIT_HEIGHT / 2 + ORBIT_HEIGHT * 0.38 * Math.sin(angle) };
  });
  return (
    <View>
      <Top scene={scene} />
      <Title text={scene.title} />
      <View style={{ height: ORBIT_HEIGHT, marginTop: 14 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && (
          <>
            <Svg width={width} height={ORBIT_HEIGHT} style={StyleSheet.absoluteFill}>
              {points.map((p, i) => (
                <DrawPath
                  key={i}
                  d={`M${width / 2} ${ORBIT_HEIGHT / 2} L ${p.x} ${p.y}`}
                  length={Math.hypot(p.x - width / 2, p.y - ORBIT_HEIGHT / 2) + 2}
                  delay={300 + i * 200}
                  duration={1000}
                  stroke={active === i ? colors.sageDark : colors.sageLight}
                  strokeWidth={1.5}
                />
              ))}
              {active >= 0 && <Spark key={active} from={{ x: width / 2, y: ORBIT_HEIGHT / 2 }} to={points[active]} />}
            </Svg>
            <View style={[styles.orbitCentre, { left: width / 2 - 18, top: ORBIT_HEIGHT / 2 - 18 }]} />
            {items.map((item, i) => {
              const Icon = courseIcon(item.icon);
              const on = active === i;
              return (
                <Rise key={item.title} delay={500 + i * 200} style={{ position: "absolute", left: points[i].x - 24, top: points[i].y - 24 }}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={item.title}
                    accessibilityState={{ selected: on }}
                    onPress={() => {
                      tap();
                      choose(i);
                    }}
                    style={[styles.orbitNode, on && styles.nodeOn]}
                  >
                    <Icon size={20} strokeWidth={1.75} color={on ? colors.cream : colors.sageDark} />
                  </Pressable>
                </Rise>
              );
            })}
          </>
        )}
      </View>
      <View style={{ marginTop: 10, gap: 4 }}>
        {items.map((item, i) => (
          <Rise key={item.title} delay={700 + i * 150}>
            <ItemRow item={item} on={active === i} open={active === i || active === -1} onPress={() => choose(i)} />
          </Rise>
        ))}
      </View>
    </View>
  );
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
function Spark({ from, to }: { from: { x: number; y: number }; to: { x: number; y: number } }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: 1400, easing: EASE, reduceMotion: ReduceMotion.System });
  }, [t]);
  const props = useAnimatedProps(() => ({
    cx: from.x + (to.x - from.x) * t.value,
    cy: from.y + (to.y - from.y) * t.value,
    opacity: t.value < 0.15 ? t.value / 0.15 : t.value > 0.8 ? (1 - t.value) / 0.2 : 1,
  }));
  return <AnimatedCircle r={5} cx={from.x} cy={from.y} fill={colors.sageDark} animatedProps={props} />;
}

function ItemRow({ item, on, open, onPress }: { item: AppVisualItem; on: boolean; open: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={() => {
        tap();
        onPress();
      }}
      style={[styles.itemRow, on && styles.itemRowOn]}
    >
      <Text style={[styles.itemTitle, open && { color: colors.charcoal, fontFamily: fonts.bodyMedium }]}>{item.title}</Text>
      {item.body && open ? (
        <Animated.Text entering={FadeIn.duration(700).reduceMotion(ReduceMotion.System)} style={styles.itemBody}>
          {item.body}
        </Animated.Text>
      ) : null}
    </Pressable>
  );
}

/* A path with stops. The line draws itself, then each stop lights in turn. */
function Journey({ scene, brief }: { scene: Scene; brief?: boolean }) {
  const items = scene.items ?? [];
  const [active, choose] = useCycle(items.length, brief ? 1800 : 3800);
  const [height, setHeight] = useState(0);
  return (
    <View>
      <Top scene={scene} />
      <Title text={scene.title} large={brief} />
      {scene.body ? <Lede>{scene.body}</Lede> : null}
      <View style={{ marginTop: 16 }} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
        {height > 0 && (
          <Svg width={8} height={height} style={{ position: "absolute", left: 22, top: 0 }}>
            <DrawPath d={`M4 24 L 4 ${height - 24}`} length={height} delay={300} duration={2200} stroke={colors.sageLight} strokeWidth={2} strokeLinecap="round" />
          </Svg>
        )}
        {items.map((item, i) => {
          const Icon = item.icon ? courseIcon(item.icon) : null;
          const reached = active === -1 || i <= active;
          const on = active === i;
          const open = on || active === -1;
          return (
            <Rise key={`${i}-${item.title}`} delay={500 + i * (brief ? 150 : 250)}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => {
                  tap();
                  choose(i);
                }}
                style={styles.stop}
              >
                <View style={[styles.stopRing, on && { borderColor: colors.sage }]}>
                  <View style={[styles.stopDisc, reached && styles.nodeOn]}>
                    {Icon ? (
                      <Icon size={20} strokeWidth={1.75} color={reached ? colors.cream : colors.sageDark} />
                    ) : (
                      <Text style={[styles.stopNumber, reached && { color: colors.cream }]}>{i + 1}</Text>
                    )}
                  </View>
                </View>
                <View style={{ flex: 1, paddingTop: 12 }}>
                  <Text style={[styles.itemTitle, open && { color: colors.charcoal, fontFamily: fonts.bodyMedium }]}>{item.title}</Text>
                  {item.body && open ? (
                    <Animated.Text entering={FadeIn.duration(700).reduceMotion(ReduceMotion.System)} style={styles.itemBody}>
                      {item.body}
                    </Animated.Text>
                  ) : null}
                </View>
              </Pressable>
            </Rise>
          );
        })}
      </View>
    </View>
  );
}

/* A drawn ladder. A light rests on the rung being spoken about and glides
   to the next; before any rung is named it moves gently up and down. */
const RUNG = 78;
function Ladder({ scene }: { scene: Scene }) {
  const rungs = scene.items ?? [];
  const lit = scene.highlight;
  const reduce = useReducedMotion();
  const height = rungs.length * RUNG;
  const rungY = (i: number) => RUNG / 2 + i * RUNG;
  const y = useSharedValue(rungY(lit ?? 0));
  useEffect(() => {
    if (lit === undefined && !reduce && rungs.length > 1) {
      const legs = [...rungs.map((_, i) => rungY(i)), rungY(0)].slice(1);
      y.value = withRepeat(
        withSequence(...legs.map((to) => withTiming(to, { duration: 9000 / legs.length, easing: Easing.inOut(Easing.sin) }))),
        -1,
        false,
        undefined,
        ReduceMotion.System
      );
    } else {
      y.value = withTiming(rungY(lit ?? 0), { duration: reduce ? 0 : 1200, easing: EASE });
    }
  }, [lit, reduce, rungs.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const glow = useAnimatedProps(() => ({ cy: y.value }));
  return (
    <View>
      <View key={scene.id} style={{ minHeight: 130 }}>
        <Top scene={scene} />
        <Title text={scene.title} />
        {scene.body ? <Lede>{scene.body}</Lede> : null}
      </View>
      <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
        <Svg width={80} height={height}>
          <DrawPath d={`M20 4 L 20 ${height - 4}`} length={height} duration={1400} stroke={colors.sageDark} strokeWidth={3} strokeLinecap="round" />
          <DrawPath d={`M60 4 L 60 ${height - 4}`} length={height} delay={150} duration={1400} stroke={colors.sageDark} strokeWidth={3} strokeLinecap="round" />
          {rungs.map((_, i) => (
            <DrawPath key={i} d={`M20 ${rungY(i)} L 60 ${rungY(i)}`} length={42} delay={800 + i * 250} duration={600} stroke={colors.sage} strokeWidth={3} strokeLinecap="round" />
          ))}
          <AnimatedCircle cx={40} cy={rungY(lit ?? 0)} r={15} fill={sageLightA(0.7)} animatedProps={glow} />
          <AnimatedCircle cx={40} cy={rungY(lit ?? 0)} r={7} fill={colors.sageDark} animatedProps={glow} />
        </Svg>
        <View style={{ flex: 1 }}>
          {rungs.map((rung, i) => {
            const Icon = courseIcon(rung.icon);
            const on = lit === i;
            const dim = lit !== undefined && !on;
            return (
              <Rise key={rung.title} delay={600 + i * 300} style={{ height: RUNG, justifyContent: "center" }}>
                <View style={[styles.rung, on && styles.rungOn, dim && { opacity: 0.55 }]}>
                  <Icon size={18} strokeWidth={1.75} color={on ? colors.sageLight : colors.sageDark} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rungTitle, on && { color: colors.cream }]}>{rung.title}</Text>
                    {rung.body ? <Text style={[styles.rungBody, on && { color: colors.sagePale }]}>{rung.body}</Text> : null}
                  </View>
                </View>
              </Rise>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const sageLightA = (a: number) => `rgba(196,217,198,${a})`;

/* Two things that start as one and move apart, so the difference shows. */
function Badge({ item, dark, from }: { item?: AppVisualItem; dark: boolean; from: number }) {
  const x = useSharedValue(from);
  useEffect(() => {
    x.value = withTiming(0, { duration: 1600, easing: EASE, reduceMotion: ReduceMotion.System });
  }, [x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  if (!item) return null;
  const Icon = courseIcon(item.icon);
  return (
    <Animated.View style={[styles.badge, dark ? styles.nodeOn : null, style]}>
      <Icon size={26} strokeWidth={1.5} color={dark ? colors.cream : colors.sageDark} />
    </Animated.View>
  );
}

function SideCard({ item, dark, delay }: { item?: AppVisualItem; dark: boolean; delay: number }) {
  if (!item) return null;
  const lines = item.lines ?? (item.body ? [item.body] : []);
  return (
    <Rise delay={delay}>
      <View style={[styles.sideCard, dark && styles.sideCardDark]}>
        <Eyebrow onDark={dark} style={{ marginBottom: 6 }}>
          {item.title}
        </Eyebrow>
        {lines.map((line) => (
          <Text key={line} style={[styles.sideLine, dark && { color: colors.cream }]}>
            {line}
          </Text>
        ))}
      </View>
    </Rise>
  );
}

function Split({ scene }: { scene: Scene }) {
  const [a, b] = scene.items ?? [];
  return (
    <View>
      <Top scene={scene} />
      <Title text={scene.title} />
      <View style={styles.splitRow} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Svg width="100%" height={8} style={{ position: "absolute", left: 0, right: 0, top: 28 }}>
          <Line x1="20%" x2="80%" y1={4} y2={4} stroke={colors.sage} strokeWidth={2} strokeDasharray={[1, 7]} strokeLinecap="round" />
        </Svg>
        <Badge item={a} dark={false} from={90} />
        <Badge item={b} dark from={-90} />
      </View>
      <View style={{ gap: 10 }}>
        <SideCard item={a} dark={false} delay={900} />
        <SideCard item={b} dark delay={1400} />
      </View>
    </View>
  );
}

/* One moment, two sides: the card turns over on a slow beat, or on tap. */
function Flip({ scene }: { scene: Scene }) {
  const sides = scene.items ?? [];
  const [active, choose] = useCycle(sides.length, 5200);
  const shown = active === -1 ? sides : [sides[active]];
  return (
    <View>
      <Top scene={scene} />
      <Title text={scene.title} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Turn the card over"
        onPress={() => {
          tap();
          choose((Math.max(0, active) + 1) % sides.length);
        }}
        style={{ marginTop: 16 }}
      >
        <View style={styles.flipShadow} />
        <Animated.View key={active} entering={FadeIn.duration(700).easing(EASE).reduceMotion(ReduceMotion.System)} exiting={FadeOut.duration(300).reduceMotion(ReduceMotion.System)} style={{ gap: 10 }}>
          {shown.map((side) => {
            const dark = sides.indexOf(side) % 2 === 1;
            return (
              <View key={side.title} style={[styles.flipCard, dark && styles.sideCardDark]}>
                <Eyebrow onDark={dark} style={{ marginBottom: 10 }}>
                  {side.title}
                </Eyebrow>
                <Text style={dark ? styles.flipBodyDark : styles.flipBody}>{side.body}</Text>
              </View>
            );
          })}
        </Animated.View>
      </Pressable>
      {active >= 0 && (
        <View style={styles.dots}>
          {sides.map((_, i) => (
            <View key={i} style={[styles.pip, i === active && styles.pipOn]} />
          ))}
        </View>
      )}
    </View>
  );
}

/* A pull quote whose words light up one at a time. */
function QuoteWord({ word, delay }: { word: string; delay: number }) {
  const o = useSharedValue(0.18);
  useEffect(() => {
    o.value = withDelayTiming(delay);
  }, [delay, o]);
  const style = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.Text style={[styles.quote, style]}>{word} </Animated.Text>;
}
function withDelayTiming(delay: number) {
  return withSequence(withTiming(0.18, { duration: delay, reduceMotion: ReduceMotion.System }), withTiming(1, { duration: 800, easing: EASE, reduceMotion: ReduceMotion.System }));
}

function Quote({ scene }: { scene: Scene }) {
  const reduce = useReducedMotion();
  const words = scene.title.split(" ");
  return (
    <View>
      <QuoteMarks />
      <View accessible accessibilityLabel={scene.title} style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 10 }}>
        {reduce ? <Text style={styles.quote}>{scene.title}</Text> : words.map((w, i) => <QuoteWord key={i} word={w} delay={800 + i * 140} />)}
      </View>
      {scene.body ? <Lede delay={1000}>{scene.body}</Lede> : null}
    </View>
  );
}

/* Rings that fill over six seconds and empty over eight, with a count. */
function BreathRing({ inset, tone, from }: { inset: number; tone: string; from: number }) {
  const s = useSharedValue(from);
  useEffect(() => {
    s.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 6000, easing: Easing.inOut(Easing.sin) }),
        withTiming(from, { duration: 8000, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false,
      undefined,
      ReduceMotion.System
    );
  }, [from, s]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return <Animated.View style={[StyleSheet.absoluteFill, { margin: inset, borderRadius: 200, backgroundColor: tone }, style]} />;
}

function Breath({ scene }: { scene: Scene }) {
  const reduce = useReducedMotion();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const timer = setInterval(() => setTick((t) => (t + 1) % 14), 1000);
    return () => clearInterval(timer);
  }, [reduce]);
  const breathingIn = tick < 6;
  const count = breathingIn ? tick + 1 : tick - 5;
  return (
    <View style={{ alignItems: "center" }}>
      <Top scene={scene} />
      <Title text={scene.title} />
      <View style={styles.breath}>
        <BreathRing inset={0} tone="rgba(196,217,198,0.35)" from={0.7} />
        <BreathRing inset={16} tone="rgba(196,217,198,0.5)" from={0.6} />
        <BreathRing inset={48} tone="rgba(107,140,111,0.3)" from={0.55} />
        <Text style={styles.breathWord}>{reduce ? "Slowly" : breathingIn ? "Breathe in" : "Breathe out"}</Text>
        {!reduce && <Text style={styles.breathCount}>{count}</Text>}
      </View>
      {scene.body ? <Text style={[styles.body, { textAlign: "center" }]}>{scene.body}</Text> : null}
    </View>
  );
}

function YourTurn({ scene, onReflect }: { scene: Scene; onReflect?: (prompt?: string) => void }) {
  return (
    <View>
      <View style={{ height: 96, marginBottom: 12 }}>
        <PenMotif />
      </View>
      <Top scene={scene} />
      <Title text={scene.title} large />
      {scene.body ? <Lede>{scene.body}</Lede> : null}
      {onReflect && scene.reflectPrompt ? (
        <Rise delay={600} style={{ marginTop: 18, alignSelf: "flex-start" }}>
          <Button label="Write in Our journey" variant="primary" icon={NotebookPen} onPress={() => onReflect(scene.reflectPrompt)} />
        </Rise>
      ) : null}
    </View>
  );
}

export default function VisualScene({ scene, onReflect }: { scene: Scene; onReflect?: (prompt?: string) => void }) {
  switch (scene.template) {
    case "intro":
      return <Journey scene={scene} brief />;
    case "keyIdea":
      return <KeyIdea scene={scene} />;
    case "orbit":
      return <Orbit scene={scene} />;
    case "journey":
      return <Journey scene={scene} />;
    case "ladder":
      return <Ladder scene={scene} />;
    case "split":
      return <Split scene={scene} />;
    case "flip":
      return <Flip scene={scene} />;
    case "quote":
      return <Quote scene={scene} />;
    case "breath":
      return <Breath scene={scene} />;
    case "yourTurn":
      return <YourTurn scene={scene} onReflect={onReflect} />;
    default:
      return <KeyIdea scene={scene} />;
  }
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.heading, fontSize: 28, lineHeight: 32, color: colors.charcoal, fontVariant: ["lining-nums"] },
  titleLarge: { fontSize: 32, lineHeight: 36 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 26, color: colors.muted, marginTop: 10 },
  stage: { height: 150, marginBottom: 12 },
  orbitCentre: { position: "absolute", width: 36, height: 36, borderRadius: 18, backgroundColor: colors.sageLight, borderWidth: 8, borderColor: "rgba(196,217,198,0.45)" },
  orbitNode: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: colors.sageLight, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  nodeOn: { backgroundColor: colors.sageDark, borderColor: colors.sageDark },
  itemRow: { borderRadius: radius.panel, paddingHorizontal: 14, paddingVertical: 10, minHeight: 44, borderWidth: 1, borderColor: "transparent" },
  itemRowOn: { backgroundColor: colors.white, borderColor: colors.greyLight, ...cardShadow },
  itemTitle: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, color: colors.muted },
  itemBody: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, color: colors.muted, marginTop: 2 },
  stop: { flexDirection: "row", alignItems: "flex-start", gap: 12, minHeight: 56, paddingVertical: 4 },
  stopRing: { padding: 3, borderRadius: 30, borderWidth: 2, borderColor: "transparent" },
  stopDisc: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: colors.sageLight, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  stopNumber: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.sageDark, fontVariant: ["lining-nums", "tabular-nums"] },
  rung: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: radius.card, borderWidth: 1, borderColor: colors.greyLight, backgroundColor: colors.white, paddingHorizontal: 12, paddingVertical: 8 },
  rungOn: { backgroundColor: colors.sageDark, borderColor: colors.sageDark },
  rungTitle: { fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 20, color: colors.charcoal },
  rungBody: { fontFamily: fonts.body, fontSize: 14, lineHeight: 18, color: colors.muted },
  splitRow: { flexDirection: "row", justifyContent: "space-between", marginVertical: 18, paddingHorizontal: 30 },
  badge: { width: 64, height: 64, borderRadius: 32, borderWidth: 1, borderColor: colors.sageLight, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  sideCard: { borderRadius: radius.card, padding: 16, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.greyLight, ...cardShadow },
  sideCardDark: { backgroundColor: colors.sageDark, borderColor: colors.sageDark },
  sideLine: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, color: colors.muted },
  flipShadow: { position: "absolute", top: 8, left: 8, right: -8, bottom: -8, borderRadius: radius.card, backgroundColor: "rgba(196,217,198,0.5)" },
  flipCard: { minHeight: 170, borderRadius: radius.card, padding: 20, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.greyLight },
  flipBody: { fontFamily: fonts.headingItalic, fontSize: 26, lineHeight: 32, color: colors.charcoal },
  flipBodyDark: { fontFamily: fonts.body, fontSize: 18, lineHeight: 28, color: colors.cream },
  dots: { flexDirection: "row", justifyContent: "center", gap: 8, marginTop: 20 },
  pip: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.sageLight },
  pipOn: { width: 32, backgroundColor: colors.sageDark },
  quote: { fontFamily: fonts.headingItalic, fontSize: 28, lineHeight: 36, color: colors.charcoal, fontVariant: ["lining-nums"] },
  breath: { width: 200, height: 200, marginVertical: 20, alignItems: "center", justifyContent: "center" },
  breathWord: { fontFamily: fonts.headingItalic, fontSize: 24, color: colors.sageDark },
  breathCount: { fontFamily: fonts.bodyMedium, fontSize: 32, lineHeight: 40, color: colors.sageDark, fontVariant: ["lining-nums", "tabular-nums"] },
});
