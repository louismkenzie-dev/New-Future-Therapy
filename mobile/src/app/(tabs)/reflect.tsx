import { useCallback, useEffect, useRef, useState } from "react";
import {
  AppState,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { Easing, FadeInDown, ReduceMotion } from "react-native-reanimated";
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  HeartPulse,
  LifeBuoy,
  LockKeyhole,
  MessagesSquare,
  RotateCcw,
  X,
  type LucideIcon,
} from "lucide-react-native";
import Breathing from "@/components/Breathing";
import { SupportCard, SupportNote } from "@/components/reflections/SupportCard";
import { Body, Button, Card, Eyebrow, Heading, Small } from "@/components/ui";
import { Companion, describeError, type Turn } from "@/lib/reflections/companion";
import { getAccount, getLesson } from "@/lib/api";
import { lessonPrompts, takePendingContext } from "@/lib/reflections/handoff";
import {
  firstPrompt,
  GENERAL_PROMPTS,
  openingQuestion,
  type ReflectContext,
  type StartKind,
} from "@/lib/reflections/instructions";
import { useSession } from "@/lib/session";
import { screenMessage } from "@/lib/reflections/safety";
import { tap } from "@/lib/haptics";
import { useTourTarget } from "@/lib/tour";
import { colors, fonts, gutter, motion, radius, touch } from "@/theme";
import { getAvailability, type ModelAvailability } from "../../../modules/reflections-model";

/* NewFuture Reflections, on Apple's on-device model. What people write
   here stays on their iPhone: it is not sent to the practice, to Apple or
   to anyone else, and it is cleared when they start again or close the app.
   Safety rules live in src/lib/reflections/safety.ts. */

type ShownTurn = Turn & { supportNote?: boolean };

/** Where this conversation started, and the app's own first question. */
interface Start {
  kind: StartKind;
  question: string;
}

const STARTS: { kind: StartKind; icon: LucideIcon; title: string; detail: string }[] = [
  {
    kind: "lesson",
    icon: BookOpen,
    title: "A lesson from the programme",
    detail: "Something from a lesson that stayed with you.",
  },
  {
    kind: "event",
    icon: MessagesSquare,
    title: "Something that happened",
    detail: "A conversation, an argument or a moment with your partner.",
  },
  {
    kind: "feeling",
    icon: HeartPulse,
    title: "A feeling I have noticed",
    detail: "Something you keep feeling and would like to understand.",
  },
];

const MAX_CHARS = 1500;

