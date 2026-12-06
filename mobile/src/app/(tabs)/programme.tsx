import { useEffect, useRef } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { Check, Lock, Play } from "lucide-react-native";
import Decor from "@/components/Decor";
import { useProgrammeGate } from "@/components/States";
import { Body, Dash, Eyebrow, Heading, ProgressBar, Small } from "@/components/ui";
import type { AppLessonSummary, AppModule } from "@/lib/api";
import { tap } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { useTourScroll, useTourTarget } from "@/lib/tour";
import { colors, fonts, gutter, radius } from "@/theme";

/* The whole programme as a path you walk: one stepping stone per lesson,
   winding gently down the screen, module by module. */

const ROW = 104;
const NODE = 64;
/* How far each stone sits from the left edge, repeating: a slow sway. */
const SWAY = [0, 30, 54, 30];
const nodeLeft = (i: number) => SWAY[i % SWAY.length];
const centre = (i: number) => ({ x: nodeLeft(i) + NODE / 2, y: i * ROW + NODE / 2 });

function Trail({ lessons }: { lessons: AppLessonSummary[] }) {
  const segments = lessons.slice(0, -1).map((lesson, i) => {
    const a = centre(i);
    const b = centre(i + 1);
    const mid = (a.y + b.y) / 2;
    return {
      d: `M ${a.x} ${a.y} C ${a.x} ${mid}, ${b.x} ${mid}, ${b.x} ${b.y}`,
      walked: lesson.status === "completed",
    };
  });
  return (
    <Svg
      pointerEvents="none"
      width={SWAY[2] + NODE}
      height={Math.max(0, (lessons.length - 1) * ROW + NODE)}
      style={StyleSheet.absoluteFill}
    >
      {segments.map((s, i) => (
        <Path
          key={i}
          d={s.d}
          stroke={s.walked ? colors.sage : colors.sageLight}
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray={s.walked ? undefined : "2 10"}
          fill="none"
        />
      ))}
    </Svg>
  );
}

function Stone({
  lesson,
  index,
  number,
  locked,
  current,
  onPress,
}: {
  lesson: AppLessonSummary;
  index: number;
  number: number;
  locked: boolean;
  current: boolean;
  onPress: () => void;
}) {
  const done = lesson.status === "completed";
  const tourRef = useTourTarget(current ? "programme.next" : `programme.lesson.${lesson.id}`);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: locked }}
      accessibilityLabel={`Lesson ${number}: ${lesson.title}. ${
        locked ? "Not part of your programme" : done ? "Completed" : current ? "Up next" : `About ${lesson.minutes} minutes`
      }`}
      disabled={locked}
      onPress={() => {
        tap();
        onPress();
      }}
      ref={tourRef}
      collapsable={false}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.75 }]}
    >
      <View style={{ width: SWAY[2] + NODE }}>
        <View style={{ marginLeft: nodeLeft(index) }}>
          {current && <View style={styles.halo} />}
          <View
            style={[
              styles.node,
              done && styles.nodeDone,
              current && styles.nodeCurrent,
              locked && styles.nodeLocked,
            ]}
          >
            {locked ? (
              <Lock size={22} color={colors.greyMid} strokeWidth={2} />
            ) : done ? (
              <Check size={26} color={colors.cream} strokeWidth={2.5} />
            ) : current ? (
              <Play size={24} color={colors.cream} strokeWidth={2} fill={colors.cream} style={{ marginLeft: 3 }} />
            ) : (
              <Text allowFontScaling={false} style={styles.nodeNumber}>
                {number}
              </Text>
            )}
          </View>
        </View>
      </View>
      <View style={styles.rowText}>
        {current && (
          <View style={styles.tag}>
            <Text maxFontSizeMultiplier={1.2} style={styles.tagText}>
              {lesson.status === "in_progress" ? "Continue" : "Up next"}
            </Text>
          </View>
        )}
        <Text numberOfLines={2} style={[styles.title, locked && { color: colors.muted }]}>
          {lesson.title}
        </Text>
        <Small numberOfLines={1}>{done ? "Completed" : `About ${lesson.minutes} min`}</Small>
      </View>
    </Pressable>
  );
}

