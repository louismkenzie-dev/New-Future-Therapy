import { useEffect, useState } from "react";
import { Alert, View } from "react-native";
import { Trash2 } from "lucide-react-native";
import { Field, FormScreen, Message } from "@/components/Form";
import { Body, Button, Card, Eyebrow, Heading, Small } from "@/components/ui";
import { deleteAccount, friendlyError, getAccount, type AppAccount } from "@/lib/api";
import { useSession } from "@/lib/session";

/* Delete my account (App Store guideline 5.1.1(v)). Says plainly what goes,
   what stays with the payment provider, and what it means for a linked
   partner, then asks for the password and a last confirmation. The website
   checks the password again before deleting (/api/app/account/delete). */

export default function DeleteAccount() {
  const { signOut } = useSession();
  const [account, setAccount] = useState<AppAccount | null>(null);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    getAccount().then(setAccount).catch(() => undefined);
  }, []);

  const partner = account?.couple?.partnerName ?? null;

  async function remove() {
    setBusy(true);
    setNote(null);
    try {
      const result = await deleteAccount(password);
      setPassword("");
      setDone(result.message);
    } catch (error) {
      setNote(friendlyError(error));
    } finally {
      setBusy(false);
    }
  }

  function confirm() {
    if (!password) {
      setNote("Please enter your password to confirm.");
      return;
    }
    Alert.alert(
      "Delete your account?",
      "This cannot be undone. Your account and everything in it will be deleted straight away.",
      [
        { text: "Keep my account", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => void remove() },
      ]
    );
  }

  if (done) {
    return (
      <FormScreen eyebrow="Your account" title="Your account has been deleted">
        <Card style={{ gap: 16, alignItems: "center" }}>
          <Body style={{ textAlign: "center" }}>
            {done} Thank you for spending this time with us. If you ever want to come back, you are always welcome.
          </Body>
          <Button label="Close" arrow={false} onPress={() => void signOut()} />
        </Card>
      </FormScreen>
    );
  }

  return (
    <FormScreen
      eyebrow="Your account"
      title="Delete my account"
      lede="You can delete your account at any time. Please read what this means first."
    >
      <Card style={{ gap: 14 }}>
        <Eyebrow>What we delete</Eyebrow>
        <Body>
          Your account and sign-in, your details, your progress through the programme, your answers to every exercise,
          your Our journey entries, your check-ins, and your reminder and sharing settings. You will lose access to the
          programme on the app and on the website.
        </Body>
        <Eyebrow style={{ marginTop: 6 }}>What we keep</Eyebrow>
        <Body>
          Records of any payment stay with our payment provider, Stripe, for as long as the law requires. Messages you
          sent us through Contact us are kept as our privacy policy describes.
        </Body>
        {partner ? (
          <>
            <Eyebrow style={{ marginTop: 6 }}>Your partner</Eyebrow>
            <Body>
              You are linked with {partner}. Deleting your account ends that link, and anything you shared with them is
              no longer shown. If their access to the programme comes through your account, they will lose it too.
            </Body>
          </>
        ) : null}
      </Card>

      <Card style={{ gap: 20 }}>
        <View style={{ gap: 6 }}>
          <Eyebrow>Confirm</Eyebrow>
          <Heading size={26}>Enter your password</Heading>
          <Body>This makes sure it is you. Deleting cannot be undone.</Body>
        </View>
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          textContentType="password"
          maxLength={200}
        />
        {note && <Message>{note}</Message>}
        <Button
          label="Delete my account"
          icon={Trash2}
          arrow={false}
          onPress={confirm}
          loading={busy}
        />
        <Small>If you would rather take a break, you can simply sign out. Everything will be here when you come back.</Small>
      </Card>
    </FormScreen>
  );
}
