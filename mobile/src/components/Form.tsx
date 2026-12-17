import { useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Check, ChevronDown, ChevronLeft } from "lucide-react-native";
import { Body, Eyebrow, Heading } from "@/components/ui";
import { tap } from "@/lib/haptics";
import { colors, fonts, gutter, radius, touch } from "@/theme";

/* Form pieces shared by the screens that ask for a few details: the
   uppercase tracked label over a white field, and a screen with a
   sage-pale header band and a way back. */

export function Field({
  label,
  optional,
  hint,
  ...input
}: TextInputProps & { label: string; optional?: boolean; hint?: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.label}>
        {label}
        {optional ? <Text style={styles.optional}>  Optional</Text> : null}
      </Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.greyMid}
        {...input}
        onFocus={(e) => {
          setFocused(true);
          input.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          input.onBlur?.(e);
        }}
        style={[styles.input, focused && { borderColor: colors.sage }, input.style]}
      />
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export interface SelectOption {
  value: string;
  label: string;
}

/** A field that opens a sheet of choices, the app's drop-down. The first
   choice is always "Not chosen", so every answer can be taken back. */
export function Select({
  label,
  optional,
  hint,
  value,
  options,
  onChange,
}: {
  label: string;
  optional?: boolean;
  hint?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const all: SelectOption[] = [{ value: "", label: "Not chosen" }, ...options];
  const current = all.find((o) => o.value === value) ?? all[0];
  const pick = (v: string) => {
    tap();
    onChange(v);
    setOpen(false);
  };
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.label}>
        {label}
        {optional ? <Text style={styles.optional}>  Optional</Text> : null}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current.label}`}
        accessibilityHint="Opens a list of choices"
        onPress={() => {
          tap();
          setOpen(true);
        }}
        style={({ pressed }) => [styles.input, styles.select, (pressed || open) && { borderColor: colors.sage }]}
      >
        <Text style={[styles.selectText, !current.value && { color: colors.muted }]} numberOfLines={1}>
          {current.label}
        </Text>
        <ChevronDown size={20} color={colors.muted} strokeWidth={2} />
      </Pressable>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable accessibilityLabel="Close" style={styles.scrim} onPress={() => setOpen(false)} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.grabber} />
          <Text style={[styles.label, { textAlign: "center", marginBottom: 8 }]}>{label}</Text>
          <ScrollView style={{ maxHeight: 460 }}>
            {all.map((o) => {
              const chosen = o.value === current.value;
              return (
                <Pressable
                  key={o.value || "none"}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: chosen }}
                  onPress={() => pick(o.value)}
                  style={({ pressed }) => [styles.choice, (pressed || chosen) && { backgroundColor: colors.sagePale }]}
                >
                  <Text style={[styles.choiceText, chosen && { color: colors.sageDark, fontFamily: fonts.bodyMedium }]}>
                    {o.label}
                  </Text>
                  {chosen ? <Check size={20} color={colors.sageDark} strokeWidth={2} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

export function Message({ ok, children }: { ok?: boolean; children: string | null | undefined }) {
  if (!children) return null;
  return (
    <Text accessibilityRole="alert" style={[styles.message, ok && { color: colors.sageDark }]}>
      {children}
    </Text>
  );
}

export function FormScreen({
  eyebrow,
  title,
  lede,
  children,
}: {
  eyebrow: string;
  title: string;
  lede?: string;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.cream }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.band, { paddingTop: insets.top + 64 }]}>
          <Eyebrow style={{ textAlign: "center" }}>{eyebrow}</Eyebrow>
          <Heading size={40} style={{ textAlign: "center" }}>
            {title}
          </Heading>
          {lede ? <Body style={{ textAlign: "center" }}>{lede}</Body> : null}
        </View>
        <View style={styles.body}>{children}</View>
      </ScrollView>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        hitSlop={8}
        onPress={() => {
          tap();
          if (router.canGoBack()) router.back();
          else router.replace("/");
        }}
        style={({ pressed }) => [styles.back, { top: insets.top + 8 }, pressed && { backgroundColor: colors.sageLight }]}
      >
        <ChevronLeft size={22} color={colors.sageDark} strokeWidth={2} />
      </Pressable>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    letterSpacing: 1.8,
    textTransform: "uppercase",
    color: colors.charcoal,
  },
  optional: { fontFamily: fonts.body, letterSpacing: 0.4, textTransform: "none", color: colors.muted },
  input: {
    minHeight: 56,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.greyLight,
    backgroundColor: colors.white,
    paddingHorizontal: 16,
    fontFamily: fonts.body,
    fontSize: 17,
    color: colors.charcoal,
  },
  select: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  selectText: { flex: 1, fontFamily: fonts.body, fontSize: 17, color: colors.charcoal },
  scrim: { flex: 1, backgroundColor: "rgba(45, 41, 38, 0.35)" },
  sheet: {
    backgroundColor: colors.cream,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingTop: 10,
    paddingHorizontal: gutter,
  },
  grabber: { alignSelf: "center", width: 40, height: 4, borderRadius: radius.pill, backgroundColor: colors.greyLight, marginBottom: 14 },
  choice: {
    minHeight: touch,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: radius.panel,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  choiceText: { flex: 1, fontFamily: fonts.body, fontSize: 17, lineHeight: 24, color: colors.charcoal },
  hint: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: colors.muted },
  message: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.error },
  band: { backgroundColor: colors.sagePale, paddingHorizontal: gutter, paddingBottom: 32, alignItems: "center", gap: 12 },
  body: { paddingHorizontal: gutter, paddingTop: 28, gap: 20, width: "100%", maxWidth: 520, alignSelf: "center" },
  back: {
    position: "absolute",
    left: gutter - 4,
    width: touch,
    height: touch,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.greyLight,
    alignItems: "center",
    justifyContent: "center",
  },
});

/** A tick box with its sentence beside it, for consent. */
export function Tick({ checked, onToggle, children }: { checked: boolean; onToggle: () => void; children: string }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={() => {
        tap();
        onToggle();
      }}
      style={({ pressed }) => [tickStyles.row, pressed && { backgroundColor: colors.sageLight }]}
    >
      <View style={[tickStyles.box, checked && tickStyles.boxOn]}>
        {checked && <Check size={16} color={colors.cream} strokeWidth={3} />}
      </View>
      <Body style={{ flex: 1, color: colors.charcoal }}>{children}</Body>
    </Pressable>
  );
}

const tickStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    minHeight: touch,
    padding: 14,
    borderRadius: radius.panel,
    backgroundColor: colors.sagePale,
    borderWidth: 1,
    borderColor: "rgba(196, 217, 198, 0.5)",
  },
  box: {
    width: 26,
    height: 26,
    borderRadius: radius.input,
    borderWidth: 1.5,
    borderColor: colors.sage,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  boxOn: { backgroundColor: colors.sageDark, borderColor: colors.sageDark },
});
