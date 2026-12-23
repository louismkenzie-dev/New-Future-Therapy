import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";
import { Check, CheckCircle2, HeartHandshake, Lightbulb, Lock } from "lucide-react-native";
import { friendlyError, sendExercise, type AppExerciseState, type AppResponseData } from "@/lib/api";
import { done, tap } from "@/lib/haptics";
import { Body, Button, Small } from "@/components/ui";
import { colors, fonts, radius, space, touch } from "@/theme";

/* The pieces every exercise is built from: a place to write, a 1 to 10
   scale, options to tap, and one hook that saves to the member's account. */

export interface ExerciseContext {
  courseId: string;
  lessonId: string;
  exerciseId: string;
  state: AppExerciseState | undefined;
  partnerName: string | null;
  /** Tell the lesson what is now saved, so it is still there on return. */
  onChange: (state: AppExerciseState) => void;
}

/* What has been typed but not yet saved, kept while the lesson is open so
   moving between steps never loses writing. */
const drafts = new Map<string, AppResponseData>();

export function useDraft(key: string, saved: AppResponseData | undefined) {
  const [draft, setDraftState] = useState<AppResponseData>(() => drafts.get(key) ?? saved ?? {});
  const setDraft = useCallback(
    (update: (current: AppResponseData) => AppResponseData) => {
      setDraftState((current) => {
        const next = update(current);
        drafts.set(key, next);
        return next;
      });
    },
    [key]
  );
  const clear = useCallback(() => drafts.delete(key), [key]);
  return { draft, setDraft, clear, dirty: drafts.has(key) };
}

export function useExercise(ctx: ExerciseContext) {
  const [busy, setBusy] = useState<"save" | "share" | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);

  const run = useCallback(
    async (kind: "save" | "share", send: () => ReturnType<typeof sendExercise>, after?: () => void) => {
      setBusy(kind);
      setNotice(null);
      try {
        const result = await send();
        after?.();
        ctx.onChange(result.state);
        done();
        if (live.current) setNotice({ ok: true, text: result.message });
        return true;
      } catch (error) {
        if (live.current) setNotice({ ok: false, text: friendlyError(error) });
        return false;
      } finally {
        if (live.current) setBusy(null);
      }
    },
    [ctx]
  );

  const save = (data: AppResponseData, part?: "individual" | "together", after?: () => void) =>
    run(
      "save",
      () =>
        sendExercise({
          action: "save",
          courseId: ctx.courseId,
          lessonId: ctx.lessonId,
          exerciseId: ctx.exerciseId,
          part,
          data,
        }),
      after
    );

  /** exerciseId: another saved row of this exercise, e.g. a paired
      reflection's "Questions Together" answers ("<id>::together"). */
  const share = (on: boolean, exerciseId: string = ctx.exerciseId) =>
    run("share", () =>
      sendExercise({
        action: "share",
        courseId: ctx.courseId,
        lessonId: ctx.lessonId,
        exerciseId,
        share: on,
      })
    );

  return { busy, notice, save, share };
}

export function Notice({ notice }: { notice: { ok: boolean; text: string } | null }) {
  if (!notice) return null;
  return (
    <Animated.View
      entering={FadeIn.duration(400).reduceMotion(ReduceMotion.System)}
      style={styles.notice}
      accessibilityRole="alert"
    >
      {notice.ok && <CheckCircle2 size={18} color={colors.sageDark} strokeWidth={2} style={{ marginTop: 3 }} />}
      <Text style={[styles.noticeText, !notice.ok && { color: colors.error }]}>{notice.text}</Text>
    </Animated.View>
  );
}

export function PrivateLine({ children = "Private to you" }: { children?: string }) {
  return (
    <View style={styles.privateLine}>
      <Lock size={14} color={colors.muted} strokeWidth={2} />
      <Small>{children}</Small>
    </View>
  );
}

export function Question({
  label,
  hint,
  hintBox,
  children,
}: {
  label: string;
  hint?: string;
  /** Show the hint in its own "Hint" box rather than as plain text. */
  hintBox?: boolean;
  children: ReactNode;
}) {
  return (
    <View style={{ gap: 10 }}>
      <View style={{ gap: 4 }}>
        <Text style={styles.label}>{label}</Text>
        {hint && !hintBox && <Body>{hint}</Body>}
      </View>
      {hint && hintBox ? <HintBox hint={hint} /> : null}
      {children}
    </View>
  );
}

/** A gentle prompt under a Questions Together question: a small panel
   headed "Hint", so it reads as help rather than part of the question.
   White, because it sits on the tinted Together card. */
export function HintBox({ hint }: { hint: string }) {
  return (
    <View style={styles.hint}>
      <Lightbulb size={16} color={colors.sageDark} strokeWidth={2} style={{ marginTop: 3 }} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={styles.hintLabel}>Hint</Text>
        <Body>{hint}</Body>
      </View>
    </View>
  );
}

export function WriteBox({
  value,
  onChangeText,
  label,
  placeholder = "Write as much or as little as you like",
}: {
  value: string;
  onChangeText: (text: string) => void;
  label: string;
  placeholder?: string;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      multiline
      scrollEnabled={false}
      textAlignVertical="top"
      maxLength={10000}
      placeholder={placeholder}
      placeholderTextColor={colors.greyMid}
      accessibilityLabel={label}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[styles.box, focused && { borderColor: colors.sage }]}
    />
  );
}

