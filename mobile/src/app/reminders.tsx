import { useEffect, useState, type ReactNode } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { router } from "expo-router";
import { Minus, Plus } from "lucide-react-native";
import { FormScreen, Message } from "@/components/Form";
import { Body, Button, Card, Eyebrow, Small } from "@/components/ui";
import { friendlyError, type AppSettings } from "@/lib/api";
import { tap } from "@/lib/haptics";
import { registerPush } from "@/lib/push";
import {
  WEEKDAYS,
  allowNotifications,
  applyReminders,
  loadReminders,
  notificationsAllowed,
  saveReminders,
  supported,
  timeLabel,
  type Reminders,
} from "@/lib/reminders";
import { useSession } from "@/lib/session";
import { useTogether } from "@/lib/together";
import { colors, fonts, radius, touch } from "@/theme";

/* Reminders and Sharing: the two gentle reminders (on this phone), which
   partner nudges to receive, and what a partner may see. */

function Row({ label, detail, value, onChange, last }: { label: string; detail?: string; value: boolean; onChange: (v: boolean) => void; last?: boolean }) {
  return (
    <View style={[styles.row, !last && styles.line]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.label}>{label}</Text>
        {detail ? <Small>{detail}</Small> : null}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={(v) => {
          tap();
          onChange(v);
        }}
        trackColor={{ true: colors.sageDark, false: colors.greyLight }}
        thumbColor={colors.white}
        ios_backgroundColor={colors.greyLight}
      />
    </View>
  );
}

function Stepper({ label, value, onLess, onMore }: { label: string; value: string; onLess: () => void; onMore: () => void }) {
  return (
    <View style={styles.stepper} accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ text: value }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => (e.nativeEvent.actionName === "increment" ? onMore() : onLess())}
    >
      <Pressable accessibilityElementsHidden onPress={() => { tap(); onLess(); }} style={styles.stepButton}>
        <Minus size={18} color={colors.sageDark} strokeWidth={2} />
      </Pressable>
      <Text style={styles.stepValue}>{value}</Text>
      <Pressable accessibilityElementsHidden onPress={() => { tap(); onMore(); }} style={styles.stepButton}>
        <Plus size={18} color={colors.sageDark} strokeWidth={2} />
      </Pressable>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <Eyebrow>{title}</Eyebrow>
      <Card style={{ paddingVertical: 4 }}>{children}</Card>
    </View>
  );
}

const shift = (hour: number, minute: number, by: number) => {
  const total = (hour * 60 + minute + by + 24 * 60) % (24 * 60);
  return { hour: Math.floor(total / 60), minute: total % 60 };
};

