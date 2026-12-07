import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { Easing, FadeIn, FadeInDown, ReduceMotion } from "react-native-reanimated";
import { ArrowLeft, Lightbulb, NotebookPen, X } from "lucide-react-native";
import { Block, stepLabel } from "@/components/blocks/Blocks";
import Decor from "@/components/Decor";
import { Leaf } from "@/components/Logo";
import SaveOffline from "@/components/SaveOffline";
import { Loading } from "@/components/States";
import { Body, Button, Card, Eyebrow, Heading, Small } from "@/components/ui";
import { ApiError, friendlyError, getLesson, saveProgress, type AppLesson } from "@/lib/api";
import { done, tap } from "@/lib/haptics";
import { isDownloaded, queueCompletion, removeDownload, savedLesson, withSavedMedia } from "@/lib/offline";
import { writeAbout } from "@/lib/reflections/handoff";
import { useSession } from "@/lib/session";
import { colors, gutter, motion, radius, touch } from "@/theme";

/* A lesson, one step at a time. A segmented bar across the top shows how
   far through you are; one large button at the bottom moves you on. The
   last step is the "Well done" screen, which marks the lesson complete. */

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { markCompleted, home } = useSession();

  const [data, setData] = useState<AppLesson | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [offline, setOffline] = useState(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scrollY = useRef(0);
  const topBar = useRef(0);

  useEffect(() => {
    let live = true;
    setData(null);
    setError(null);
    setStep(0);
    setOffline(false);
    getLesson(id)
      .then((lesson) => live && setData(withSavedMedia(lesson)))
      .catch(async (e) => {
        // Access has ended: the saved copy goes too.
        if (e instanceof ApiError && e.status === 403 && isDownloaded(id)) await removeDownload(id);
        // No connection: open the copy saved for offline, if there is one.
        if (e instanceof ApiError && e.code === "offline") {
          const saved = await savedLesson(id);
          if (saved && live) {
            setOffline(true);
            setData(saved);
            return;
          }
        }
        if (live) setError(e);
      });
    return () => {
      live = false;
    };
  }, [id]);

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  if (error) {
    const locked = error instanceof ApiError && error.status === 403;
    return (
      <View style={[styles.fill, styles.centre, { paddingTop: insets.top }]}>
        <Card style={{ gap: 16, alignItems: "center", maxWidth: 440 }}>
          <Heading size={30} style={{ textAlign: "center" }}>
            {locked ? "This lesson is not part of your programme" : "We could not open this lesson"}
          </Heading>
          <Body style={{ textAlign: "center" }}>
            {locked ? "The lessons in your programme are all on your path." : friendlyError(error)}
          </Body>
          <Button label="Back to your path" variant="secondary" arrow={false} onPress={close} />
        </Card>
      </View>
    );
  }
  if (!data) return <Loading />;

  const blocks = data.lesson.blocks;
  const total = blocks.length + 1; // the finish screen is the last step
  const atFinish = step >= blocks.length;
  const block = atFinish ? null : blocks[step];
  const wasCompleted = data.status === "completed";

  function go(to: number) {
    tap();
    setStep(Math.max(0, Math.min(total - 1, to)));
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  async function finish() {
    if (!data) return;
    setSaving(true);
    try {
      if (!wasCompleted) {
        try {
          await saveProgress({ courseId: data.courseId, lessonId: data.lesson.id, completed: true });
        } catch (e) {
          // Offline: remember it and send it once the phone is back online.
          if (!(e instanceof ApiError && e.code === "offline")) throw e;
          await queueCompletion(data.courseId, data.lesson.id);
        }
        markCompleted(data.lesson.id);
        done();
      }
      if (data.nextLessonId && (!offline || isDownloaded(data.nextLessonId))) router.replace(`/lesson/${data.nextLessonId}`);
      else close();
    } catch (e) {
      setError(e);
    } finally {
      setSaving(false);
    }
  }

  /* Write about this lesson in Our journey (where Reflections can then
     help them say more). Optional: a scene's own prompt. */
  function writeInJourney(prompt?: string) {
    if (!data) return;
    writeAbout(prompt ?? `What has stayed with me from "${data.lesson.title}"?`);
    router.navigate("/journey");
  }

  /* Take a closer look: the lesson's ideas explained in more depth. */
  function closerLook() {
    if (!data) return;
    tap();
    router.push({ pathname: "/closer-look", params: { lessonId: data.lesson.id, courseId: data.courseId } });
  }

  const enter = FadeInDown.duration(motion.duration)
    .easing(Easing.bezier(...motion.ease))
    .withInitialValues({ opacity: 0, transform: [{ translateY: motion.rise }] })
    .reduceMotion(ReduceMotion.System);

  return (
    <View style={styles.fill}>
      {/* Top: close, and how far through */}
      <View
        style={[styles.top, { paddingTop: insets.top + 6 }]}
        onLayout={(e) => {
          topBar.current = e.nativeEvent.layout.y + e.nativeEvent.layout.height;
        }}
      >
        <Pressable accessibilityRole="button" accessibilityLabel="Close lesson" onPress={close} style={styles.round}>
          <X size={22} color={colors.charcoal} strokeWidth={2} />
        </Pressable>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={`Step ${step + 1} of ${total}`}
          accessibilityValue={{ min: 1, max: total, now: step + 1 }}
          style={styles.segments}
        >
          {Array.from({ length: total }, (_, i) => (
            <View key={i} style={[styles.segment, i <= step && { backgroundColor: colors.sageDark }]} />
          ))}
        </View>
        {!offline && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Take a closer look"
            accessibilityHint="Ask about the ideas in this lesson"
            onPress={closerLook}
            style={[styles.round, styles.closer]}
          >
            <Lightbulb size={20} color={colors.sageDark} strokeWidth={2} />
          </Pressable>
        )}
      </View>

      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: gutter, paddingTop: 12, paddingBottom: 32, flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        onScroll={(e) => {
          scrollY.current = e.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={64}
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
      >
        {step === 0 && (
          <Animated.View entering={FadeIn.duration(600).reduceMotion(ReduceMotion.System)} style={styles.titleBlock}>
            <Eyebrow>
              {data.module.label} · {data.module.title}
            </Eyebrow>
            <Heading size={38}>{data.lesson.title}</Heading>
            <Small>
              About {data.lesson.minutes} minutes{wasCompleted ? " · Completed" : ""}
              {offline ? " · Offline copy" : ""}
            </Small>
            {!offline && (
              <SaveOffline
                lessonId={data.lesson.id}
                hasMedia={data.lesson.blocks.some((b) => (b.kind === "video" || b.kind === "audio") && b.streamUrl)}
              />
            )}
            {offline && (
              <Small>You are offline. Exercises open again once you are back online.</Small>
            )}
          </Animated.View>
        )}

        {block ? (
          <Animated.View key={step} entering={enter} style={{ gap: 14 }}>
            <Eyebrow>{stepLabel(block, step)}</Eyebrow>
            <Block
              block={block}
              courseId={data.courseId}
              lessonId={data.lesson.id}
              startAt={data.videoPositionSeconds}
              exercises={data.exercises}
              partnerName={data.partnerName}
              viewerName={home?.member.displayName ?? ""}
              onReflect={(prompt) => writeInJourney(prompt)}
              onPlay={(windowY) => {
                // Slide the playing video up under the top bar, so its
                // graphics sit in view beneath it.
                const y = scrollY.current + windowY - topBar.current - 12;
                if (y > 8) scroll.current?.scrollTo({ y, animated: true });
              }}
              onExerciseChange={(exerciseId, state) =>
                setData((current) =>
                  current ? { ...current, exercises: { ...current.exercises, [exerciseId]: state } } : current
                )
              }
            />
          </Animated.View>
        ) : (
          <Animated.View key="finish" entering={enter} style={styles.finish}>
            <View style={styles.finishBand}>
              <Decor onDark />
              <Leaf height={72} fill={colors.sageLight} vein={colors.sageDark} />
              <Heading size={40} style={{ color: colors.cream, textAlign: "center" }}>
                {data.finish.heading}
              </Heading>
              <Body style={{ color: colors.sagePale, textAlign: "center" }}>{data.finish.message}</Body>
            </View>
            <Button
              label="Write in Our journey"
              variant="secondary"
              icon={NotebookPen}
              style={{ marginTop: 16 }}
              onPress={() => writeInJourney()}
            />
            {!offline && (
              <Button label="Take a closer look" variant="quiet" icon={Lightbulb} onPress={closerLook} />
            )}
          </Animated.View>
        )}
      </ScrollView>

      {/* Bottom: back, and the one button that moves you on */}
      <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        {step > 0 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous step"
            onPress={() => go(step - 1)}
            style={[styles.round, styles.back]}
          >
            <ArrowLeft size={22} color={colors.sageDark} strokeWidth={2} />
          </Pressable>
        )}
        {atFinish ? (
          <Button
            label={finishLabel(data, wasCompleted)}
            onPress={() => void finish()}
            loading={saving}
            style={{ flex: 1 }}
          />
        ) : (
          <Button label="Continue" onPress={() => go(step + 1)} style={{ flex: 1 }} />
        )}
      </View>
    </View>
  );
}

/* The website's wording for the last button, unless it is too long to sit
   on one line beside the back button on a phone. */
function finishLabel(data: AppLesson, wasCompleted: boolean): string {
  if (!data.nextLessonId) return wasCompleted ? "Back to your path" : "Complete the lesson";
  const label = wasCompleted ? data.finish.returnButton : data.finish.firstButton;
  if (label.length <= 22) return label;
  return wasCompleted ? "Continue" : "Complete and continue";
}

const styles = StyleSheet.create({
  closer: { backgroundColor: colors.sagePale },
  fill: { flex: 1, backgroundColor: colors.cream },
  centre: { alignItems: "center", justifyContent: "center", padding: gutter },
  top: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 12, paddingBottom: 8 },
  round: { width: touch, height: touch, borderRadius: touch / 2, alignItems: "center", justifyContent: "center" },
  segments: { flex: 1, flexDirection: "row", gap: 4, marginRight: 12 },
  segment: { flex: 1, height: 6, borderRadius: radius.pill, backgroundColor: colors.greyLight },
  titleBlock: { gap: 10, marginBottom: 28 },
  finish: { flex: 1, justifyContent: "center" },
  finishBand: {
    backgroundColor: colors.sageDark,
    borderRadius: radius.sheet,
    paddingHorizontal: 28,
    paddingVertical: 48,
    alignItems: "center",
    gap: 18,
    overflow: "hidden",
  },
  bottom: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: gutter,
    paddingTop: 12,
    backgroundColor: colors.cream,
    borderTopWidth: 1,
    borderTopColor: colors.greyLight,
  },
  back: { width: 56, height: 56, borderRadius: 28, borderWidth: 1, borderColor: colors.greyLight, backgroundColor: colors.white },
});
