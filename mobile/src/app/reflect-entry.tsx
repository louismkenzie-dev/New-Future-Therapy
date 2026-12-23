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
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { Easing, FadeInDown, ReduceMotion } from "react-native-reanimated";
import { ArrowRight, Check, LifeBuoy, LockKeyhole, NotebookPen, RotateCcw, Shuffle, X } from "lucide-react-native";
import Breathing from "@/components/Breathing";
import { SupportCard, SupportNote } from "@/components/reflections/SupportCard";
import { Body, Button, Card, Eyebrow, Heading, Small } from "@/components/ui";
import { friendlyError, getAccount, sendJourney } from "@/lib/api";
import { Companion, describeError, type Turn } from "@/lib/reflections/companion";
import { clearTarget, currentTarget } from "@/lib/reflections/handoff";
import { ANOTHER_PART, entryInstructions, entryOpening } from "@/lib/reflections/instructions";
import { done, tap } from "@/lib/haptics";
import { colors, fonts, gutter, motion, radius, touch } from "@/theme";
import { getAvailability, type ModelAvailability } from "../../modules/reflections-model";

/* NewFuture Reflections on one Our journey entry, on Apple's on-device
   model. The entry is screened by the same safety layers as every message
   (src/lib/reflections/safety.ts) before the model sees it, then the
   companion asks questions that help the person say more.

   The conversation stays on this iPhone: nothing is sent to the practice,
   to Apple or to anyone else, and it is cleared when they leave this screen.
   Only if the person taps "Add my answers to this entry" are their own
   words (never the companion's) saved, to their own entry. */

type ShownTurn = Turn & { supportNote?: boolean };

const MAX_CHARS = 1500;

