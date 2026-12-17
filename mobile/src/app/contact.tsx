import { useEffect, useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { Mail } from "lucide-react-native";
import { Field, FormScreen, Message, Tick } from "@/components/Form";
import { Body, Button, Card, Eyebrow, Heading } from "@/components/ui";
import { friendlyError, getAccount, sendContact } from "@/lib/api";
import { colors } from "@/theme";

/* Contact us, inside the app. The message goes to the same inbox as the
   website's contact form (/api/app/contact). Name and pronouns start from
   the member's details; pronouns stay optional free text. */

/* The website form's consent wording, word for word. */
const CONSENT =
  "I consent to NewFuture Therapy processing the information I have provided in order to respond to my enquiry, as described in the Privacy & Data Protection Policy.";

export default function Contact() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [pronouns, setPronouns] = useState("");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [sent, setSent] = useState<string | null>(null);

  useEffect(() => {
    getAccount()
      .then((a) => {
        setEmail(a.email);
        setName(a.displayName);
        setPronouns(a.pronouns);
      })
      .catch(() => undefined);
  }, []);

  async function send() {
    if (!message.trim()) {
      setNote({ ok: false, text: "Please write your message." });
      return;
    }
    if (!consent) {
      setNote({ ok: false, text: "Please tick the box so we have your permission to reply." });
      return;
    }
    setBusy(true);
    setNote(null);
    try {
      const result = await sendContact({ name: name.trim(), pronouns: pronouns.trim(), message: message.trim(), consent });
      setSent(result.message);
    } catch (error) {
      setNote({ ok: false, text: friendlyError(error) });
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <FormScreen eyebrow="Contact us" title="Message sent">
        <Card style={{ gap: 16, alignItems: "center" }}>
          <Mail size={28} color={colors.sageDark} strokeWidth={2} />
          <Body style={{ textAlign: "center" }}>{sent}</Body>
          <Button label="Back to your account" arrow={false} onPress={() => router.back()} />
        </Card>
      </FormScreen>
    );
  }

  return (
    <FormScreen
      eyebrow="Contact us"
      title="Get in touch"
      lede="Questions about the programme, the app or your account are always welcome. There is no pressure, and we reply within two working days."
    >
      <Card style={{ gap: 20 }}>
        <View style={{ gap: 6 }}>
          <Eyebrow>Your message</Eyebrow>
          <Heading size={26}>How can we help?</Heading>
          {email ? <Body>We will reply to {email}.</Body> : null}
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
        />
        <Field
          label="Message"
          value={message}
          onChangeText={setMessage}
          multiline
          maxLength={5000}
          style={{ minHeight: 140, textAlignVertical: "top", paddingTop: 14 }}
        />
        <Tick checked={consent} onToggle={() => setConsent((v) => !v)}>
          {CONSENT}
        </Tick>
        {note && <Message ok={note.ok}>{note.text}</Message>}
        <Button label="Send message" onPress={() => void send()} loading={busy} />
      </Card>
      <Card tinted style={{ gap: 8 }}>
        <Eyebrow>If you need support now</Eyebrow>
        <Body>
          We are not a crisis service and may not see your message straight away. If you are in danger or need urgent
          help, call 999, or call Samaritans free on 116 123 at any time.
        </Body>
      </Card>
    </FormScreen>
  );
}