function ModuleSection({
  module,
  nextLessonId,
  onOpen,
}: {
  module: AppModule;
  nextLessonId: string | null;
  onOpen: (lessonId: string) => void;
}) {
  const done = module.lessons.filter((l) => l.status === "completed").length;
  return (
    <View style={{ gap: 24 }}>
      <View style={[styles.header, module.locked && { backgroundColor: colors.white }]}>
        <Dash />
        <Eyebrow>{module.label}</Eyebrow>
        <Heading size={30}>{module.title}</Heading>
        {module.essence ? <Body>{module.essence}</Body> : null}
        {module.locked ? (
          <View style={styles.lockedLine}>
            <Lock size={16} color={colors.muted} strokeWidth={2} />
            <Small>This module is not part of your programme.</Small>
          </View>
        ) : (
          <View style={{ gap: 8, marginTop: 4 }}>
            <ProgressBar value={module.lessons.length ? done / module.lessons.length : 0} />
            <Small>
              {done} of {module.lessons.length} lessons complete
            </Small>
          </View>
        )}
      </View>
      <View style={{ paddingHorizontal: 8 }}>
        <Trail lessons={module.lessons} />
        {module.lessons.map((lesson, i) => (
          <Stone
            key={lesson.id}
            lesson={lesson}
            index={i}
            number={i + 1}
            locked={module.locked}
            current={lesson.id === nextLessonId}
            onPress={() => onOpen(lesson.id)}
          />
        ))}
      </View>
    </View>
  );
}

export default function Programme() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ module?: string }>();
  const { home, loadingHome, refreshHome } = useSession();
  const gate = useProgrammeGate();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const offsets = useRef(new Map<string, number>());
  const tourScroll = useTourScroll("programme", scroll);

  // Arriving from a module card on Home: bring that module to the top.
  useEffect(() => {
    if (!params.module) return;
    const timer = setTimeout(() => {
      const y = offsets.current.get(params.module!);
      if (y != null) scroll.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
    }, 250);
    return () => clearTimeout(timer);
  }, [params.module]);

  if (gate || !home?.course) return gate;
  const course = home.course;

  return (
    <ScrollView
      {...tourScroll}
      style={{ flex: 1, backgroundColor: colors.cream }}
      contentContainerStyle={{ paddingBottom: 48 }}
      refreshControl={<RefreshControl refreshing={loadingHome} onRefresh={() => void refreshHome()} tintColor={colors.sageDark} />}
    >
      <View style={[styles.band, { paddingTop: insets.top + 28 }]}>
        <Decor />
        <Eyebrow>Your path</Eyebrow>
        <Heading size={42} style={{ textAlign: "center" }}>
          {course.title}
        </Heading>
        <Body style={{ textAlign: "center", maxWidth: 320 }}>
          One step at a time, in whatever order feels right for you both.
        </Body>
      </View>

      <View style={{ paddingHorizontal: gutter, paddingTop: 28, gap: 44 }}>
        {course.modules.map((m) => (
          <View key={m.id} onLayout={(e) => offsets.current.set(m.id, e.nativeEvent.layout.y + 200)}>
            <ModuleSection
              module={m}
              nextLessonId={course.nextLessonId}
              onOpen={(lessonId) => router.push(`/lesson/${lessonId}`)}
            />
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  band: {
    backgroundColor: colors.sagePale,
    paddingHorizontal: gutter,
    paddingBottom: 36,
    alignItems: "center",
    gap: 10,
    overflow: "hidden",
  },
  header: {
    backgroundColor: colors.sagePale,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: "rgba(196,217,198,0.5)",
    padding: 22,
    gap: 8,
  },
  lockedLine: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  row: { height: ROW, flexDirection: "row", alignItems: "flex-start", gap: 16 },
  rowText: { flex: 1, minHeight: NODE, justifyContent: "center", gap: 3 },
  node: {
    width: NODE,
    height: NODE,
    borderRadius: NODE / 2,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.sageLight,
    alignItems: "center",
    justifyContent: "center",
  },
  nodeDone: { backgroundColor: colors.sage, borderColor: colors.sage },
  nodeCurrent: { backgroundColor: colors.sageDark, borderColor: colors.sageDark },
  nodeLocked: { backgroundColor: colors.cream, borderColor: colors.greyLight },
  /* DM Sans, not the serif: Cormorant's old-style figures sit at different
     heights (1 small, 3/4/5 dropping below the line), so the numbers looked
     randomly placed. DM Sans digits are lining and tabular; a line height
     equal to the cap box keeps each one in the optical centre. */
  nodeNumber: {
    fontFamily: fonts.bodyMedium,
    fontSize: 22,
    lineHeight: 26,
    textAlign: "center",
    fontVariant: ["lining-nums", "tabular-nums"],
    includeFontPadding: false,
    color: colors.sageDark,
  },
  halo: {
    position: "absolute",
    left: -8,
    top: -8,
    width: NODE + 16,
    height: NODE + 16,
    borderRadius: (NODE + 16) / 2,
    backgroundColor: colors.sageLight,
    opacity: 0.6,
  },
  tag: {
    alignSelf: "flex-start",
    backgroundColor: colors.sageDark,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 2,
  },
  tagText: { fontFamily: fonts.bodyMedium, fontSize: 12, letterSpacing: 0.6, color: colors.cream },
  title: { fontFamily: fonts.bodyMedium, fontSize: 17, lineHeight: 23, color: colors.charcoal },
});
