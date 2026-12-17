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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { ChevronLeft, Eye, EyeOff } from "lucide-react-native";
import Decor from "@/components/Decor";
import Logo from "@/components/Logo";
import { Body, Button, Eyebrow, Heading, Reveal, Small } from "@/components/ui";
import { getSignupsOpen } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { colors, fonts, gutter, radius, touch } from "@/theme";

/* Sign in with the same account as the website. New accounts can be made
   in the app while the website's sign-up switch is on (Create an account).
   Nothing is sold in the app. */

export default function SignIn() {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [signupsOpen, setSignupsOpen] = useState(false);

  useEffect(() => {
    void getSignupsOpen().then(setSignupsOpen);
  }, []);

  async function submit() {
    if (busy) return;
    if (!email.trim() || !password) {
      setError("Please enter your email address and your password.");
      return;
    }
    setBusy(true);
    setError(null);
    const { error: failure } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    setBusy(false);
    if (failure) {
      setError(
        failure.status === 400
          ? "That email address and password do not match. Please try again."
          : "We could not sign you in just now. Please check your connection and try again."
      );
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.cream }}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.band, { paddingTop: insets.top + 36 }]}>
          <Decor />
          {router.canGoBack() && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              onPress={() => router.back()}
              style={[styles.back, { top: insets.top + 4 }]}
            >
              <ChevronLeft size={22} color={colors.sageDark} strokeWidth={2} />
            </Pressable>
          )}
          <Reveal style={{ alignItems: "center", gap: 28 }}>
            <Logo scale={1.15} />
            <View style={{ alignItems: "center", gap: 12 }}>
              <Eyebrow>Couples Relationship Programme</Eyebrow>
              <Heading size={44} style={{ textAlign: "center" }}>
                Welcome back
              </Heading>
              <Body style={{ textAlign: "center", maxWidth: 320 }}>
                Sign in with the email address and password you use on our website.
              </Body>
            </View>
          </Reveal>
        </View>

        <Reveal delay={150} style={styles.form}>
          <View style={{ gap: 8 }}>
            <Text style={styles.label}>Email address</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              inputMode="email"
              textContentType="username"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              placeholder="you@example.com"
              placeholderTextColor={colors.greyMid}
              style={styles.input}
              accessibilityLabel="Email address"
            />
          </View>

          <View style={{ gap: 8 }}>
            <Text style={styles.label}>Password</Text>
            <View>
              <TextInput
                ref={passwordRef}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete="current-password"
                textContentType="password"
                returnKeyType="go"
                onSubmitEditing={submit}
                style={[styles.input, { paddingRight: 56 }]}
                accessibilityLabel="Password"
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showPassword ? "Hide password" : "Show password"}
                onPress={() => setShowPassword((v) => !v)}
                style={styles.reveal}
              >
                {showPassword ? (
                  <EyeOff size={20} color={colors.muted} strokeWidth={2} />
                ) : (
                  <Eye size={20} color={colors.muted} strokeWidth={2} />
                )}
              </Pressable>
            </View>
          </View>

          {error && (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          )}

          <Button label="Sign in" onPress={submit} loading={busy} />

          <Pressable
            accessibilityRole="link"
            onPress={() => router.push("/forgot-password")}
            style={styles.link}
          >
            <Text style={styles.linkText}>Forgotten your password?</Text>
          </Pressable>

          {signupsOpen && (
            <Pressable
              accessibilityRole="link"
              onPress={() => router.push("/create-account")}
              style={styles.link}
            >
              <Text style={styles.linkText}>New here? Create an account</Text>
            </Pressable>
          )}
        </Reveal>

        <View style={{ flex: 1 }} />
        <Small style={styles.foot}>Wakefield & Online · Registered with BACP</Small>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  band: {
    backgroundColor: colors.sagePale,
    paddingHorizontal: gutter,
    paddingBottom: 44,
    overflow: "hidden",
    borderBottomLeftRadius: radius.sheet,
    borderBottomRightRadius: radius.sheet,
  },
  back: {
    position: "absolute",
    left: gutter - 6,
    width: touch,
    height: touch,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  form: { paddingHorizontal: gutter, paddingTop: 32, gap: 20, width: "100%", maxWidth: 480, alignSelf: "center" },
  label: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    letterSpacing: 1.8,
    textTransform: "uppercase",
    color: colors.charcoal,
  },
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
  reveal: {
    position: "absolute",
    right: 4,
    top: 4,
    width: touch,
    height: touch,
    alignItems: "center",
    justifyContent: "center",
  },
  error: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.error },
  link: { minHeight: touch, alignItems: "center", justifyContent: "center" },
  linkText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.sageDark },
  foot: { textAlign: "center", paddingTop: 24, paddingHorizontal: gutter },
});
