import { StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { Easing, FadeIn, FadeInDown, ReduceMotion } from "react-native-reanimated";
import Breathing from "@/components/Breathing";
import { Leaf } from "@/components/Logo";
import { Body, Button, Eyebrow, Heading } from "@/components/ui";
import { useSession } from "@/lib/session";
import { colors, gutter, motion } from "@/theme";

/* The moment after the agreement is accepted: a breath, then the first
   lesson. */

const rise = (delay: number) =>
  FadeInDown.duration(motion.duration)
    .delay(delay)
    .easing(Easing.bezier(...motion.ease))
    .withInitialValues({ opacity: 0, transform: [{ translateY: motion.rise }] })
    .reduceMotion(ReduceMotion.System);

export default function Ready() {
  const insets = useSafeAreaInsets();
  const { home } = useSession();
  const next = home?.course?.nextLessonId ?? null;
  const started = (home?.course?.completedLessons ?? 0) > 0;

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
      <View style={styles.middle}>
        <Breathing size={264} onDark>
          <Animated.View entering={FadeIn.duration(motion.duration).delay(200).reduceMotion(ReduceMotion.System)}>
            <Leaf height={100} fill={colors.sageLight} vein={colors.sageDark} />
          </Animated.View>
        </Breathing>
        <Animated.View entering={rise(300)} style={{ gap: 12, alignItems: "center" }}>
          <Eyebrow onDark>Thank You</Eyebrow>
          <Heading size={44} style={styles.title}>
            You Are Ready to Begin
          </Heading>
        </Animated.View>
        <Animated.View entering={rise(500)}>
          <Body style={styles.body}>
            Your agreement is saved. Your programme is waiting for you, and there is no pressure to
            rush. Start whenever it feels right.
          </Body>
        </Animated.View>
      </View>
      <Animated.View entering={rise(700)} style={styles.actions}>
        {next && (
          <Button
            label={started ? "Continue Your Programme" : "Start Your First Lesson"}
            variant="onDark"
            onPress={() => {
              router.replace("/");
              router.push({ pathname: "/lesson/[id]", params: { id: next } });
            }}
          />
        )}
        <Button
          label="Look Around First"
          variant="quiet"
          arrow={false}
          onPress={() => router.replace("/")}
          style={styles.quiet}
          labelColor={colors.cream}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.sageDark },
  middle: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: gutter + 8, gap: 24 },
  title: { textAlign: "center", color: colors.cream },
  body: { textAlign: "center", color: colors.sageLight, fontSize: 17, lineHeight: 28 },
  actions: { paddingHorizontal: gutter, gap: 4 },
  quiet: { backgroundColor: "transparent" },
});