export default function ReflectEntryScreen() {
  const insets = useSafeAreaInsets();
  const [target] = useState(() => currentTarget());
  const [availability, setAvailability] = useState<ModelAvailability>(() => getAvailability());
  const [about, setAbout] = useState<string | null | undefined>(undefined);
  const [turns, setTurns] = useState<ShownTurn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [crisis, setCrisis] = useState(false);
  /** The safety check was unclear, so support is offered under the notice. */
  const [unchecked, setUnchecked] = useState(false);
  const [support, setSupport] = useState(false);
  const [entryOpen, setEntryOpen] = useState(false);
  const [added, setAdded] = useState<"idle" | "saving" | "saved">("idle");
  const [addError, setAddError] = useState<string | null>(null);
  const companion = useRef<Companion | null>(null);
  const started = useRef(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const ready = availability === "available";

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") setAvailability(getAvailability());
    });
    return () => sub.remove();
  }, []);

  // What they chose to share on their account (pronouns and so on), so
  // Reflections does not make assumptions. Nothing here leaves the phone.
  useEffect(() => {
    let live = true;
    getAccount()
      .then((a) => live && setAbout(a.reflectionsNote ?? null))
      .catch(() => live && setAbout(null));
    return () => {
      live = false;
    };
  }, []);

  // Leaving clears the conversation from the phone.
  useEffect(
    () => () => {
      void companion.current?.end();
      companion.current = null;
      clearTarget();
    },
    []
  );

  const run = useCallback(
    async (message: string, prompt: string, showPerson: boolean) => {
      if (!target) return;
      setError(null);
      setUnchecked(false);
      if (showPerson) setTurns((t) => [...t, { role: "person", text: message }]);
      setBusy(true);
      try {
        if (!companion.current) {
          companion.current = new Companion(entryInstructions(target, about ?? null));
          companion.current.setAnchor(target.text);
        }
        const outcome = await companion.current.send(message, prompt);
        if (outcome.kind === "crisis") {
          setCrisis(true);
          // The conversation does not continue beneath the support card.
          void companion.current.end();
          companion.current = null;
        } else if (outcome.kind === "unchecked") {
          // No reply, and the message goes back in the box to reword.
          if (showPerson) {
            setTurns((t) => t.slice(0, -1));
            setDraft(message);
          }
          setError(
            showPerson
              ? "Reflections did not reply, because its safety check could not give a clear answer on that message. You could try saying it another way."
              : "Reflections did not reply, because its safety check could not give a clear answer. What you wrote in Our journey is safe."
          );
          setUnchecked(true);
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
    },
    [target, about]
  );

  // The first question comes from the entry itself. The entry's own words
  // are what the safety checks screen.
  const begin = useCallback(() => {
    if (!target) return;
    started.current = true;
    void run(target.text, entryOpening(target), false);
  }, [target, run]);

  useEffect(() => {
    if (ready && about !== undefined && !started.current) begin();
  }, [ready, about, begin]);

  function send(text: string) {
    const message = text.trim().slice(0, MAX_CHARS);
    if (!message || busy) return;
    tap();
    setDraft("");
    void run(message, message, true);
  }

  function restart() {
    tap();
    void companion.current?.end();
    companion.current = null;
    setTurns([]);
    setCrisis(false);
    setSupport(false);
    setAdded("idle");
    begin();
  }

  const answers = turns.filter((t) => t.role === "person").map((t) => t.text);

  async function addToEntry() {
    if (!target?.entryId || !answers.length) return;
    tap();
    setAdded("saving");
    setAddError(null);
    try {
      await sendJourney({ action: "append", id: target.entryId, text: answers.join("\n\n") });
      done();
      setAdded("saved");
    } catch (e) {
      setAdded("idle");
      setAddError(friendlyError(e));
    }
  }

  const enter = FadeInDown.duration(motion.quick * 2)
    .easing(Easing.bezier(...motion.ease))
    .withInitialValues({ opacity: 0, transform: [{ translateY: 12 }] })
    .reduceMotion(ReduceMotion.System);

  if (!target) {
    return (
      <View style={[styles.fill, { paddingTop: insets.top + 24, paddingHorizontal: gutter, gap: 16 }]}>
        <Heading size={30}>Choose an entry to reflect on</Heading>
        <Body>Open Our journey and tap Reflect on one of your entries.</Body>
        <Button label="Back to Our journey" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        ref={scroll}
        style={styles.fill}
        contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 24, paddingHorizontal: gutter, gap: 16 }}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => turns.length && scroll.current?.scrollToEnd({ animated: true })}
      >
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => router.back()} style={styles.round}>
          <X size={22} color={colors.charcoal} strokeWidth={2} />
        </Pressable>

        <View style={styles.header}>
          <Eyebrow>NewFuture Reflections</Eyebrow>
          <Heading size={36}>Reflect on your entry</Heading>
          <View style={styles.privacy}>
            <LockKeyhole size={16} color={colors.sageDark} strokeWidth={2} />
            <Small style={{ flex: 1, color: colors.sageDark }}>
              Private to this iPhone. An AI-supported companion running on Apple Intelligence: this conversation is not
              sent to us or anyone else, and it is cleared when you leave. It is not therapy.
            </Small>
          </View>
        </View>

        {/* The entry */}
        <Card tinted style={{ gap: 8 }}>
          <View style={styles.entryHead}>
            <NotebookPen size={16} color={colors.sageDark} strokeWidth={2} />
            <Eyebrow>Your entry</Eyebrow>
          </View>
          {target.prompt ? <Text style={styles.entryPrompt}>{target.prompt}</Text> : null}
          <Pressable accessibilityRole="button" accessibilityHint={entryOpen ? "Shows less" : "Shows the whole entry"} onPress={() => setEntryOpen((o) => !o)}>
            <Body numberOfLines={entryOpen ? undefined : 4}>{target.text}</Body>
          </Pressable>
        </Card>

        {!ready ? (
          <NotAvailable availability={availability} onRetry={() => setAvailability(getAvailability())} />
        ) : (
          <>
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
                <Small>Reading what you wrote…</Small>
              </View>
            )}

            {error && (
              <Card style={{ gap: 8 }}>
                <Body>{error}</Body>
                {unchecked && <SupportNote onOpen={() => setSupport(true)} />}
                {!turns.length && <Button label="Try again" variant="secondary" arrow={false} onPress={restart} />}
              </Card>
            )}

            {!busy && !crisis && turns.length > 0 && (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  tap();
                  void run(ANOTHER_PART, ANOTHER_PART, false);
                }}
                style={({ pressed }) => [styles.chip, pressed && { backgroundColor: colors.sagePale }]}
              >
                <Shuffle size={16} color={colors.sageDark} strokeWidth={2} />
                <Text style={styles.chipText}>Ask about another part</Text>
              </Pressable>
            )}

            {target.entryId && answers.length > 0 && !crisis && (
              <Card style={{ gap: 8 }}>
                {added === "saved" ? (
                  <View style={styles.entryHead}>
                    <Check size={18} color={colors.sageDark} strokeWidth={2} />
                    <Body style={{ color: colors.sageDark }}>Added to your entry.</Body>
                  </View>
                ) : (
                  <>
                    <Small>
                      Want to keep what you have written here? Your own answers are added to the end of your entry.
                      Reflections&apos; questions are not saved.
                    </Small>
                    <Button
                      label="Add my answers to this entry"
                      variant="secondary"
                      icon={NotebookPen}
                      arrow={false}
                      loading={added === "saving"}
                      onPress={() => void addToEntry()}
                    />
                    {addError && <Small style={{ color: colors.error }}>{addError}</Small>}
                  </>
                )}
              </Card>
            )}

            {(crisis || support) && (
              <SupportCard
                urgent={crisis}
                onClose={() => {
                  setSupport(false);
                  if (crisis) setCrisis(false);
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

      {ready && !crisis && turns.length > 0 && (
        <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Start again"
            accessibilityHint="Clears this conversation from your phone"
            onPress={restart}
            style={[styles.round, styles.roundBordered]}
          >
            <RotateCcw size={20} color={colors.sageDark} strokeWidth={2} />
          </Pressable>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Write your answer"
            placeholderTextColor={colors.greyMid}
            multiline
            maxLength={MAX_CHARS}
            style={styles.input}
            accessibilityLabel="Your answer"
            editable={!busy}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send"
            accessibilityState={{ disabled: busy || !draft.trim() }}
            disabled={busy || !draft.trim()}
            onPress={() => send(draft)}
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

/* Phones without Apple Intelligence: Reflections cannot run, and the cloud
   is never used instead (the privacy promise). The entry is safe either way. */
function NotAvailable({ availability, onRetry }: { availability: ModelAvailability; onRetry: () => void }) {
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
      body: "Reflections runs on Apple Intelligence, which this iPhone does not support. Your entries are still yours to write, read and edit in Our journey.",
    },
    unsupportedOS: {
      title: "Reflections needs Apple Intelligence",
      body: "Reflections runs on Apple Intelligence, which needs iOS 26 or later on a supported iPhone. Your entries are still yours to write, read and edit in Our journey.",
    },
    unavailable: {
      title: "Reflections is not available just now",
      body: "Apple Intelligence is not available on this iPhone at the moment. Please try again a little later.",
      retry: true,
    },
  };
  const c = copy[availability];
  return (
    <Card style={{ gap: 12 }}>
      <Heading size={26}>{c.title}</Heading>
      <Body>{c.body}</Body>
      {c.retry && <Button label="Check again" variant="secondary" arrow={false} onPress={onRetry} />}
    </Card>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  header: { gap: 10 },
  privacy: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  entryHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  entryPrompt: { fontFamily: fonts.headingItalic, fontSize: 21, lineHeight: 27, color: colors.charcoal },
  round: { width: touch, height: touch, borderRadius: touch / 2, alignItems: "center", justifyContent: "center" },
  roundBordered: { borderWidth: 1, borderColor: colors.greyLight, backgroundColor: colors.white },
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
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    minHeight: touch,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.sageLight,
    backgroundColor: colors.white,
  },
  chipText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.sageDark },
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
