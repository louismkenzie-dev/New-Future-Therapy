import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { MailCheck } from "lucide-react-native";
import { Field, FormScreen, Message, Tick } from "@/components/Form";
import { Body, Button, Card, Eyebrow, Heading, Small } from "@/components/ui";
import { friendlyError, signUp } from "@/lib/api";
import { SITE_URL } from "@/lib/config";
import { supabase } from "@/lib/supabase";
import { colors, fonts } from "@/theme";

/* Create an account in the app: the same fields and rules as the website's
   sign-up (/api/app/signup). Nothing is sold here. A new account signs in
   and sees its programme once it has one. It can be deleted from Account
   at any time. */

function openPage(path: string) {
  void WebBrowser.openBrowserAsync(`${SITE_URL}${path}`, { controlsColor: colors.sageDark });
}

export default function CreateAccount() {
  const [name, setName] = useState("");
  const [pronouns, setPronouns] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [adult, setAdult] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);

  async function submit() {
    if (busy) return;
    if (!name.trim() || !email.trim() || !password) {
      setError("Please fill in your name, email address and a password.");
      return;
    }
    if (password.length < 8) {
      setError("Please choose a password of at least eight characters.");
      return;
    }
    if (!adult) {
      setError("Please confirm that you are 18 or over.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await signUp({
        name: name.trim(),
        pronouns: pronouns.trim(),
        email: email.trim().toLowerCase(),
        password,
        adult,
      });
      if (result.status === "signed-in") {
        // The session listener takes the app on to the programme.
        await supabase.auth.setSession({
          access_token: result.session.accessToken,
          refresh_token: result.session.refreshToken,
        });
        return;
      }
      setConfirm(result.message);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }

  if (confirm) {
    return (
      <FormScreen eyebrow="Create an account" title="Check your email">
        <Card style={{ gap: 16, alignItems: "center" }}>
          <MailCheck size={28} color={colors.sageDark} strokeWidth={2} />
          <Body style={{ textAlign: "center" }}>{confirm}</Body>
          <Button label="Go to sign in" onPress={() => router.replace("/sign-in")} />
        </Card>
      </FormScreen>
    );
  }

  return (
    <FormScreen
      eyebrow="Create an account"
      title="Welcome"
      lede="Create your own account. Each partner has a separate one, so what you write stays private to you unless you choose to share it."
    >
      <Card style={{ gap: 20 }}>
        <View style={{ gap: 6 }}>
          <Eyebrow>About you</Eyebrow>
          <Heading size={26}>Your details</Heading>
        </View>
        <Field label="Your name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" maxLength={100} />
        <Field
          label="Pronouns"
          optional
          value={pronouns}
          onChangeText={setPronouns}
          maxLength={50}
          autoCapitalize="none"
          placeholder="For example, she/her, he/him, they/them"
          hint="Share these only if you would like to. We use them to address you as you wish."
        />
        <Field
          label="Email address"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          inputMode="email"
          textContentType="username"
          maxLength={254}
        />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          maxLength={200}
          hint="At least eight characters."
        />
        <Tick checked={adult} onToggle={() => setAdult((v) => !v)}>
          I am 18 or over.
        </Tick>
        {error && <Message>{error}</Message>}
        <Button label="Create my account" onPress={() => void submit()} loading={busy} />
        <Small style={{ textAlign: "center" }}>
          By creating an account you agree to our{" "}
          <Text style={linkStyle} accessibilityRole="link" onPress={() => openPage("/app-view/terms")}>
            Terms
          </Text>
          . Our{" "}
          <Text style={linkStyle} accessibilityRole="link" onPress={() => openPage("/app-view/privacy-policy")}>
            Privacy policy
          </Text>{" "}
          explains how we look after your details. You can delete your account at any time.
        </Small>
      </Card>
      <Pressable accessibilityRole="link" onPress={() => router.replace("/sign-in")} style={{ minHeight: 48, justifyContent: "center" }}>
        <Text style={[linkStyle, { textAlign: "center", fontSize: 15 }]}>I already have an account</Text>
      </Pressable>
    </FormScreen>
  );
}

const linkStyle = { fontFamily: fonts.bodyMedium, color: colors.sageDark, textDecorationLine: "underline" as const };