export default function RemindersScreen() {
  const { home } = useSession();
  const { data, refresh, send } = useTogether();
  const [reminders, setReminders] = useState<Reminders | null>(null);
  const [allowed, setAllowed] = useState(true);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    void loadReminders().then(setReminders);
    void notificationsAllowed().then(setAllowed);
    if (!data) void refresh();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const next = (() => {
    const course = home?.course;
    const lesson = course?.modules.flatMap((m) => m.lessons).find((l) => l.id === course.nextLessonId);
    return lesson ? { id: lesson.id, title: lesson.title } : null;
  })();

  async function update(change: Partial<Reminders>) {
    if (!reminders) return;
    const nextReminders = { ...reminders, ...change, offered: true };
    const turningOn = (change.weekly?.on && !reminders.weekly.on) || (change.evening?.on && !reminders.evening.on);
    if (turningOn) {
      const ok = await allowNotifications();
      setAllowed(ok);
      if (!ok) return;
      void registerPush();
    }
    setReminders(nextReminders);
    await saveReminders(nextReminders);
    await applyReminders(nextReminders, next);
  }

  async function updateSetting(change: Partial<AppSettings>) {
    setNote(null);
    try {
      if (Object.keys(change).some((k) => k.startsWith("nudge")) && Object.values(change).some(Boolean)) {
        const ok = await allowNotifications();
        setAllowed(ok);
        if (ok) void registerPush();
      }
      await send({ action: "settings", settings: change });
    } catch (error) {
      setNote({ ok: false, text: friendlyError(error) });
    }
  }

  const settings = data?.settings;
  const partner = data?.partner?.name ?? "your partner";

  return (
    <FormScreen eyebrow="Your Account" title="Reminders and Sharing" lede="Gentle nudges, only if you want them. Nothing here ever shows what anyone wrote.">
      {!supported ? (
        <Card tinted>
          <Body>Reminders and notifications work in the iPhone app.</Body>
        </Card>
      ) : !allowed ? (
        <Card tinted style={{ gap: 12 }}>
          <Body>Notifications are switched off for New Future Therapy. You can allow them in Settings.</Body>
          <Button label="Open Settings" variant="secondary" arrow={false} onPress={() => void Linking.openSettings()} />
        </Card>
      ) : null}

      {reminders && (
        <Section title="Reminders">
          <Row
            label="A weekly nudge"
            detail={next ? `Towards your next lesson: ${next.title}` : "Towards your next lesson"}
            value={reminders.weekly.on}
            onChange={(on) => void update({ weekly: { ...reminders.weekly, on } })}
          />
          {reminders.weekly.on && (
            <View style={[styles.sub, styles.line]}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {WEEKDAYS.map((day, i) => {
                  const on = reminders.weekly.weekday === i + 1;
                  return (
                    <Pressable
                      key={day}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: on }}
                      accessibilityLabel={day}
                      onPress={() => {
                        tap();
                        void update({ weekly: { ...reminders.weekly, weekday: i + 1 } });
                      }}
                      style={[styles.day, on && styles.dayOn]}
                    >
                      <Text style={[styles.dayText, on && { color: colors.cream }]}>{day.slice(0, 3)}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              <Stepper
                label="Weekly reminder time"
                value={timeLabel(reminders.weekly.hour, reminders.weekly.minute)}
                onLess={() => void update({ weekly: { ...reminders.weekly, ...shift(reminders.weekly.hour, reminders.weekly.minute, -30) } })}
                onMore={() => void update({ weekly: { ...reminders.weekly, ...shift(reminders.weekly.hour, reminders.weekly.minute, 30) } })}
              />
            </View>
          )}
          <Row
            label="An evening check-in"
            detail="How are you both today? Ten seconds."
            value={reminders.evening.on}
            onChange={(on) => void update({ evening: { ...reminders.evening, on } })}
            last={!reminders.evening.on}
          />
          {reminders.evening.on && (
            <View style={styles.sub}>
              <Stepper
                label="Check-in reminder time"
                value={timeLabel(reminders.evening.hour, reminders.evening.minute)}
                onLess={() => void update({ evening: { ...reminders.evening, ...shift(reminders.evening.hour, reminders.evening.minute, -30) } })}
                onMore={() => void update({ evening: { ...reminders.evening, ...shift(reminders.evening.hour, reminders.evening.minute, 30) } })}
              />
            </View>
          )}
        </Section>
      )}

      {settings && (
        <>
          <Section title="Hear From Your Partner">
            <Row label="When they share a reflection" value={settings.nudgeShares} onChange={(v) => void updateSetting({ nudgeShares: v })} />
            <Row label="When they finish a module" value={settings.nudgeMilestones} onChange={(v) => void updateSetting({ nudgeMilestones: v })} />
            <Row label="When they respond to you" value={settings.nudgeResponses} onChange={(v) => void updateSetting({ nudgeResponses: v })} />
            <Row
              label="When they ask for a pause"
              detail="From the calm-down tool"
              value={settings.nudgePauses}
              onChange={(v) => void updateSetting({ nudgePauses: v })}
              last
            />
          </Section>

          <Section title="What Your Partner Sees">
            <Row
              label="My milestones"
              detail={`Lets ${partner} see when you finish a module, and counts your practice in your weeks together.`}
              value={settings.shareMilestones}
              onChange={(v) => void updateSetting({ shareMilestones: v })}
            />
            <Row
              label="My check-ins"
              detail={`Shows your check-ins beside ${partner}'s on the chart. This covers past check-ins too.`}
              value={settings.shareCheckins}
              onChange={(v) => void updateSetting({ shareCheckins: v })}
              last
            />
          </Section>
          <Small>You always have a choice about what you share, and you can change your mind at any time.</Small>
        </>
      )}
      <Message ok={note?.ok}>{note?.text}</Message>

      <Button label="Lessons Saved for Offline" variant="quiet" onPress={() => router.push("/downloads")} />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, minHeight: 60 },
  line: { borderBottomWidth: 1, borderBottomColor: colors.greyLight },
  label: { fontFamily: fonts.body, fontSize: 17, color: colors.charcoal },
  sub: { gap: 12, paddingBottom: 14 },
  day: {
    minWidth: 52,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.greyLight,
    alignItems: "center",
    justifyContent: "center",
  },
  dayOn: { backgroundColor: colors.sageDark, borderColor: colors.sageDark },
  dayText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.sageDark },
  stepper: { flexDirection: "row", alignItems: "center", gap: 12, alignSelf: "flex-start" },
  stepButton: {
    width: touch,
    height: touch,
    borderRadius: touch / 2,
    borderWidth: 1,
    borderColor: colors.greyLight,
    alignItems: "center",
    justifyContent: "center",
  },
  stepValue: { fontFamily: fonts.bodyMedium, fontSize: 17, color: colors.charcoal, minWidth: 80, textAlign: "center" },
});
