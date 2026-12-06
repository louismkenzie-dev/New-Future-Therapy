import { useCallback, useEffect, useRef, useState } from "react";
import { type NativeScrollEvent, type NativeSyntheticEvent, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { Bell, Check, ChevronLeft, ChevronRight, Clock, Lock, Wind } from "lucide-react-native";
import Decor from "@/components/Decor";
import Logo from "@/components/Logo";
import ProgressRing from "@/components/ProgressRing";
import { useProgrammeGate } from "@/components/States";
import { Body, Button, Card, Dash, Eyebrow, Heading, ProgressBar, Reveal, Small } from "@/components/ui";
import { tap } from "@/lib/haptics";
import { loadReminders, saveReminders, supported as remindersSupported } from "@/lib/reminders";
import { useSession } from "@/lib/session";
import { useTourScroll, useTourTarget } from "@/lib/tour";
import { cardShadow, colors, fonts, gutter, heroShadow, radius } from "@/theme";

export default function Home() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { home, loadingHome, refreshHome } = useSession();
  const gate = useProgrammeGate();
  const [offerReminders, setOfferReminders] = useState(false);
  const rail = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [railIndex, setRailIndex] = useState(0);
  const completed = home?.course?.completedLessons ?? 0;
  const tourScroll = useTourScroll("index");
  const nextRef = useTourTarget("home.next");
  const progressRef = useTourTarget("home.progress");
  const calmRef = useTourTarget("home.calm");

  // After the first lesson, offer gentle reminders once.
  useEffect(() => {
    if (!remindersSupported || completed < 1) return;
    void loadReminders().then((r) => setOfferReminders(!r.offered && !r.weekly.on && !r.evening.on));
  }, [completed]);

  async function dismissOffer() {
    setOfferReminders(false);
    await saveReminders({ ...(await loadReminders()), offered: true });
  }

  // Progress may have changed on the website or in a lesson.
  useFocusEffect(
    useCallback(() => {
      void refreshHome();
    }, [refreshHome])
  );

  if (gate || !home?.course) return gate;
  const course = home.course;
  const firstName = home.member.displayName.trim().split(" ")[0];
  const all = course.modules.flatMap((m) => m.lessons.map((lesson) => ({ lesson, module: m })));
  const next = all.find((x) => x.lesson.id === course.nextLessonId);
  const started = course.completedLessons > 0 || all.some((x) => x.lesson.status === "in_progress");
  const finished = !next && course.completedLessons > 0;

  return (
    <ScrollView
      {...tourScroll}
      style={{ flex: 1, backgroundColor: colors.cream }}
      contentContainerStyle={{ paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={loadingHome} onRefresh={() => void refreshHome()} tintColor={colors.sageDark} />}
    >
      {/* Header band: eyebrow, serif title, lede */}
      <View style={[styles.band, { paddingTop: insets.top + 20 }]}>
        <Decor />
        <Logo scale={0.8} />
        <Reveal style={{ alignItems: "center", gap: 10, marginTop: 28 }}>
          <Eyebrow>Member home</Eyebrow>
          <Heading size={42} style={{ textAlign: "center" }}>
            {started ? `Welcome back${firstName ? `, ${firstName}` : ""}` : `Welcome${firstName ? `, ${firstName}` : ""}`}
          </Heading>
          <Body style={{ textAlign: "center", maxWidth: 320 }}>
            {finished
              ? "You have completed the programme. Everything stays here for you to return to."
              : started
                ? "Pick up wherever feels right. There is no pace to keep."
                : "Your programme is ready whenever you are. Begin gently."}
          </Body>
        </Reveal>
      </View>

      {/* Continue: the one thing to do next */}
      {next && (
        <Reveal delay={120} style={styles.heroWrap}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${started ? "Continue" : "Begin"}: ${next.lesson.title}`}
            onPress={() => {
              tap();
              router.push(`/lesson/${next.lesson.id}`);
            }}
            style={styles.hero}
          >
            {next.lesson.thumbnail ? (
              <Image source={next.lesson.thumbnail} style={styles.heroImage} contentFit="cover" transition={500} />
            ) : (
              <View style={[styles.heroImage, { backgroundColor: colors.sageDark, overflow: "hidden" }]}>
                <Decor onDark />
              </View>
            )}
            <View ref={nextRef} collapsable={false} style={styles.heroBody}>
              <Eyebrow>{started ? "Continue where you left off" : "Begin here"}</Eyebrow>
              <Small>
                {next.module.label} · {next.module.title}
              </Small>
              <Heading size={32}>{next.lesson.title}</Heading>
              <View style={styles.meta}>
                <Clock size={16} color={colors.muted} strokeWidth={2} />
                <Small>About {next.lesson.minutes} minutes</Small>
              </View>
              <Button
                label={started ? "Continue" : "Begin the programme"}
                onPress={() => router.push(`/lesson/${next.lesson.id}`)}
                style={{ marginTop: 8 }}
              />
            </View>
          </Pressable>
        </Reveal>
      )}

      {/* Progress */}
      <Reveal delay={220} style={{ paddingHorizontal: gutter, marginTop: 16 }}>
        <View ref={progressRef} collapsable={false}>
        <Card style={styles.progress}>
          <ProgressRing value={course.totalLessons ? course.completedLessons / course.totalLessons : 0} />
          <View style={{ flex: 1, gap: 4 }}>
            <Eyebrow>Your progress</Eyebrow>
            <Text style={styles.progressText}>
              {course.completedLessons} of {course.totalLessons} lessons complete
            </Text>
            <Small>Every step counts, however small.</Small>
          </View>
        </Card>
        </View>
      </Reveal>

      {offerReminders && (
        <Reveal delay={260} style={{ paddingHorizontal: gutter, marginTop: 16 }}>
          <Card tinted style={{ gap: 12 }}>
            <Bell size={24} color={colors.sageDark} strokeWidth={2} />
            <Heading size={26}>Would a gentle reminder help?</Heading>
            <Body>
              A weekly nudge towards your next lesson, and an evening check-in if you would like one. You choose
              the day and time, and you can turn them off at any time.
            </Body>
            <Button label="Choose reminders" onPress={() => {
              void dismissOffer();
              router.push("/reminders");
            }} />
            <Button label="Not now" variant="quiet" arrow={false} onPress={() => void dismissOffer()} />
          </Card>
        </Reveal>
      )}

      {/* A calmer moment, always one tap away */}
      <Reveal delay={280} style={{ paddingHorizontal: gutter, marginTop: 16 }}>
        <Pressable
          ref={calmRef}
          collapsable={false}
          accessibilityRole="button"
          accessibilityLabel="A calmer moment. Pause, breathe and find your way back."
          onPress={() => {
            tap();
            router.push("/calm");
          }}
          style={({ pressed }) => [styles.calm, pressed && { backgroundColor: colors.charcoal }]}
        >
          <Wind size={24} color={colors.sageLight} strokeWidth={2} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.calmTitle}>A calmer moment</Text>
            <Small style={{ color: colors.sagePale }}>Pause, breathe and find your way back.</Small>
          </View>
        </Pressable>
      </Reveal>

      {/* Modules, side by side */}
      <View style={{ marginTop: 36 }}>
        <View style={{ paddingHorizontal: gutter, gap: 10 }}>
          <Dash />
          <View style={styles.railHead}>
            <View style={{ flex: 1, gap: 2 }}>
              <Heading size={32}>Your modules</Heading>
              <Small>
                {`${railIndex + 1} of ${course.modules.length}. Swipe to see them all.`}
              </Small>
            </View>
            <RailArrow
              direction="previous"
              disabled={railIndex === 0}
              onPress={() => rail.current?.scrollTo({ x: Math.max(0, railIndex - 1) * RAIL_STEP, animated: true })}
            />
            <RailArrow
              direction="next"
              disabled={railIndex >= course.modules.length - 1}
              onPress={() =>
                rail.current?.scrollTo({ x: Math.min(course.modules.length - 1, railIndex + 1) * RAIL_STEP, animated: true })
              }
            />
          </View>
        </View>
        <ScrollView
          ref={rail}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={RAIL_STEP}
          decelerationRate="fast"
          scrollEventThrottle={32}
          onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
            const i = Math.round(e.nativeEvent.contentOffset.x / RAIL_STEP);
            const clamped = Math.max(0, Math.min(course.modules.length - 1, i));
            if (clamped !== railIndex) setRailIndex(clamped);
          }}
          contentContainerStyle={styles.rail}
        >
          {course.modules.map((m) => {
            const done = m.lessons.filter((l) => l.status === "completed").length;
            const complete = done === m.lessons.length;
            return (
              <Pressable
                key={m.id}
                accessibilityRole="button"
                accessibilityLabel={`${m.label}: ${m.title}. ${m.locked ? "Not part of your programme" : `${done} of ${m.lessons.length} lessons complete`}`}
                onPress={() => {
                  tap();
                  router.push({ pathname: "/programme", params: { module: m.id } });
                }}
                style={({ pressed }) => [styles.module, pressed && { borderColor: colors.sageLight }]}
              >
                <View style={styles.moduleTop}>
                  <Eyebrow>{m.label}</Eyebrow>
                  {m.locked ? (
                    <Lock size={18} color={colors.muted} strokeWidth={2} />
                  ) : complete ? (
                    <View style={styles.tick}>
                      <Check size={14} color={colors.cream} strokeWidth={3} />
                    </View>
                  ) : null}
                </View>
                <Heading size={26} numberOfLines={3} style={{ flex: 1 }}>
                  {m.title}
                </Heading>
                <View style={{ gap: 8 }}>
                  <ProgressBar value={m.lessons.length ? done / m.lessons.length : 0} />
                  <Small>
                    {m.locked ? "Not part of your programme" : `${done} of ${m.lessons.length} lessons`}
                  </Small>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
        <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {course.modules.map((m, i) => (
            <View key={m.id} style={[styles.dot, i === railIndex && styles.dotOn]} />
          ))}
        </View>
      </View>

      <Small style={styles.foot}>Growth begins with understanding.</Small>
    </ScrollView>
  );
}

/* One card (240) plus the gap (12). */
const RAIL_STEP = 252;

/* Arrow buttons beside "Your modules", so it is obvious the cards scroll
   sideways. 44px targets; dimmed at either end. */
function RailArrow({ direction, disabled, onPress }: { direction: "previous" | "next"; disabled: boolean; onPress: () => void }) {
  const Icon = direction === "next" ? ChevronRight : ChevronLeft;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={direction === "next" ? "Next module" : "Previous module"}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [styles.arrow, disabled && { opacity: 0.35 }, pressed && { borderColor: colors.sage }]}
    >
      <Icon size={22} color={colors.sageDark} strokeWidth={2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  railHead: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  arrow: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.greyLight,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  dots: { flexDirection: "row", justifyContent: "center", gap: 8, marginTop: 10 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.sageLight },
  dotOn: { width: 22, backgroundColor: colors.sageDark },
  band: {
    backgroundColor: colors.sagePale,
    paddingHorizontal: gutter,
    paddingBottom: 72,
    alignItems: "center",
    overflow: "hidden",
  },
  heroWrap: { paddingHorizontal: gutter, marginTop: -44 },
  hero: { backgroundColor: colors.white, borderRadius: radius.card, borderWidth: 1, borderColor: colors.greyLight, ...heroShadow },
  heroImage: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderTopLeftRadius: radius.card - 1,
    borderTopRightRadius: radius.card - 1,
    backgroundColor: colors.sagePale,
  },
  heroBody: { padding: 22, gap: 8 },
  meta: { flexDirection: "row", alignItems: "center", gap: 6 },
  progress: { flexDirection: "row", alignItems: "center", gap: 18, padding: 20 },
  progressText: { fontFamily: fonts.bodyMedium, fontSize: 17, lineHeight: 24, color: colors.charcoal },
  rail: { paddingHorizontal: gutter, paddingTop: 18, paddingBottom: 8, gap: 12 },
  module: {
    width: 240,
    height: 230,
    backgroundColor: colors.white,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.greyLight,
    padding: 20,
    gap: 12,
    ...cardShadow,
  },
  moduleTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 24 },
  tick: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.sageDark,
    alignItems: "center",
    justifyContent: "center",
  },
  calm: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 18,
    minHeight: 72,
    borderRadius: radius.card,
    backgroundColor: colors.sageDark,
  },
  calmTitle: { fontFamily: fonts.bodyMedium, fontSize: 17, color: colors.cream },
  foot: { textAlign: "center", marginTop: 36, fontFamily: fonts.headingItalic, fontSize: 20, lineHeight: 26, color: colors.sageDark },
});
