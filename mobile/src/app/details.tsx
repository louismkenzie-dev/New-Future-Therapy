import { useEffect, useState } from "react";
import { View } from "react-native";
import { Field, FormScreen, Message } from "@/components/Form";
import { Loading } from "@/components/States";
import { Body, Button, Card, Eyebrow, Heading } from "@/components/ui";
import { friendlyError, getAccount, sendAccount, type AppAccount } from "@/lib/api";
import { useSession } from "@/lib/session";

/* Name, pronouns and password, changed in the app. */
export default function Details() {
  const { refreshHome } = useSession();
  const [account, setAccount] = useState<AppAccount | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [name, setName] = useState("");
  const [pronouns, setPronouns] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<"profile" | "password" | null>(null);
  const [note, setNote] = useState<{ on: "profile" | "password"; ok: boolean; text: string } | null>(null);

  useEffect(() => {
    getAccount()
      .then((a) => {
        setAccount(a);
        setName(a.displayName);
        setPronouns(a.pronouns);
      })
      .catch(setLoadError);
  }, []);

  if (!account) {
    return loadError ? (
      <FormScreen eyebrow="Your Account" title="Your Details" lede={friendlyError(loadError)}>
        <View />
      </FormScreen>
    ) : (
      <Loading />
    );
  }

  async function saveProfile() {
    setBusy("profile");
    setNote(null);
    try {
      const result = await sendAccount({ action: "profile", name: name.trim(), pronouns: pronouns.trim() });
      setAccount(result.account);
      setNote({ on: "profile", ok: true, text: result.message });
      void refreshHome();
    } catch (error) {
      setNote({ on: "profile", ok: false, text: friendlyError(error) });
    } finally {
      setBusy(null);
    }
  }

  async function savePassword() {
    setBusy("password");
    setNote(null);
    try {
      const result = await sendAccount({ action: "password", password });
      setPassword("");
      setNote({ on: "password", ok: true, text: result.message });
    } catch (error) {
      setNote({ on: "password", ok: false, text: friendlyError(error) });
    } finally {
      setBusy(null);
    }
  }

  return (
    <FormScreen eyebrow="Your Account" title="Your Details" lede={`You are signed in as ${account.email}.`}>
      <Card style={{ gap: 20 }}>
        <View style={{ gap: 6 }}>
          <Eyebrow>Who You Are</Eyebrow>
          <Heading size={26}>How We Address You</Heading>
        </View>
        <Field label="Your Name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" maxLength={100} />
        <Field
          label="Pronouns"
          optional
          value={pronouns}
          onChangeText={setPronouns}
          autoCapitalize="none"
          maxLength={50}
          hint="Share these only if you would like to. We use them to address you as you wish."
        />
        {note?.on === "profile" && <Message ok={note.ok}>{note.text}</Message>}
        <Button label="Save My Details" arrow={false} onPress={saveProfile} loading={busy === "profile"} />
      </Card>

      <Card style={{ gap: 20 }}>
        <View style={{ gap: 6 }}>
          <Eyebrow>Your Programme</Eyebrow>
          <Heading size={26}>{account.plan}</Heading>
        </View>
      </Card>

      <Card style={{ gap: 20 }}>
        <View style={{ gap: 6 }}>
          <Eyebrow>Signing In</Eyebrow>
          <Heading size={26}>Change Your Password</Heading>
          <Body>Choose a password of at least eight characters. We will email you to confirm the change.</Body>
        </View>
        <Field
          label="New Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          maxLength={200}
        />
        {note?.on === "password" && <Message ok={note.ok}>{note.text}</Message>}
        <Button label="Change My Password" variant="secondary" arrow={false} onPress={savePassword} loading={busy === "password"} />
      </Card>
    </FormScreen>
  );
}