export default function ReflectScreen() {
  const insets = useSafeAreaInsets();
  const headerRef = useTourTarget("reflect.header");
  const [availability, setAvailability] = useState<ModelAvailability>(() => getAvailability());
  const [context, setContext] = useState<ReflectContext | null>(null);
  const [turns, setTurns] = useState<ShownTurn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [crisis, setCrisis] = useState(false);
  const [support, setSupport] = useState(false);
  const [start, setStart] = useState<Start | null>(null);
  const [picking, setPicking] = useState(false);
  const companion = useRef<Companion | null>(null);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const ready = availability === "available";

  // Apple Intelligence can be switched on, or finish downloading, while the
  // app is in the background.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") setAvailability(getAvailability());
    });
    return () => sub.remove();
  }, []);

  const restart = useCallback((next: ReflectContext | null) => {
    void companion.current?.end();
    companion.current = null;
    setContext(next);
    setTurns([]);
    setDraft("");
    setError(null);
    setCrisis(false);
    setSupport(false);
    setStart(null);
    setPicking(false);
  }, []);

  /** Starts a conversation from one of the three starting points. The
     app asks the first question itself, so it is always concrete. */
  const begin = useCallback((kind: StartKind, ctx: ReflectContext | null, question?: string) => {
    const q = question ?? openingQuestion(kind, ctx);
    setPicking(false);
    setStart({ kind, question: q });
    setTurns([{ role: "companion", text: q, fixed: true }]);
  }, []);

  // A lesson can hand over its context ("Reflect on This Lesson").
  useFocusEffect(
    useCallback(() => {
      setAvailability(getAvailability());
      const pending = takePendingContext();
      if (pending) {
        restart(pending);
        begin("lesson", pending);
      }
    }, [restart, begin])
  );

  // What they chose to share on their account (pronouns, gender, sexual
  // orientation), so Reflect does not make assumptions. Already on their
  // account; nothing they write here leaves the phone. Undefined while
  // loading; null if there is nothing (or no connection).
  const [about, setAbout] = useState<string | null | undefined>(undefined);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      getAccount()
        .then((a) => live && setAbout(a.reflectionsNote ?? null))
        .catch(() => live && setAbout((v) => v ?? null));
      return () => {
        live = false;
      };
    }, [])
  );

  // Make the model session as soon as Reflections can be used, so the first
  // reply is quicker.
  useEffect(() => {
    if (!ready || companion.current || about === undefined) return;
    const c = new Companion(context, about);
    companion.current = c;
    c.warm().catch(() => undefined);
  }, [ready, context, about]);

  useEffect(() => () => void companion.current?.end(), []);

  async function send(text: string) {
    const message = text.trim().slice(0, MAX_CHARS);
    if (!message || busy) return;
    tap();
    setDraft("");
    setError(null);
    const answeringOpener = Boolean(start) && !turns.some((t) => t.role === "person");
    setTurns((t) => [...t, { role: "person", text: message }]);
    setBusy(true);
    try {
      if (!companion.current) companion.current = new Companion(context, about ?? null);
      const prompt = start && answeringOpener ? firstPrompt(start.kind, start.question, message) : message;
      const outcome = await companion.current.send(message, prompt);
      if (outcome.kind === "crisis") {
        setCrisis(true);
        // The conversation does not continue beneath the support card.
        void companion.current.end();
        companion.current = null;
      } else {
        setTurns((t) => [
          ...t,
          { role: "companion", text: outcome.text, fixed: outcome.fixed, supportNote: outcome.tier !== "none" },
        ]);
      }
    } catch (e) {
      setError(describeError(e));
      setAvailability(getAvailability());
    } finally {
      setBusy(false);
      requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: true }));
    }
  }

  const enter = FadeInDown.duration(motion.quick * 2)
    .easing(Easing.bezier(...motion.ease))
    .withInitialValues({ opacity: 0, transform: [{ translateY: 12 }] })
    .reduceMotion(ReduceMotion.System);

  async function chooseLesson(lessonId: string) {
    tap();
    setPicking(false);
    let ctx: ReflectContext | null = null;
    try {
      const data = await getLesson(lessonId);
      ctx = {
        lessonId,
        lessonTitle: data.lesson.title,
        lessonSummary: data.lesson.summary,
        prompts: lessonPrompts(data.lesson.blocks),
      };
    } catch {
      setError("We could not open that lesson just now. You can still tell me about it in your own words.");
    }
    restart(ctx);
    begin("lesson", ctx);
  }

  const showStarts = turns.length === 0 && !crisis;
  const lessonQuestions =
    start?.kind === "lesson" && context?.prompts.length && !turns.some((t) => t.role === "person")
      ? context.prompts.filter((p) => p !== start.question).slice(0, 4)
      : [];

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        ref={scroll}
        style={styles.fill}
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: 24, paddingHorizontal: gutter, gap: 16 }}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => turns.length && scroll.current?.scrollToEnd({ animated: true })}
      >
        {/* Header */}
        <View ref={headerRef} collapsable={false} style={styles.header}>
          <Eyebrow>Be curious</Eyebrow>
          <Heading size={38}>Reflect in your own words</Heading>
          <View style={styles.privacy}>
            <LockKeyhole size={16} color={colors.sageDark} strokeWidth={2} />
            <Small style={{ flex: 1, color: colors.sageDark }}>
              Private to this iPhone. An AI-supported companion running on Apple Intelligence: what you write is not
              sent to us or anyone else.
            </Small>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/calm")}
            style={({ pressed }) => [styles.calmLink, pressed && { backgroundColor: colors.sagePale }]}
          >
            <Small style={{ color: colors.sageDark, fontFamily: fonts.bodyMedium }}>Feeling overwhelmed? Take a calmer moment</Small>
          </Pressable>
        </View>

        {context && (
          <Card tinted style={styles.context}>
            <View style={{ flex: 1, gap: 4 }}>
              <Eyebrow>Reflecting on</Eyebrow>
              <Text style={styles.contextTitle}>{context.lessonTitle}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Reflect on something else"
              onPress={() => restart(null)}
              style={styles.round}
            >
              <X size={20} color={colors.sageDark} strokeWidth={2} />
            </Pressable>
          </Card>
        )}

        {!ready ? (
          <NotAvailable availability={availability} onRetry={() => setAvailability(getAvailability())} />
        ) : (
          <>
            {showStarts && !picking && (
              <View style={{ gap: 12 }}>
                <Card style={{ gap: 8 }}>
                  <Text style={styles.cardTitle}>What Reflect is for</Text>
                  <Body>
                    Reflect helps you think through your relationship and what you are learning on the programme. It
                    asks one simple question at a time, to help you notice what you feel and what you need. It will
                    not give advice or take sides, and it is not therapy.
                  </Body>
                </Card>
                <Eyebrow style={{ marginTop: 8 }}>Where would you like to start?</Eyebrow>
                {STARTS.map(({ kind, icon: Icon, title, detail }) => (
                  <Pressable
                    key={kind}
                    accessibilityRole="button"
                    accessibilityLabel={title}
                    accessibilityHint={detail}
                    onPress={() => {
                      tap();
                      if (kind === "lesson" && !context) setPicking(true);
                      else begin(kind, context);
                    }}
                    style={({ pressed }) => [styles.start, pressed && styles.promptPressed]}
                  >
                    <View style={styles.startIcon}>
                      <Icon size={22} color={colors.sageDark} strokeWidth={2} />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={styles.cardTitle}>{title}</Text>
                      <Small>{detail}</Small>
                    </View>
                    <ChevronRight size={20} color={colors.sageDark} strokeWidth={2} />
                  </Pressable>
                ))}
                <Small>Or simply write below, in your own words.</Small>
              </View>
            )}

            {showStarts && picking && (
              <LessonPicker onPick={(id) => void chooseLesson(id)} onAny={() => begin("lesson", null)} />
            )}

            {turns.map((turn, i) => (
              <Animated.View key={i} entering={enter} style={{ gap: 10 }}>
                <View style={[styles.bubble, turn.role === "person" ? styles.mine : styles.theirs]}>
                  <Text style={[styles.bubbleText, turn.role === "person" && { color: colors.cream }]}>{turn.text}</Text>
                </View>
                {turn.supportNote && <SupportNote onOpen={() => setSupport(true)} />}
              </Animated.View>
            ))}

            {lessonQuestions.length > 0 && (
              <View style={{ gap: 8 }}>
                <Small>Or answer one of the lesson's own questions:</Small>
                {lessonQuestions.map((p) => (
                  <Pressable
                    key={p}
                    accessibilityRole="button"
                    accessibilityHint="Asks this question instead"
                    onPress={() => {
                      tap();
                      begin("lesson", context, p);
                    }}
                    style={({ pressed }) => [styles.prompt, pressed && styles.promptPressed]}
                  >
                    <Text style={styles.promptText}>{p}</Text>
                    <ArrowRight size={18} color={colors.sageDark} strokeWidth={2} />
                  </Pressable>
                ))}
              </View>
            )}

            {busy && (
              <View style={styles.thinking} accessibilityLiveRegion="polite" accessibilityLabel="Reflecting">
                <Breathing size={44} />
                <Small>Reflecting…</Small>
              </View>
            )}

            {error && (
              <Card style={{ gap: 8 }}>
                <Body>{error}</Body>
              </Card>
            )}

            {(crisis || support) && (
              <SupportCard
                urgent={crisis}
                onClose={() => {
                  setSupport(false);
                  if (crisis) restart(context);
                }}
              />
            )}
          </>
        )}

        {!crisis && !support && (
          <Pressable
            accessibilityRole="button"
            onPress={() => setSupport(true)}
            style={({ pressed }) => [styles.supportLink, pressed && { backgroundColor: colors.sagePale }]}
          >
            <LifeBuoy size={18} color={colors.sageDark} strokeWidth={2} />
            <Text style={styles.supportLinkText}>Need support now?</Text>
          </Pressable>
        )}
      </ScrollView>

      {ready && !crisis && (
        <View style={styles.composer}>
          {turns.length > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Start again"
              accessibilityHint="Clears this conversation from your phone"
              onPress={() => restart(context)}
              style={[styles.round, styles.roundBordered]}
            >
              <RotateCcw size={20} color={colors.sageDark} strokeWidth={2} />
            </Pressable>
          )}
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Write what is on your mind"
            placeholderTextColor={colors.greyMid}
            multiline
            maxLength={MAX_CHARS}
            style={styles.input}
            accessibilityLabel="Your reflection"
            editable={!busy}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send"
            accessibilityState={{ disabled: busy || !draft.trim() }}
            disabled={busy || !draft.trim()}
            onPress={() => void send(draft)}
            style={({ pressed }) => [
              styles.round,
              { backgroundColor: pressed ? colors.charcoal : colors.sageDark },
              (busy || !draft.trim()) && { opacity: 0.45 },
            ]}
          >
            <ArrowRight size={22} color={colors.cream} strokeWidth={2} />
          </Pressable>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

/* The member's lessons, to choose one to reflect on: the ones they have
   started or finished, or else the next one on their path. */
function LessonPicker({ onPick, onAny }: { onPick: (lessonId: string) => void; onAny: () => void }) {
  const { home } = useSession();
  const lessons = (home?.course?.modules ?? [])
    .filter((m) => !m.locked)
    .flatMap((m) => m.lessons.map((l) => ({ ...l, module: m.label })));
  const started = lessons.filter((l) => l.status !== "not_started");
  const next = lessons.find((l) => l.id === home?.course?.nextLessonId);
  const shown = (started.length ? started : next ? [next] : []).slice(-8).reverse();

  return (
    <View style={{ gap: 10 }}>
      <Eyebrow>Which lesson?</Eyebrow>
      {shown.map((l) => (
        <Pressable
          key={l.id}
          accessibilityRole="button"
          onPress={() => onPick(l.id)}
          style={({ pressed }) => [styles.start, pressed && styles.promptPressed]}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <Small>{l.module}</Small>
            <Text style={styles.cardTitle}>{l.title}</Text>
          </View>
          <ChevronRight size={20} color={colors.sageDark} strokeWidth={2} />
        </Pressable>
      ))}
      <Button label="Another part of the programme" variant="quiet" arrow={false} onPress={onAny} />
    </View>
  );
}

/* Shown on phones without Apple Intelligence. People can still reflect
   with the course's prompts, writing privately; nothing is saved or sent. */
function NotAvailable({ availability, onRetry }: { availability: ModelAvailability; onRetry: () => void }) {
  const [index, setIndex] = useState(0);
  const [note, setNote] = useState("");
  const [support, setSupport] = useState(false);
  const prompt = GENERAL_PROMPTS[index % GENERAL_PROMPTS.length];
  const struggling = screenMessage(note) !== "none";

  const copy: Record<ModelAvailability, { title: string; body: string; retry?: boolean }> = {
    available: { title: "", body: "" },
    appleIntelligenceNotEnabled: {
      title: "Turn on Apple Intelligence",
      body: "Reflections uses Apple Intelligence, so everything stays on your iPhone. You can switch it on in Settings, under Apple Intelligence & Siri, then come back here.",
      retry: true,
    },
    modelNotReady: {
      title: "Apple Intelligence is getting ready",
      body: "Your iPhone is still preparing Apple Intelligence, which can take a while after it is first switched on. Please try again a little later.",
      retry: true,
    },
    deviceNotEligible: {
      title: "Reflections needs Apple Intelligence",
      body: "The reflective companion runs on Apple Intelligence, which this iPhone does not support. You can still reflect privately with the prompts below.",
    },
    unsupportedOS: {
      title: "Reflections needs Apple Intelligence",
      body: "The reflective companion runs on Apple Intelligence, which needs iOS 26 or later on a supported iPhone. You can still reflect privately with the prompts below.",
    },
    unavailable: {
      title: "Reflections is not available just now",
      body: "Apple Intelligence is not available on this iPhone at the moment. You can still reflect privately with the prompts below.",
      retry: true,
    },
  };
  const c = copy[availability];

  return (
    <View style={{ gap: 16 }}>
      <Card style={{ gap: 12 }}>
        <Heading size={26}>{c.title}</Heading>
        <Body>{c.body}</Body>
        {c.retry && <Button label="Check again" variant="secondary" arrow={false} onPress={onRetry} />}
      </Card>

      <Card tinted style={{ gap: 12 }}>
        <Eyebrow>A prompt to reflect on</Eyebrow>
        <Text style={styles.guidedPrompt}>{prompt}</Text>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Write privately. This is not saved or sent anywhere."
          placeholderTextColor={colors.greyMid}
          multiline
          style={[styles.input, styles.guidedInput]}
          accessibilityLabel="Your private reflection"
        />
        <Button
          label="Another prompt"
          variant="secondary"
          onPress={() => {
            setNote("");
            setIndex((i) => i + 1);
          }}
        />
      </Card>
      {struggling && !support && <SupportNote onOpen={() => setSupport(true)} />}
      {support && <SupportCard onClose={() => setSupport(false)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  calmLink: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 4 },
  fill: { flex: 1, backgroundColor: colors.cream },
  header: { gap: 10, paddingBottom: 4 },
  privacy: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  context: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  contextTitle: { fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 22, color: colors.charcoal },
  round: { width: touch, height: touch, borderRadius: touch / 2, alignItems: "center", justifyContent: "center" },
  roundBordered: { borderWidth: 1, borderColor: colors.greyLight, backgroundColor: colors.white },
  prompt: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: touch,
    paddingVertical: 14,
    paddingHorizontal: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.greyLight,
    borderRadius: radius.card,
  },
  cardTitle: { fontFamily: fonts.bodyMedium, fontSize: 17, lineHeight: 23, color: colors.charcoal },
  start: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 64,
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.greyLight,
    borderRadius: radius.card,
  },
  startIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.sagePale,
    alignItems: "center",
    justifyContent: "center",
  },
  promptPressed: { borderColor: colors.sageLight, backgroundColor: colors.sagePale },
  promptText: { flex: 1, fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.charcoal },
  bubble: { maxWidth: "88%", paddingVertical: 12, paddingHorizontal: 16, borderRadius: radius.card },
  mine: { alignSelf: "flex-end", backgroundColor: colors.sageDark, borderBottomRightRadius: 6 },
  theirs: {
    alignSelf: "flex-start",
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.greyLight,
    borderBottomLeftRadius: 6,
  },
  bubbleText: { fontFamily: fonts.body, fontSize: 16, lineHeight: 25, color: colors.charcoal },
  thinking: { flexDirection: "row", alignItems: "center", gap: 10 },
  supportLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    minHeight: touch,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
  },
  supportLinkText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.sageDark },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: colors.cream,
    borderTopWidth: 1,
    borderTopColor: colors.greyLight,
  },
  input: {
    flex: 1,
    minHeight: touch,
    maxHeight: 140,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.greyLight,
    borderRadius: radius.input,
    paddingHorizontal: 14,
    paddingTop: 13,
    paddingBottom: 13,
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 22,
    color: colors.charcoal,
  },
  guidedPrompt: { fontFamily: fonts.headingItalic, fontSize: 24, lineHeight: 30, color: colors.charcoal },
  guidedInput: { flex: 0, minHeight: 120, maxHeight: 260 },
});
