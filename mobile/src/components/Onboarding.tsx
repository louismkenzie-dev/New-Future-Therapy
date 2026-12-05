import { useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { Easing, FadeIn, FadeInDown, ReduceMotion } from "react-native-reanimated";
import {
  BookOpen,
  Check,
  ChevronLeft,
  HeartHandshake,
  Lock,
  PenLine,
  Play,
  Sprout,
  Timer,
  Users,
  type LucideIcon,
} from "lucide-react-native";
import Breathing from "@/components/Breathing";
import { Leaf } from "@/components/Logo";
import { Body, Button, Eyebrow, Heading } from "@/components/ui";
import { tap } from "@/lib/haptics";
import { intro } from "@/lib/intro";
import { useSession } from "@/lib/session";
import { colors, fonts, gutter, motion, radius, touch } from "@/theme";

/* The first run. A member who has not yet accepted the Participation
   Agreement meets the programme here, a page at a time, and the last page
   leads into the agreement itself. Nothing here sells anything. */

const rise = (delay: number) =>
  FadeInDown.duration(motion.duration)
    .delay(delay)
    .easing(Easing.bezier(...motion.ease))
    .withInitialValues({ opacity: 0, transform: [{ translateY: motion.rise }] })
    .reduceMotion(ReduceMotion.System);

const fade = (delay: number) =>
  FadeIn.duration(motion.duration).delay(delay).reduceMotion(ReduceMotion.System);

function Chip({ icon: Icon, label, delay }: { icon: LucideIcon; label: string; delay: number }) {
  return (
    <Animated.View entering={rise(delay)} style={styles.chip}>
      <View style={styles.chipIcon}>
        <Icon size={20} color={colors.sageDark} strokeWidth={2} />
      </View>
      <Text style={styles.chipLabel}>{label}</Text>
    </Animated.View>
  );
}

/* Step pictures. Each is a small scene drawn from the design system's own
   shapes: circles, the leaf, lucide icons. */

export function WelcomeArt() {
  return (
    <Breathing size={248}>
      <Animated.View entering={fade(300)}>
        <Leaf height={92} fill={colors.sageDark} vein={colors.cream} />
      </Animated.View>
    </Breathing>
  );
}

export function StepsArt() {
  const stones: { icon: LucideIcon; label: string; shift: number }[] = [
    { icon: Play, label: "Watch", shift: -64 },
    { icon: BookOpen, label: "Read", shift: 48 },
    { icon: PenLine, label: "Reflect", shift: -24 },
  ];
  return (
    <View style={{ gap: 14, alignItems: "center" }}>
      {stones.map((s, i) => (
        <Animated.View key={s.label} entering={rise(200 + i * 220)} style={[styles.stoneRow, { transform: [{ translateX: s.shift }] }]}>
          <View style={[styles.stone, i === 0 && { backgroundColor: colors.sageDark, borderColor: colors.sageDark }]}>
            <s.icon size={24} color={i === 0 ? colors.cream : colors.sageDark} strokeWidth={2} />
          </View>
          <Text style={styles.stoneLabel}>{s.label}</Text>
        </Animated.View>
      ))}
    </View>
  );
}

export function TogetherArt() {
  return (
    <View style={styles.venn}>
      <Animated.View entering={fade(200)} style={[styles.vennCircle, { left: 0, backgroundColor: "rgba(196,217,198,0.55)" }]}>
        <Lock size={22} color={colors.sageDark} strokeWidth={2} style={{ marginRight: 44 }} />
      </Animated.View>
      <Animated.View entering={fade(500)} style={[styles.vennCircle, { right: 0, backgroundColor: "rgba(107,140,111,0.28)" }]}>
        <Lock size={22} color={colors.sageDark} strokeWidth={2} style={{ marginLeft: 44 }} />
      </Animated.View>
      <Animated.View entering={rise(800)} style={styles.vennHeart}>
        <Users size={22} color={colors.cream} strokeWidth={2} />
      </Animated.View>
    </View>
  );
}

export function PaceArt() {
  return (
    <View style={{ gap: 12, alignSelf: "stretch" }}>
      <Chip icon={Timer} label="Lessons of a few minutes each" delay={200} />
      <Chip icon={Sprout} label="Pause and return whenever you like" delay={400} />
      <Chip icon={Lock} label="Your reflections stay private until you share them" delay={600} />
    </View>
  );
}

function AgreementArt() {
  return (
    <Breathing size={150}>
      <Animated.View entering={fade(300)}>
        <HeartHandshake size={44} color={colors.sageDark} strokeWidth={1.5} />
      </Animated.View>
    </Breathing>
  );
}

export interface Step {
  eyebrow: string;
  title: string;
  body: string;
  art: () => ReactNode;
  points?: string[];
}

export default function Onboarding() {
  const { home, signOut } = useSession();
  const firstName = (home?.member.displayName ?? "").trim().split(/\s+/)[0];

  const steps: Step[] = [
    {
      eyebrow: "Welcome",
      title: firstName ? `We Are Glad You Are Here, ${firstName}` : "We Are Glad You Are Here",
      body: "Growth begins with understanding. This is a calm space to explore your relationship with compassion, curiosity and connection.",
      art: WelcomeArt,
    },
    {
      eyebrow: "How It Works",
      title: "One Small Step at a Time",
      body: "Each lesson is a short path of steps: something to watch, something to read, and something to reflect on. You only ever see one at a time.",
      art: StepsArt,
    },
    {
      eyebrow: "Yours and Shared",
      title: "Your Own Space, and a Space Together",
      body: "Each partner has a separate account. What you write stays private to you, unless you choose to share it. Whoever you are and however you love, you are welcome here.",
      art: TogetherArt,
    },
    {
      eyebrow: "No Pressure",
      title: "Move at a Pace That Feels Right",
      body: "There are no streaks to keep and no deadlines to meet. Take a breath, go gently, and come back whenever you are ready.",
      art: PaceArt,
    },
    {
      eyebrow: "One Last Step",
      title: "Our Participation Agreement",
      body: "Before you begin, every partner reads and accepts our agreement in their own account. It takes a few minutes.",
      art: AgreementArt,
      points: [
        "This is an educational programme, not counselling",
        "You decide what you share",
        "We ask everyone to take part with respect",
      ],
    },
  ];

  return (
    <StepPager
      steps={intro.seen ? [steps[0], steps[steps.length - 1]] : steps}
      actions={({ last, step, next }) =>
        last ? (
          <>
            <Button
              label="Read the Agreement"
              onPress={() => router.push({ pathname: "/agreement", params: { from: "onboarding" } })}
            />
            <Button label="Sign Out" variant="quiet" arrow={false} onPress={() => void signOut()} />
          </>
        ) : (
          <Button label={step === 0 ? "Begin" : "Continue"} onPress={next} />
        )
      }
    />
  );
}

/* The shared page-at-a-time frame: progress, back, skip, one step and the
   actions under it. */
export function StepPager({
  steps,
  actions,
}: {
  steps: Step[];
  actions: (state: { last: boolean; step: number; next: () => void }) => ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const last = step === steps.length - 1;
  const current = steps[step];
  const Art = current.art;
  const go = (to: number) => {
    tap();
    setStep(Math.max(0, Math.min(steps.length - 1, to)));
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          disabled={step === 0}
          onPress={() => go(step - 1)}
          style={({ pressed }) => [styles.round, step === 0 && { opacity: 0 }, pressed && { backgroundColor: colors.sageLight }]}
        >
          <ChevronLeft size={22} color={colors.sageDark} strokeWidth={2} />
        </Pressable>
        <View
          style={styles.segments}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 1, max: steps.length, now: step + 1 }}
        >
          {steps.map((_, i) => (
            <View key={i} style={[styles.segment, i <= step && { backgroundColor: colors.sageDark }]} />
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          disabled={last}
          onPress={() => go(steps.length - 1)}
          style={({ pressed }) => [styles.skip, last && { opacity: 0 }, pressed && { backgroundColor: colors.sageLight }]}
        >
          <Text style={styles.skipLabel}>Skip</Text>
        </Pressable>
      </View>

      <ScrollView
        key={step}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={[styles.art, last && { minHeight: 150 }]}>
          <Art />
        </View>
        <Animated.View entering={rise(150)} style={{ gap: 12, alignItems: "center" }}>
          <Eyebrow>{current.eyebrow}</Eyebrow>
          <Heading size={38} style={styles.centre}>
            {current.title}
          </Heading>
        </Animated.View>
        <Animated.View entering={rise(300)} style={{ gap: 16, alignSelf: "stretch" }}>
          <Body style={[styles.centre, { fontSize: 17, lineHeight: 28 }]}>{current.body}</Body>
          {current.points && (
            <View style={styles.points}>
              {current.points.map((p) => (
                <View key={p} style={styles.point}>
                  <View style={styles.tick}>
                    <Check size={14} color={colors.cream} strokeWidth={3} />
                  </View>
                  <Body style={{ flex: 1, color: colors.charcoal }}>{p}</Body>
                </View>
              ))}
            </View>
          )}
        </Animated.View>
      </ScrollView>

      <View style={styles.actions}>
        {actions({ last, step, next: () => setStep(step + 1) })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.sagePale },
  top: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: gutter - 6 },
  round: {
    width: touch,
    height: touch,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  segments: { flex: 1, flexDirection: "row", gap: 4 },
  segment: { flex: 1, height: 6, borderRadius: radius.pill, backgroundColor: "rgba(107,140,111,0.25)" },
  skip: {
    minWidth: touch,
    height: touch,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  skipLabel: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.sageDark },
  content: { flexGrow: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: gutter + 4, paddingVertical: 16, gap: 20 },
  art: { minHeight: 250, alignItems: "center", justifyContent: "center", alignSelf: "stretch" },
  centre: { textAlign: "center" },
  actions: { paddingHorizontal: gutter, gap: 4 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: colors.white,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: "rgba(196,217,198,0.7)",
    padding: 16,
  },
  chipIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.sagePale,
    alignItems: "center",
    justifyContent: "center",
  },
  chipLabel: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 23, color: colors.charcoal },
  stoneRow: { flexDirection: "row", alignItems: "center", gap: 14, width: 170 },
  stone: {
    width: 68,
    height: 68,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.sageLight,
    alignItems: "center",
    justifyContent: "center",
  },
  stoneLabel: { fontFamily: fonts.headingMedium, fontSize: 24, color: colors.charcoal },
  venn: { width: 264, height: 164, alignItems: "center", justifyContent: "center" },
  vennCircle: {
    position: "absolute",
    width: 164,
    height: 164,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  vennHeart: {
    width: 52,
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: colors.sageDark,
    alignItems: "center",
    justifyContent: "center",
  },
  points: {
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: "rgba(196,217,198,0.7)",
    padding: 20,
  },
  point: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  tick: {
    width: 22,
    height: 22,
    borderRadius: radius.pill,
    backgroundColor: colors.sage,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
});
