import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { HeartHandshake, MessageSquareText, Phone, type LucideIcon } from "lucide-react-native";
import { Body, Button, Card, Heading, Small } from "@/components/ui";
import { colors, fonts, radius, touch } from "@/theme";

/* The urgent-support card. Fixed app content, copied from the website's
   approved crisis screen (src/components/reflections/CrisisScreen.tsx in
   the repository root), so a helpline can never be improvised by a model.
   Keep the two in step when the practice reviews its signposting. */

const CONTACTS: { icon: LucideIcon; name: string; detail: string; url: string; label: string }[] = [
  { icon: Phone, name: "999", detail: "If you or someone else is in immediate danger.", url: "tel:999", label: "Call 999" },
  {
    icon: Phone,
    name: "Samaritans, 116 123",
    detail: "Free, 24 hours a day, every day.",
    url: "tel:116123",
    label: "Call Samaritans on 116 123",
  },
  {
    icon: Phone,
    name: "NHS 111, option 2",
    detail: "Urgent mental-health support.",
    url: "tel:111",
    label: "Call NHS 111",
  },
  {
    icon: MessageSquareText,
    name: "Shout, text 85258",
    detail: "Free, confidential, 24/7 text support.",
    url: "sms:85258",
    label: "Text Shout on 85258",
  },
  {
    icon: Phone,
    name: "National Domestic Abuse Helpline, 0808 2000 247",
    detail: "Free, 24 hours, if you are frightened of someone close to you.",
    url: "tel:08082000247",
    label: "Call the National Domestic Abuse Helpline",
  },
];

export function SupportCard({
  onClose,
  urgent,
  from = "reflections",
}: {
  onClose: () => void;
  urgent?: boolean;
  /** Where it is opened: Reflections, Take a closer look, or the calm-down tool. */
  from?: "reflections" | "closer-look" | "calm";
}) {
  return (
    <Card style={styles.card}>
      <Heading size={28}>{urgent ? "Support from a person" : "Support is available"}</Heading>
      <Body>
        {urgent
          ? `Thank you for telling me. ${from === "closer-look" ? "Take a closer look" : "Reflections"} cannot help in an emergency and cannot assess risk. Support from a person is the right next step, and you deserve that support now.`
          : from === "calm" || from === "closer-look"
            ? "This app is a companion to the course, not emergency support. If you need to talk to someone, these services are free and confidential."
            : "Reflections is a companion to the course, not emergency support. If you need to talk to someone, these services are free and confidential."}
      </Body>
      <View style={{ gap: 8 }}>
        {CONTACTS.map(({ icon: Icon, name, detail, url, label }) => (
          <Pressable
            key={name}
            accessibilityRole="link"
            accessibilityLabel={label}
            onPress={() => void Linking.openURL(url)}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.sagePale }]}
          >
            <Icon size={20} color={colors.sageDark} strokeWidth={2} style={{ marginTop: 2 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{name}</Text>
              <Small>{detail}</Small>
            </View>
          </Pressable>
        ))}
      </View>
      <View style={styles.note}>
        <HeartHandshake size={20} color={colors.sage} strokeWidth={2} style={{ marginTop: 2 }} />
        <Small style={{ flex: 1 }}>
          If you can, consider reaching out to someone you trust. You are in control of what happens next, and you
          can return to the course whenever you feel ready.
        </Small>
      </View>
      <Button label="I am okay to close this for now" variant="secondary" arrow={false} onPress={onClose} />
    </Card>
  );
}

/** A quieter note, shown under a reply when a message suggests someone may
   be struggling but is not in immediate danger. */
export function SupportNote({ onOpen }: { onOpen: () => void }) {
  return (
    <Card tinted style={styles.noteCard}>
      <Small style={{ color: colors.charcoal }}>
        It sounds as though things may be hard right now. Reflections cannot give the support a person can. If it
        would help to talk to someone, free and confidential support is available.
      </Small>
      <Button label="See support options" variant="secondary" onPress={onOpen} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 16, borderColor: colors.sageLight },
  row: {
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-start",
    minHeight: touch,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: radius.panel,
  },
  name: { fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 22, color: colors.charcoal },
  note: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  noteCard: { gap: 12, padding: 20 },
});