/** 1 to 10, as ten round targets in two rows of five. */
export function Scale({
  value,
  onChange,
  low,
  high,
  label,
}: {
  value: number | undefined;
  onChange: (value: number) => void;
  low?: string;
  high?: string;
  label: string;
}) {
  return (
    <View style={{ gap: 8 }}>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.scale}>
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
          const on = value === n;
          return (
            <Pressable
              key={n}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${n} out of 10`}
              onPress={() => {
                tap();
                onChange(n);
              }}
              style={[styles.scaleDot, on && styles.scaleDotOn]}
            >
              <Text style={[styles.scaleNumber, on && { color: colors.cream }]}>{n}</Text>
            </Pressable>
          );
        })}
      </View>
      {(low || high) && (
        <View style={styles.scaleEnds}>
          <Small style={{ flex: 1 }}>{low ? `1 · ${low}` : ""}</Small>
          <Small style={{ flex: 1, textAlign: "right" }}>{high ? `10 · ${high}` : ""}</Small>
        </View>
      )}
    </View>
  );
}

/** Options to tap: one answer, or several. */
export function Options({
  options,
  chosen,
  onChange,
  multiple,
  label,
}: {
  options: { value: string; label: string }[];
  chosen: string[];
  onChange: (chosen: string[]) => void;
  multiple?: boolean;
  label: string;
}) {
  return (
    <View accessibilityRole={multiple ? undefined : "radiogroup"} accessibilityLabel={label} style={{ gap: 10 }}>
      {options.map((option) => {
        // A choice written *Like this* is a small bold heading over the
        // tick boxes after it, not a tick box (the website does the same).
        const t = option.value.trim();
        if (t.length > 2 && t.startsWith("*") && t.endsWith("*") && !t.startsWith("**")) {
          return (
            <Text key={option.value} style={styles.optionHeading} accessibilityRole="header">
              {t.slice(1, -1).trim()}
            </Text>
          );
        }
        const on = chosen.includes(option.value);
        return (
          <Pressable
            key={option.value}
            accessibilityRole={multiple ? "checkbox" : "radio"}
            accessibilityState={multiple ? { checked: on } : { selected: on }}
            onPress={() => {
              tap();
              if (!multiple) onChange([option.value]);
              else onChange(on ? chosen.filter((v) => v !== option.value) : [...chosen, option.value]);
            }}
            style={[styles.option, on && styles.optionOn]}
          >
            <View style={[styles.mark, multiple && { borderRadius: radius.input }, on && styles.markOn]}>
              {on && <Check size={14} color={colors.cream} strokeWidth={3} />}
            </View>
            <Text style={[styles.optionText, on && { color: colors.charcoal }]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Sharing with a partner: one deliberate act, always reversible. */
export function SharePanel({
  saved,
  shared,
  partnerName,
  note,
  busy,
  onShare,
}: {
  saved: boolean;
  shared: boolean;
  partnerName: string | null;
  note?: string;
  busy: boolean;
  onShare: (on: boolean) => void;
}) {
  const first = partnerName?.trim().split(/\s+/)[0] ?? null;
  return (
    <View style={styles.share}>
      <View style={styles.shareHead}>
        <HeartHandshake size={18} color={colors.sageDark} strokeWidth={2} />
        <Text style={styles.shareTitle}>
          {shared && first ? `Shared with ${first}` : "Sharing is your choice"}
        </Text>
      </View>
      {!first ? (
        <Body>
          This stays private to you. Sharing becomes possible once you and a partner have linked
          your accounts.
        </Body>
      ) : !saved ? (
        <Body>Save your answers first. You can then choose whether to share them with {first}.</Body>
      ) : (
        <>
          <Body>
            {shared
              ? `You and ${first} can read each other's answers once you have both shared. You can stop sharing at any time.`
              : `${note ?? `This is private to you unless you choose to share it with ${first}.`} You will see each other's answers only once you have both shared.`}
          </Body>
          <Button
            label={shared ? "Stop sharing" : `Share with ${first}`}
            variant="secondary"
            arrow={false}
            loading={busy}
            onPress={() => onShare(!shared)}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  optionHeading: { fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 22, color: colors.charcoal, marginTop: 8 },
  notice: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  noticeText: { flex: 1, fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.sageDark },
  privateLine: { flexDirection: "row", alignItems: "center", gap: 6 },
  label: { fontFamily: fonts.bodyMedium, fontSize: 17, lineHeight: 25, color: colors.charcoal },
  hint: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.sageLight,
    borderRadius: radius.panel,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  hintLabel: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    letterSpacing: 1.6,
    textTransform: "uppercase",
    color: colors.sageDark,
  },
  box: {
    minHeight: 120,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.greyLight,
    borderRadius: radius.input,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 12,
    fontFamily: fonts.body,
    fontSize: 17,
    lineHeight: 26,
    color: colors.charcoal,
  },
  scale: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "space-between" },
  scaleDot: {
    width: "17.5%",
    minHeight: touch,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.greyLight,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  scaleDotOn: { backgroundColor: colors.sageDark, borderColor: colors.sageDark },
  scaleNumber: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.charcoal },
  scaleEnds: { flexDirection: "row", gap: 12 },
  option: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: radius.card,
    borderWidth: 1.5,
    borderColor: colors.greyLight,
    backgroundColor: colors.white,
  },
  optionOn: { borderColor: colors.sageDark, backgroundColor: colors.sagePale },
  optionText: { flex: 1, fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.muted },
  mark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.greyMid,
    alignItems: "center",
    justifyContent: "center",
  },
  markOn: { backgroundColor: colors.sageDark, borderColor: colors.sageDark },
  share: {
    backgroundColor: colors.sagePale,
    borderWidth: 1,
    borderColor: "rgba(196,217,198,0.5)",
    borderRadius: radius.card,
    padding: space.xl,
    gap: 12,
  },
  shareHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  shareTitle: { fontFamily: fonts.bodyMedium, fontSize: 17, color: colors.charcoal },
});
