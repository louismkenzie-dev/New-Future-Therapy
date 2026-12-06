import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Check, Lock } from "lucide-react-native";
import { Field, FormScreen, Message, Select, type SelectOption } from "@/components/Form";
import { Loading } from "@/components/States";
import { Body, Button, Card, Eyebrow, Heading, Small } from "@/components/ui";
import { tap } from "@/lib/haptics";
import { colors, radius, touch } from "@/theme";
import { friendlyError, getAccount, sendAccount, type AppAccount } from "@/lib/api";
import { useSession } from "@/lib/session";

/* Name, pronouns, gender and orientation, and password, changed in the
   app. Pronouns are a pick-list with "self-describe"; gender and sexual
   orientation are optional, private to the member and kept only with their
   explicit consent (src/lib/identity.ts in the repository root). */

const PRONOUNS_PREFER_NOT = "prefer not to say";

type Identity = { gender: string; genderDescription: string; orientation: string; orientationDescription: string };
const NO_IDENTITY: Identity = { gender: "", genderDescription: "", orientation: "", orientationDescription: "" };
export default function Details() {
  const { refreshHome } = useSession();
  const [account, setAccount] = useState<AppAccount | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [name, setName] = useState("");
  const [pronounChoice, setPronounChoice] = useState("");
  const [ownPronouns, setOwnPronouns] = useState("");
  const [identity, setIdentity] = useState<Identity>(NO_IDENTITY);
  const [consent, setConsent] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<"profile" | "identity" | "identity-remove" | "password" | null>(null);
  const [note, setNote] = useState<{ on: "profile" | "identity" | "password"; ok: boolean; text: string } | null>(null);

  function load(a: AppAccount) {
    setAccount(a);
    setName(a.displayName);
    const p = a.pronouns.trim();
    const listed = a.choices.pronouns.find((o) => o.value === p.toLowerCase());
    const choice = !p ? "" : p.toLowerCase() === PRONOUNS_PREFER_NOT ? PRONOUNS_PREFER_NOT : (listed?.value ?? a.choices.selfDescribe.value);
    setPronounChoice(choice);
    setOwnPronouns(choice === a.choices.selfDescribe.value ? p : "");
    setIdentity(a.identity?.answers ?? NO_IDENTITY);
    setConsent(Boolean(a.identity?.consentedAt));
  }

  useEffect(() => {
    getAccount().then(load).catch(setLoadError);
  }, []);

  if (!account) {
    return loadError ? (
      <FormScreen eyebrow="Your account" title="Your details" lede={friendlyError(loadError)}>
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
      const pronouns = pronounChoice === account?.choices.selfDescribe.value ? ownPronouns.trim() : pronounChoice;
      const result = await sendAccount({ action: "profile", name: name.trim(), pronouns });
      setAccount(result.account);
      setNote({ on: "profile", ok: true, text: result.message });
      void refreshHome();
    } catch (error) {
      setNote({ on: "profile", ok: false, text: friendlyError(error) });
    } finally {
      setBusy(null);
    }
  }

  async function saveIdentity(remove = false) {
    setBusy(remove ? "identity-remove" : "identity");
    setNote(null);
    try {
      const result = await sendAccount(
        remove ? { action: "identity-remove" } : { action: "identity", consent, ...identity }
      );
      load(result.account);
      setNote({ on: "identity", ok: true, text: result.message });
    } catch (error) {
      setNote({ on: "identity", ok: false, text: friendlyError(error) });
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

  const self = account.choices.selfDescribe.value;
  const preferNot = account.choices.preferNot.value;
  const withExtras = (options: SelectOption[]) => [...options, account.choices.selfDescribe, account.choices.preferNot];
  const sharesSomething = [identity.gender, identity.orientation].some((v) => v && v !== preferNot);
  const hasSaved = Boolean(account.identity?.answers.gender || account.identity?.answers.orientation);

  return (
    <FormScreen eyebrow="Your account" title="Your details" lede={`You are signed in as ${account.email}.`}>
      <Card style={{ gap: 20 }}>
        <View style={{ gap: 6 }}>
          <Eyebrow>Who you are</Eyebrow>
          <Heading size={26}>How we address you</Heading>
        </View>
        <Field label="Your name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" maxLength={100} />
        <Select
          label="Pronouns"
          optional
          value={pronounChoice}
          onChange={setPronounChoice}
          options={[
            ...account.choices.pronouns,
            { value: PRONOUNS_PREFER_NOT, label: account.choices.preferNot.label },
            account.choices.selfDescribe,
          ]}
          hint={
            pronounChoice === self
              ? undefined
              : "Share these only if you would like to. We use them to address you as you wish, and your partner can see them."
          }
        />
        {pronounChoice === self && (
          <Field
            label="Your pronouns"
            value={ownPronouns}
            onChangeText={setOwnPronouns}
            autoCapitalize="none"
            maxLength={50}
            placeholder="In your own words"
            hint="Share these only if you would like to. We use them to address you as you wish, and your partner can see them."
          />
        )}
        {note?.on === "profile" && <Message ok={note.ok}>{note.text}</Message>}
        <Button label="Save my details" arrow={false} onPress={saveProfile} loading={busy === "profile"} />
      </Card>

      {account.identity && (
        <Card style={{ gap: 20 }}>
          <View style={{ gap: 6 }}>
            <Eyebrow>About you</Eyebrow>
            <Heading size={26}>Gender and orientation</Heading>
          </View>
          <View style={styles.privacy}>
            <Lock size={18} color={colors.sageDark} strokeWidth={2} style={{ marginTop: 3 }} />
            <Body style={{ flex: 1 }}>{account.choices.privacyNote}</Body>
          </View>
          <Select
            label="Gender"
            optional
            value={identity.gender}
            onChange={(gender) => setIdentity((i) => ({ ...i, gender }))}
            options={withExtras(account.choices.gender)}
            hint={identity.gender === self ? undefined : "Trans, cisgender and intersex people are equally welcome to choose any option that fits."}
          />
          {identity.gender === self && (
            <Field
              label="Your gender"
              value={identity.genderDescription}
              onChangeText={(genderDescription) => setIdentity((i) => ({ ...i, genderDescription }))}
              maxLength={50}
              placeholder="In your own words"
            />
          )}
          <Select
            label="Sexual orientation"
            optional
            value={identity.orientation}
            onChange={(orientation) => setIdentity((i) => ({ ...i, orientation }))}
            options={withExtras(account.choices.orientation)}
          />
          {identity.orientation === self && (
            <Field
              label="Your sexual orientation"
              value={identity.orientationDescription}
              onChangeText={(orientationDescription) => setIdentity((i) => ({ ...i, orientationDescription }))}
              maxLength={50}
              placeholder="In your own words"
            />
          )}
          {sharesSomething && (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: consent }}
              onPress={() => {
                tap();
                setConsent((v) => !v);
              }}
              style={({ pressed }) => [styles.tickRow, pressed && { backgroundColor: colors.sageLight }]}
            >
              <View style={[styles.box, consent && styles.boxOn]}>
                {consent && <Check size={16} color={colors.cream} strokeWidth={3} />}
              </View>
              <Body style={{ flex: 1, color: colors.charcoal }}>{account.choices.consentText}</Body>
            </Pressable>
          )}
          {note?.on === "identity" && <Message ok={note.ok}>{note.text}</Message>}
          <Button
            label="Save these answers"
            arrow={false}
            onPress={() => void saveIdentity()}
            loading={busy === "identity"}
          />
          {hasSaved && (
            <Button
              label="Remove my answers"
              variant="secondary"
              arrow={false}
              onPress={() => void saveIdentity(true)}
              loading={busy === "identity-remove"}
            />
          )}
          <Small>Reflect uses these so it does not make assumptions about you. In the app, Reflect runs on your iPhone, and what you write there stays on it.</Small>
        </Card>
      )}

      <Card style={{ gap: 20 }}>
        <View style={{ gap: 6 }}>
          <Eyebrow>Your programme</Eyebrow>
          <Heading size={26}>{account.plan}</Heading>
        </View>
      </Card>

      <Card style={{ gap: 20 }}>
        <View style={{ gap: 6 }}>
          <Eyebrow>Signing in</Eyebrow>
          <Heading size={26}>Change your password</Heading>
          <Body>Choose a password of at least eight characters. We will email you to confirm the change.</Body>
        </View>
        <Field
          label="New password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          maxLength={200}
        />
        {note?.on === "password" && <Message ok={note.ok}>{note.text}</Message>}
        <Button label="Change my password" variant="secondary" arrow={false} onPress={savePassword} loading={busy === "password"} />
      </Card>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  privacy: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  tickRow: {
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
