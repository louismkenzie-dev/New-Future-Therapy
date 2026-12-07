import { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { Easing, FadeInDown, ReduceMotion } from "react-native-reanimated";
import { ArrowRight, Lightbulb, X } from "lucide-react-native";
import Breathing from "@/components/Breathing";
import { SupportCard } from "@/components/reflections/SupportCard";
import { Body, Card, Eyebrow, Heading, Small } from "@/components/ui";
import { askCloserLook, friendlyError } from "@/lib/api";
import { tap } from "@/lib/haptics";
import { colors, fonts, gutter, motion, radius, touch } from "@/theme";

/* Take a closer look: the ideas in a lesson explained in more depth, with
   suggested questions to go further. Separate from Reflections and Our
   journey. It runs on Claude in the cloud through the website
   (/api/app/closer-look), which screens every question first and saves
   nothing. The conversation lives on this screen only. */

interface Turn {
  role: "user" | "assistant";
  content: string;
}

const MAX_CHARS = 2000;

export default function CloserLookScreen() {
  const { lessonId, courseId } = useLocalSearchParams<{ lessonId: string; courseId: string }>();
  const insets = useSafeAreaInsets();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [crisis, setCrisis] = useState(false);
  // Shown when the safety check could not run (fail safe): no answer, and
  // support contacts in case they are needed.
  const [support, setSupport] = useState(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

  // Starter questions for this lesson (fixed wording, instant).
  useEffect(() => {
    askCloserLook({ courseId, lessonId, question: "" })
      .then((r) => r.kind === "starters" && setSuggestions(r.followUps))
      .catch(() => undefined);
  }, [courseId, lessonId]);

  async function ask(text: string) {
    const question = text.trim().slice(0, MAX_CHARS);
    if (!question || busy) return;
    tap();
    setDraft("");
    setNotice(null);
    setSuggestions([]);
    const history = turns;
    setTurns([...history, { role: "user", content: question }]);
    setBusy(true);
    try {
      const reply = await askCloserLook({ courseId, lessonId, question, history });
      if (reply.kind === "answer") {
        setTurns((t) => [...t, { role: "assistant", content: reply.answer }]);
        setSuggestions(reply.followUps);
        return;
      }
      // Not answered: take the question back out.
      setTurns(history);
      if (reply.kind === "crisis") {
        setCrisis(true);
        return;
      }
      setDraft(question);
      setNotice(
        reply.kind === "safety_unavailable"
          ? "We could not check your question just now, so it has not been answered. Please try again in a moment."
          : reply.kind === "rate_limited"
            ? "You have asked a lot in a short time. Please take a pause and come back a little later."
            : reply.kind === "unavailable"
              ? "Take a closer look is not switched on yet. Your course works as normal in the meantime."
              : "Something went wrong just now. Please try again in a moment."
      );
      if (reply.kind === "safety_unavailable") setSupport(true);
    } catch (e) {
      setTurns(history);
      setDraft(question);
      setNotice(friendlyError(e));
    } finally {
      setBusy(false);
      requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: true }));
    }
  }

  const enter = FadeInDown.duration(motion.quick * 2)
    .easing(Easing.bezier(...motion.ease))
    .withInitialValues({ opacity: 0, transform: [{ translateY: 12 }] })
    .reduceMotion(ReduceMotion.System);

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        ref={scroll}
        style={styles.fill}
        contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 24, paddingHorizontal: gutter, gap: 16 }}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => router.back()} style={styles.round}>
          <X size={22} color={colors.charcoal} strokeWidth={2} />
        </Pressable>
        <View style={{ gap: 10 }}>
          <Eyebrow>This lesson</Eyebrow>
          <Heading size={36}>Take a closer look</Heading>
          <View style={styles.note}>
            <Lightbulb size={16} color={colors.sageDark} strokeWidth={2} />
            <Small style={{ flex: 1, color: colors.sageDark }}>
              Ask about any idea in this lesson, and an AI-supported guide explains it in more depth. It is not therapy,
              and nothing you ask is saved. To reflect on your own feelings, write in Our journey.
            </Small>
          </View>
        </View>

        {turns.map((t, i) => (
          <Animated.View key={i} entering={enter}>
            {t.role === "user" ? (
              <View style={[styles.bubble, styles.mine]}>
                <Text style={[styles.bubbleText, { color: colors.cream }]}>{t.content}</Text>
              </View>
            ) : (
              <Card>
                <Body>{t.content}</Body>
              </Card>
            )}
          </Animated.View>
        ))}

        {busy && (
          <View style={styles.thinking} accessibilityLiveRegion="polite" accessibilityLabel="Thinking">
            <Breathing size={44} />
            <Small>Thinking…</Small>
          </View>
        )}

        {notice && (
          <Card>
            <Body>{notice}</Body>
          </Card>
        )}

        {crisis || support ? (
          <SupportCard
            urgent={crisis}
            from="closer-look"
            onClose={() => {
              setCrisis(false);
              setSupport(false);
            }}
          />
        ) : (
          suggestions.length > 0 &&
          !busy && (
            <View style={{ gap: 8 }}>
              <Eyebrow>{turns.length ? "Go deeper" : "You could ask"}</Eyebrow>
              {suggestions.map((s) => (
                <Pressable
                  key={s}
                  accessibilityRole="button"
                  onPress={() => void ask(s)}
                  style={({ pressed }) => [styles.suggestion, pressed && styles.suggestionOn]}
                >
                  <Text style={styles.suggestionText}>{s}</Text>
                  <ArrowRight size={18} color={colors.sageDark} strokeWidth={2} />
                </Pressable>
              ))}
            </View>
          )
        )}
      </ScrollView>

      {!crisis && (
        <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Ask about this lesson"
            placeholderTextColor={colors.greyMid}
            multiline
            maxLength={MAX_CHARS}
            style={styles.input}
            accessibilityLabel="Your question"
            editable={!busy}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ask"
            accessibilityState={{ disabled: busy || !draft.trim() }}
            disabled={busy || !draft.trim()}
            onPress={() => void ask(draft)}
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

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  note: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  round: { width: touch, height: touch, borderRadius: touch / 2, alignItems: "center", justifyContent: "center" },
  bubble: { maxWidth: "88%", paddingVertical: 12, paddingHorizontal: 16, borderRadius: radius.card },
  mine: { alignSelf: "flex-end", backgroundColor: colors.sageDark, borderBottomRightRadius: 6 },
  bubbleText: { fontFamily: fonts.body, fontSize: 16, lineHeight: 25, color: colors.charcoal },
  thinking: { flexDirection: "row", alignItems: "center", gap: 10 },
  suggestion: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: touch,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.greyLight,
    borderRadius: radius.panel,
  },
  suggestionOn: { borderColor: colors.sageLight, backgroundColor: colors.sagePale },
  suggestionText: { flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: colors.charcoal },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    paddingHorizontal: 12,
    paddingTop: 10,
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
});
