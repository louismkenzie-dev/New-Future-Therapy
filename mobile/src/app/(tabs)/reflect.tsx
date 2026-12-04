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
import { useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { Easing, FadeInDown, ReduceMotion } from "react-native-reanimated";
import { ArrowRight, LifeBuoy, LockKeyhole, RotateCcw, X } from "lucide-react-native";
import Breathing from "@/components/Breathing";
import { SupportCard, SupportNote } from "@/components/reflections/SupportCard";
import { Body, Button, Card, Eyebrow, Heading, Small } from "@/components/ui";
import { Companion, describeError, type Turn } from "@/lib/reflections/companion";
import { takePendingContext } from "@/lib/reflections/handoff";
import { GENERAL_PROMPTS, type ReflectContext } from "@/lib/reflections/instructions";
import { screenMessage } from "@/lib/reflections/safety";
import { tap } from "@/lib/haptics";
import { colors, fonts, gutter, motion, radius, touch } from "@/theme";
import { getAvailability, type ModelAvailability } from "../../../modules/reflections-model";

/* NewFuture Reflections, on Apple's on-device model. What people write
   here stays on their iPhone: it is not sent to the practice, to Apple or
   to anyone else, and it is cleared when they start again or close the app.
   Safety rules live in src/lib/reflections/safety.ts. */

type ShownTurn = Turn & { supportNote?: boolean };

const MAX_CHARS = 1500;

export default function ReflectScreen() {
  const insets = useSafeAreaInsets();
  const [availability, setAvailability] = useState<ModelAvailability>(() => getAvailability());
  const [context, setContext] = useState<ReflectContext | null>(null);
  const [turns, setTurns] = useState<ShownTurn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [crisis, setCrisis] = useState(false);
  const [support, setSupport] = useState(false);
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
  }, []);

  // A lesson can hand over its context ("Reflect on This Lesson").
  useFocusEffect(
    useCallback(() => {
      setAvailability(getAvailability());
      const pending = takePendingContext();
      if (pending) restart(pending);
    }, [restart])
  );

  // Make the model session as soon as Reflections can be used, so the first
  // reply is quicker.
  useEffect(() => {
    if (!ready || companion.current) return;
    const c = new Companion(context);
    companion.current = c;
    c.warm().catch(() => undefined);
  }, [ready, context]);

  useEffect(() => () => void companion.current?.end(), []);

  async function send(text: string) {
    const message = text.trim().slice(0, MAX_CHARS);
    if (!message || busy) return;
    tap();
    setDraft("");
    setError(null);
    setTurns((t) => [...t, { role: "person", text: message }]);
    setBusy(true);
    try {
      if (!companion.current) companion.current = new Companion(context);
      const outcome = await companion.current.send(message);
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

  const prompts = context?.prompts.length ? context.prompts : GENERAL_PROMPTS;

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
        <View style={styles.header}>
          <Eyebrow>Reflections</Eyebrow>
          <Heading size={38}>Reflect in Your Own Words</Heading>
          <View style={styles.privacy}>
            <LockKeyhole size={16} color={colors.sageDark} strokeWidth={2} />
            <Small style={{ flex: 1, color: colors.sageDark }}>
              Private to this iPhone. An AI-supported companion running on Apple Intelligence: what you write is not
              sent to us or anyone else.
            </Small>
          </View>
        </View>

        {context && (
          <Card tinted style={styles.context}>
            <View style={{ flex: 1, gap: 4 }}>
              <Eyebrow>Reflecting On</Eyebrow>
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
            {turns.length === 0 && !crisis && (
              <View style={{ gap: 10 }}>
                <Body>
                  You can write about anything from the programme, or begin with one of these. There is no right
                  answer, and no rush.
                </Body>
                {prompts.map((p) => (
                  <Pressable
                    key={p}
                    accessibilityRole="button"
                    accessibilityHint="Starts a reflection with this prompt"
                    onPress={() => void send(`I would like to reflect on this: ${p}`)}
                    style={({ pressed }) => [styles.prompt, pressed && styles.promptPressed]}
                  >
                    <Text style={styles.promptText}>{p}</Text>
                    <ArrowRight size={18} color={colors.sageDark} strokeWidth={2} />
                  </Pressable>
                ))}
              </View>
            )}

            {turns.map((turn, i) => (
              <Animated.View key={i} entering={enter} style={{ gap: 10 }}>
                <View style={[styles.bubble, turn.role === "person" ? styles.mine : styles.theirs]}>
                  <Text style={[styles.bubbleText, turn.role === "person" && { color: colors.cream }]}>{turn.text}</Text>
                </View>
                {turn.supportNote && <SupportNote onOpen={() => setSupport(true)} />}
              </Animated.View>
            ))}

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
      title: "Turn On Apple Intelligence",
      body: "Reflections uses Apple Intelligence, so everything stays on your iPhone. You can switch it on in Settings, under Apple Intelligence & Siri, then come back here.",
      retry: true,
    },
    modelNotReady: {
      title: "Apple Intelligence Is Getting Ready",
      body: "Your iPhone is still preparing Apple Intelligence, which can take a while after it is first switched on. Please try again a little later.",
      retry: true,
    },
    deviceNotEligible: {
      title: "Reflections Needs Apple Intelligence",
      body: "The reflective companion runs on Apple Intelligence, which this iPhone does not support. You can still reflect privately with the prompts below.",
    },
    unsupportedOS: {
      title: "Reflections Needs Apple Intelligence",
      body: "The reflective companion runs on Apple Intelligence, which needs iOS 26 or later on a supported iPhone. You can still reflect privately with the prompts below.",
    },
    unavailable: {
      title: "Reflections Is Not Available Just Now",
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
        {c.retry && <Button label="Check Again" variant="secondary" arrow={false} onPress={onRetry} />}
      </Card>

      <Card tinted style={{ gap: 12 }}>
        <Eyebrow>A Prompt to Reflect On</Eyebrow>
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
          label="Another Prompt"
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
