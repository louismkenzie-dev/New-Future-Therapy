import { useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronLeft } from "lucide-react-native";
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
