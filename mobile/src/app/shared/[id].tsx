import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Ear, Heart, MessageCircle, Sparkles, type LucideIcon } from "lucide-react-native";
import { Field, FormScreen, Message } from "@/components/Form";
import { Loading } from "@/components/States";
import { Body, Button, Card, Eyebrow, Small } from "@/components/ui";
import { friendlyError, type AppReactionType } from "@/lib/api";
import { done, tap } from "@/lib/haptics";
import { useTogether } from "@/lib/together";
import { colors, fonts, radius } from "@/theme";

/* Something a partner chose to share, and a gentle way to respond: the
   website's four responses, one tap each, with an optional reply. */

const RESPONSES: { type: AppReactionType; label: string; icon: LucideIcon }[] = [
  { type: "i_hear_you", label: "I hear you", icon: Ear },
  { type: "thank_you", label: "Thank you for sharing", icon: Heart },
  { type: "this_moved_me", label: "This moved me", icon: Sparkles },
  { type: "lets_talk", label: "I would love to talk about this", icon: MessageCircle },
];

export default function SharedItem() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, refresh, send } = useTogether();
  const item = data?.shared.find((s) => s.responseId === id);
  const partner = data?.partner?.name ?? "Your partner";

  const [chosen, setChosen] = useState<AppReactionType | null>(item?.reaction?.type ?? null);
  const [reply, setReply] = useState(item?.reaction?.reply ?? "");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!data) void refresh();
  }, [data, refresh]);
  useEffect(() => {
    if (item?.reaction) {
      setChosen((c) => c ?? item.reaction!.type);
      setReply((r) => r || item.reaction!.reply || "");
    }
  }, [item?.reaction]);

  if (!data) return <Loading />;
  if (!item) {
    return (
      <FormScreen eyebrow="Shared with you" title="Not showing at the moment" lede={`You can read ${partner}'s answers here while you are both sharing yours.`}>
        <View />
      </FormScreen>
    );
  }

  async function respond(type: AppReactionType) {
    setBusy(true);
    setNote(null);
    try {
      const message = await send({ action: "react", responseId: item!.responseId, reaction: type, reply: reply.trim() || undefined });
      setChosen(type);
      setNote({ ok: true, text: message });
      done();
    } catch (error) {
      setNote({ ok: false, text: friendlyError(error) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <FormScreen eyebrow={item.moduleTitle} title={item.exerciseTitle} lede={`Shared by ${partner}. Read it twice: once to react, once to understand.`}>
      {item.items.map((pair, i) => (
        <Card key={i} style={{ gap: 10 }}>
          <Eyebrow>{pair.prompt}</Eyebrow>
          <Body style={{ color: colors.charcoal, fontSize: 18, lineHeight: 30 }}>{pair.answer}</Body>
        </Card>
      ))}

      <Card tinted style={{ gap: 14 }}>
        <Eyebrow>Respond gently</Eyebrow>
        <View style={{ gap: 8 }}>
          {RESPONSES.map(({ type, label, icon: Icon }) => {
            const on = chosen === type;
            return (
              <Pressable
                key={type}
                accessibilityRole="button"
                accessibilityState={{ selected: on, disabled: busy }}
                disabled={busy}
                onPress={() => {
                  tap();
                  void respond(type);
                }}
                style={({ pressed }) => [styles.response, on && styles.responseOn, pressed && { borderColor: colors.sageLight }]}
              >
                <Icon size={20} color={on ? colors.cream : colors.sageDark} strokeWidth={2} />
                <Text style={[styles.responseText, on && { color: colors.cream }]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
        <Field
          label="A few words back"
          optional
          value={reply}
          onChangeText={setReply}
          multiline
          style={{ minHeight: 110, paddingTop: 14, textAlignVertical: "top" }}
          hint="Optional. Sent with the response you choose."
        />
        {chosen && reply.trim() !== (item.reaction?.reply ?? "") && (
          <Button label="Send your words" variant="secondary" loading={busy} onPress={() => void respond(chosen)} />
        )}
        <Message ok={note?.ok}>{note?.text}</Message>
        <Small>{partner} will see your response on the website and in the app.</Small>
      </Card>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  response: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.greyLight,
    backgroundColor: colors.white,
  },
  responseOn: { backgroundColor: colors.sageDark, borderColor: colors.sageDark },
  responseText: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.charcoal, flexShrink: 1 },
});
