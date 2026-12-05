import { useEffect, useState } from "react";
import { AccessibilityInfo, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { BatteryLow, Check, LifeBuoy, Sun, X, Zap, type LucideIcon } from "lucide-react-native";
import { Message } from "@/components/Form";
import { SupportCard } from "@/components/reflections/SupportCard";
import { Loading } from "@/components/States";
import { Body, Button, Card, Eyebrow, Heading, Small } from "@/components/ui";
import { friendlyError, type AppCalmState, type AppCompanion } from "@/lib/api";
import { useCompanion } from "@/lib/companion";
import { done, tap } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { useTogether } from "@/lib/together";
import { colors, fonts, gutter, radius, touch } from "@/theme";

/* The calm-down tool, for heated moments. One gentle step at a time, in
   Laura and Esther's words from Before You Begin and Module 2: pause, find
   where you are on your ladder, breathe, notice, what may help (with your
   own plan, if you made one), and agreeing when to come back. Works
   without a connection once it has opened once. */

const STATE_ICONS: Record<AppCalmState["id"], LucideIcon> = { ventral: Sun, sympathetic: Zap, dorsal: BatteryLow };

const STEPS = ["pause", "ladder", "breathe", "notice", "helps", "return"] as const;

function Breathe({ calm }: { calm: AppCompanion["calm"]["breathing"] }) {
  const [gentle, setGentle] = useState(false);
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<"in" | "out">("in");
  const [count, setCount] = useState(0);
  const scale = useSharedValue(0.6);
  const inS = gentle ? 4 : calm.inSeconds;
  const outS = gentle ? 6 : calm.outSeconds;

  useEffect(() => {
    if (!running) return;
    if (count >= calm.breaths) {
      setRunning(false);
      done();
      return;
    }
    const seconds = phase === "in" ? inS : outS;
    scale.value = withTiming(phase === "in" ? 1 : 0.6, {
      duration: seconds * 1000,
      easing: Easing.inOut(Easing.sin),
      reduceMotion: ReduceMotion.System,
    });
    AccessibilityInfo.announceForAccessibility(phase === "in" ? "Breathe in" : "Breathe out");
    const timer = setTimeout(() => {
      if (phase === "out") setCount((c) => c + 1);
      setPhase((p) => (p === "in" ? "out" : "in"));
    }, seconds * 1000);
    return () => clearTimeout(timer);
  }, [running, phase, count, inS, outS, calm.breaths, scale]);

  const circle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const finished = !running && count >= calm.breaths;

  return (
    <View style={{ gap: 18, alignItems: "center" }}>
      <View style={styles.breathWrap}>
        <Animated.View style={[styles.breathCircle, circle]} />
        <View style={styles.breathLabel}>
          <Text style={styles.breathWord}>
            {finished ? "Well done" : running ? (phase === "in" ? "Breathe in" : "Breathe out") : "Ready"}
          </Text>
          <Small style={{ textAlign: "center" }}>
            {running
              ? `${phase === "in" ? inS : outS} seconds · breath ${count + 1} of ${calm.breaths}`
              : `In for ${inS}, out for ${outS}`}
          </Small>
        </View>
      </View>
      {calm.steps.map((line) => (
        <Body key={line} style={{ textAlign: "center" }}>
          {line}
        </Body>
      ))}
      <Button
        label={running ? "Stop" : finished ? "Breathe Again" : "Start Breathing"}
        variant={running ? "secondary" : "primary"}
        arrow={false}
        onPress={() => {
          if (running) {
            setRunning(false);
            return;
          }
          setCount(0);
          setPhase("in");
          scale.value = 0.6;
          setRunning(true);
        }}
        style={{ alignSelf: "stretch" }}
      />
      <Pressable
        accessibilityRole="switch"
        accessibilityState={{ checked: gentle }}
        onPress={() => {
          tap();
          setGentle((g) => !g);
        }}
        style={styles.gentle}
      >
        <View style={[styles.box, gentle && styles.boxOn]}>{gentle && <Check size={14} color={colors.cream} strokeWidth={3} />}</View>
        <Small style={{ flex: 1 }}>Use a shorter count (in for 4, out for 6). {calm.gentler}</Small>
      </Pressable>
    </View>
  );
}

export default function Calm() {
  const insets = useSafeAreaInsets();
  const { data, error } = useCompanion();
  const { home } = useSession();
  const together = useTogether();
  const [step, setStep] = useState(0);
  const [state, setState] = useState<AppCalmState["id"] | null>(null);
  const [support, setSupport] = useState(false);
  const [pauseNote, setPauseNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [pausing, setPausing] = useState(false);

  useEffect(() => {
    if (!together.data) void together.refresh().catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!data) {
    return error ? (
      <View style={[styles.fill, { padding: gutter, paddingTop: insets.top + 80 }]}>
        <Card style={{ gap: 12 }}>
          <Heading size={28}>Take a Slow Breath</Heading>
          <Body>Breathe in gently, and out slowly, a little longer than you breathed in. {friendlyError(error)}</Body>
          <Button label="Close" variant="secondary" arrow={false} onPress={() => router.back()} />
        </Card>
      </View>
    ) : (
      <Loading />
    );
  }

  const calm = data.calm;
  const partner = together.data?.partner?.name ?? null;
  const current = STEPS[step];
  const chosen = calm.ladder.states.find((s) => s.id === state) ?? null;

  function go(to: number) {
    tap();
    setStep(Math.max(0, Math.min(STEPS.length - 1, to)));
  }

  async function askForPause() {
    setPausing(true);
    setPauseNote(null);
    try {
      setPauseNote({ ok: true, text: await together.send({ action: "pause" }) });
    } catch (e) {
      setPauseNote({ ok: false, text: friendlyError(e) });
    } finally {
      setPausing(false);
    }
  }

  return (
    <View style={styles.fill}>
      <View style={[styles.top, { paddingTop: insets.top + 6 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
          style={styles.round}
        >
          <X size={22} color={colors.charcoal} strokeWidth={2} />
        </Pressable>
        <View style={styles.dots} accessibilityLabel={`Step ${step + 1} of ${STEPS.length}`}>
          {STEPS.map((s, i) => (
            <View key={s} style={[styles.dot, i <= step && { backgroundColor: colors.sageDark }]} />
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Support from a person"
          onPress={() => {
            tap();
            setSupport(true);
          }}
          style={styles.round}
        >
          <LifeBuoy size={22} color={colors.sageDark} strokeWidth={2} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: gutter, paddingBottom: 40, gap: 20, flexGrow: 1 }}>
        {support ? (
          <SupportCard from="calm" onClose={() => setSupport(false)} />
        ) : current === "pause" ? (
          <View style={{ gap: 18 }}>
            <Eyebrow>A Calmer Moment</Eyebrow>
            <Heading size={38}>{calm.pause.title}</Heading>
            <Body style={styles.big}>{calm.pause.body}</Body>
            <Small>From {calm.pause.source}</Small>
            {partner && (
              <Card tinted style={{ gap: 12 }}>
                <Body>If you are in a conversation with {partner}, you can let them know you need a pause and will come back.</Body>
                <Button
                  label={`Let ${partner} Know`}
                  variant="secondary"
                  arrow={false}
                  loading={pausing}
                  disabled={pauseNote?.ok}
                  onPress={() => void askForPause()}
                />
                <Message ok={pauseNote?.ok}>{pauseNote?.text}</Message>
              </Card>
            )}
          </View>
        ) : current === "ladder" ? (
          <View style={{ gap: 14 }}>
            <Eyebrow>Your Ladder</Eyebrow>
            <Heading size={34}>{calm.ladder.question}</Heading>
            {calm.ladder.states.map((s) => {
              const Icon = STATE_ICONS[s.id];
              const on = state === s.id;
              return (
                <Pressable
                  key={s.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  onPress={() => {
                    tap();
                    setState(s.id);
                  }}
                  style={[styles.option, on && styles.optionOn]}
                >
                  <Icon size={24} color={on ? colors.cream : colors.sageDark} strokeWidth={2} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[styles.optionTitle, on && { color: colors.cream }]}>{s.title}</Text>
                    <Text style={[styles.optionBody, on && { color: colors.sagePale }]}>{s.body}</Text>
                  </View>
                </Pressable>
              );
            })}
            <Small>You do not need to be sure. From {calm.ladder.source}</Small>
          </View>
        ) : current === "breathe" ? (
          <View style={{ gap: 14 }}>
            <Eyebrow>Breathe</Eyebrow>
            <Heading size={34}>{calm.breathing.title}</Heading>
            <Breathe calm={calm.breathing} />
            <Small>From {calm.breathing.source}</Small>
          </View>
        ) : current === "notice" ? (
          <View style={{ gap: 14 }}>
            <Eyebrow>Notice</Eyebrow>
            <Heading size={34}>{calm.notice.title}</Heading>
            <Body style={styles.big}>{calm.notice.intro}</Body>
            {calm.notice.items.map((item) => (
              <Card key={item.title} style={{ gap: 6 }}>
                <Text style={styles.optionTitle}>{item.title}</Text>
                <Body>{item.body}</Body>
              </Card>
            ))}
            <Small>From {calm.notice.source}</Small>
          </View>
        ) : current === "helps" ? (
          <View style={{ gap: 14 }}>
            <Eyebrow>What May Help</Eyebrow>
            <Heading size={34}>{chosen ? chosen.title : "What May Help Right Now"}</Heading>
            {(chosen ? [chosen] : calm.ladder.states.filter((s) => s.id !== "ventral")).map((s) => (
              <Card key={s.id} tinted style={{ gap: 8 }}>
                {!chosen && <Text style={styles.optionTitle}>{s.title}</Text>}
                {s.helps.map((h) => (
                  <Body key={h}>{h}</Body>
                ))}
              </Card>
            ))}
            {data.plan && (
              <Card style={{ gap: 12 }}>
                <Eyebrow>Your Plan</Eyebrow>
                <Heading size={26}>{data.plan.title}</Heading>
                {data.plan.sections
                  .filter((section) =>
                    !chosen || chosen.id === "ventral"
                      ? true
                      : chosen.id === "sympathetic"
                        ? !/dorsal|shut/i.test(section.title)
                        : !/sympathetic|fight/i.test(section.title)
                  )
                  .map((section) => (
                    <View key={section.title} style={{ gap: 8 }}>
                      <Small style={{ fontFamily: fonts.bodyMedium, color: colors.charcoal }}>{section.title}</Small>
                      {section.items.map((item) => (
                        <View key={item.label} style={{ gap: 2 }}>
                          <Small>{item.label}</Small>
                          <Body style={{ color: colors.charcoal }}>{item.answer}</Body>
                        </View>
                      ))}
                    </View>
                  ))}
              </Card>
            )}
          </View>
        ) : (
          <View style={{ gap: 18 }}>
            <Eyebrow>Coming Back</Eyebrow>
            <Heading size={38}>{calm.returning.title}</Heading>
            <Body style={styles.big}>{calm.returning.body}</Body>
            <Small>From {calm.returning.source}</Small>
            <Card tinted style={{ gap: 10 }}>
              <Body>{calm.support}</Body>
              <Button label="Support From a Person" variant="secondary" icon={LifeBuoy} arrow={false} onPress={() => setSupport(true)} />
            </Card>
          </View>
        )}
      </ScrollView>

      {!support && (
        <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, 14) }]}>
          {step > 0 && <Button label="Back" variant="secondary" arrow={false} onPress={() => go(step - 1)} style={{ flex: 1 }} />}
          {step < STEPS.length - 1 ? (
            <Button label={step === 0 ? "Begin" : "Continue"} onPress={() => go(step + 1)} style={{ flex: 2 }} />
          ) : (
            <Button
              label="I Feel Ready"
              arrow={false}
              onPress={() => {
                done();
                if (router.canGoBack()) router.back();
                else router.replace(home ? "/together" : "/");
              }}
              style={{ flex: 2 }}
            />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  top: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 12, paddingBottom: 8 },
  round: { width: touch, height: touch, borderRadius: touch / 2, alignItems: "center", justifyContent: "center" },
  dots: { flex: 1, flexDirection: "row", gap: 4 },
  dot: { flex: 1, height: 6, borderRadius: radius.pill, backgroundColor: colors.greyLight },
  big: { fontSize: 18, lineHeight: 30 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    padding: 18,
    minHeight: 72,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.greyLight,
    backgroundColor: colors.white,
  },
  optionOn: { backgroundColor: colors.sageDark, borderColor: colors.sageDark },
  optionTitle: { fontFamily: fonts.bodyMedium, fontSize: 17, color: colors.charcoal },
  optionBody: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.muted },
  breathWrap: { width: 240, height: 240, alignItems: "center", justifyContent: "center" },
  breathCircle: { position: "absolute", width: 240, height: 240, borderRadius: 120, backgroundColor: colors.sageLight, opacity: 0.6 },
  breathLabel: { alignItems: "center", gap: 4, paddingHorizontal: 24 },
  breathWord: { fontFamily: fonts.heading, fontSize: 32, color: colors.charcoal },
  gentle: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 8, minHeight: 44 },
  box: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.greyMid,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  boxOn: { backgroundColor: colors.sageDark, borderColor: colors.sageDark },
  bottom: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: gutter,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.greyLight,
    backgroundColor: colors.cream,
  },
});
