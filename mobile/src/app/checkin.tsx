import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Check, X } from "lucide-react-native";
import { SCALES } from "@/components/CheckinChart";
import { Message } from "@/components/Form";
import { Body, Button, Eyebrow, Heading, Small } from "@/components/ui";
import { friendlyError } from "@/lib/api";
import { done, tap } from "@/lib/haptics";
import { useTogether } from "@/lib/together";
import { colors, fonts, gutter, radius, touch } from "@/theme";

/* A ten-second check-in, worded from Module 1's "How am I? How are you?
   How are we?". Five gentle steps on each question, no writing. Whether a
   partner sees it follows the member's own choice in Reminders and
   Sharing. */

const WORDS = {
  wellbeing: ["Struggling", "Low", "Okay", "Good", "Flourishing"],
  connection: ["Distant", "A little apart", "In between", "Close", "Connected"],
};

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function Steps({
  kind,
  value,
  onChange,
}: {
  kind: "wellbeing" | "connection";
  value: number | null;
  onChange: (v: number) => void;
}) {
  return (
    <View style={{ gap: 12 }}>
      <Heading size={30}>{SCALES[kind].question}</Heading>
      <View accessibilityRole="radiogroup" style={{ gap: 8 }}>
        {WORDS[kind].map((word, i) => {
          const selected = value === i + 1;
          return (
            <Pressable
              key={word}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => {
                tap();
                onChange(i + 1);
              }}
              style={[styles.step, selected && styles.stepOn]}
            >
              <View style={[styles.dot, selected && styles.dotOn]}>
                {selected && <Check size={14} color={colors.cream} strokeWidth={3} />}
              </View>
              <Text style={[styles.stepText, selected && { color: colors.charcoal, fontFamily: fonts.bodyMedium }]}>{word}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function CheckIn() {
  const insets = useSafeAreaInsets();
  const { data, send, refresh } = useTogether();
  useEffect(() => {
    if (!data) void refresh();
  }, [data, refresh]);
  const existing = data?.checkins.mine.find((c) => c.date === today());
  const [wellbeing, setWellbeing] = useState<number | null>(existing?.wellbeing ?? null);
  const [connection, setConnection] = useState<number | null>(existing?.connection ?? null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const partner = data?.partner?.name ?? null;
  const sharing = data?.settings.shareCheckins ?? false;

  async function save() {
    if (!wellbeing || !connection) return;
    setBusy(true);
    setProblem(null);
    try {
      await send({ action: "checkin", date: today(), wellbeing, connection });
      done();
      router.back();
    } catch (error) {
      setProblem(friendlyError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView contentContainerStyle={{ padding: gutter, paddingTop: 24, paddingBottom: insets.bottom + 120, gap: 28 }}>
        <View style={styles.top}>
          <Eyebrow>Check in</Eyebrow>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => router.back()} style={styles.close}>
            <X size={22} color={colors.charcoal} strokeWidth={2} />
          </Pressable>
        </View>
        <Body>
          Answer with what you genuinely notice, not what you think you should feel. Try not to overthink it.
        </Body>
        <Steps kind="wellbeing" value={wellbeing} onChange={setWellbeing} />
        <Steps kind="connection" value={connection} onChange={setConnection} />
        <Small>
          {partner
            ? sharing
              ? `${partner} can see your check-ins. You can change this in Reminders and Sharing.`
              : `Your check-ins are private to you. You can choose to share them with ${partner} in Reminders and Sharing.`
            : "Your check-ins are private to you."}
        </Small>
        <Message>{problem}</Message>
      </ScrollView>
      <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Button
          label={existing ? "Update today's check-in" : "Save my check-in"}
          onPress={() => void save()}
          loading={busy}
          disabled={!wellbeing || !connection}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  close: { width: touch, height: touch, borderRadius: touch / 2, alignItems: "center", justifyContent: "center" },
  step: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 52,
    paddingHorizontal: 16,
    borderRadius: radius.panel,
    borderWidth: 1,
    borderColor: colors.greyLight,
    backgroundColor: colors.white,
  },
  stepOn: { borderColor: colors.sage, backgroundColor: colors.sagePale },
  dot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.greyMid,
    alignItems: "center",
    justifyContent: "center",
  },
  dotOn: { backgroundColor: colors.sageDark, borderColor: colors.sageDark },
  stepText: { fontFamily: fonts.body, fontSize: 17, color: colors.muted },
  bottom: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: gutter,
    paddingTop: 12,
    backgroundColor: colors.cream,
    borderTopWidth: 1,
    borderTopColor: colors.greyLight,
  },
});
