import { useState } from "react";
import { router } from "expo-router";
import { Field, FormScreen, Message } from "@/components/Form";
import { Body, Button, Card } from "@/components/ui";
import { friendlyError, requestPasswordReset } from "@/lib/api";
import { colors } from "@/theme";

/* Asks for a reset email without leaving the app. */
export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  async function submit() {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      setSent(await requestPasswordReset(email.trim()));
    } catch (error) {
      setProblem(friendlyError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <FormScreen
      eyebrow="Your Account"
      title="Reset Your Password"
      lede="Tell us the email address you use with us, and we will send you a link to choose a new password."
    >
      {sent ? (
        <Card tinted style={{ gap: 16 }}>
          <Body style={{ color: colors.charcoal }}>{sent}</Body>
          <Body>
            Open the link in that email to choose your new password, then come back here to sign in.
            The link works for one hour.
          </Body>
          <Button label="Back to Sign In" onPress={() => router.back()} />
        </Card>
      ) : (
        <>
          <Field
            label="Email Address"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            inputMode="email"
            returnKeyType="send"
            onSubmitEditing={submit}
            placeholder="you@example.com"
          />
          <Message>{problem}</Message>
          <Button label="Send the Link" onPress={submit} loading={busy} />
        </>
      )}
    </FormScreen>
  );
}
