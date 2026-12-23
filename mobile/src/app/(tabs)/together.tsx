import { useCallback } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Bell,
  ChevronRight,
  Layers,
  Leaf as LeafIcon,
  Sprout,
  SunMedium,
  Users,
  Wind,
  type LucideIcon,
} from "lucide-react-native";
import CheckinChart from "@/components/CheckinChart";
import Decor from "@/components/Decor";
import { useProgrammeGate } from "@/components/States";
import { Body, Button, Card, Dash, Eyebrow, Heading, Reveal, Small } from "@/components/ui";
import { friendlyError } from "@/lib/api";
import { tap } from "@/lib/haptics";
import { useTogether } from "@/lib/together";
import { useTourScroll, useTourTarget } from "@/lib/tour";
import { cardShadow, colors, fonts, gutter, radius } from "@/theme";

/* Together: the couple's shared space in the app. Weeks of practice (never
   a streak to lose), three small tools, check-ins over time, what a
   partner has chosen to share, and calm milestones. */

function Tool({ icon: Icon, label, detail, onPress, tourId }: { icon: LucideIcon; label: string; detail: string; onPress: () => void; tourId: string }) {
  const ref = useTourTarget(tourId);
  return (
    <Pressable
      ref={ref}
      collapsable={false}
      accessibilityRole="button"
      accessibilityLabel={`${label}. ${detail}`}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [styles.tool, pressed && { borderColor: colors.sageLight, backgroundColor: colors.sagePale }]}
    >
      <View style={styles.toolIcon}>
        <Icon size={22} color={colors.sageDark} strokeWidth={2} />
      </View>
      <Text style={styles.toolLabel}>{label}</Text>
      <Small style={{ fontSize: 13, lineHeight: 18 }}>{detail}</Small>
    </Pressable>
  );
}

function sharedWhen(iso: string | null): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" }).format(new Date(iso));
}

export default function Together() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const gate = useProgrammeGate();
  const { data, error, loading, refresh } = useTogether();
  const tourScroll = useTourScroll("together");
  const sharedRef = useTourTarget("together.shared");

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh])
  );

  if (gate) return gate;
  const partner = data?.partner ?? null;
  const waiting = data?.waiting ?? [];
  const weeks = data?.practice.weeks ?? 0;

  return (
    <ScrollView
      {...tourScroll}
      style={{ flex: 1, backgroundColor: colors.cream }}
      contentContainerStyle={{ paddingBottom: 48 }}
      refreshControl={<RefreshControl refreshing={loading && Boolean(data)} onRefresh={() => void refresh()} tintColor={colors.sageDark} />}
    >
      <View style={[styles.band, { paddingTop: insets.top + 28 }]}>
        <Decor />
        <Reveal style={{ alignItems: "center", gap: 10 }}>
          <Eyebrow>Together</Eyebrow>
          <Heading size={42} style={{ textAlign: "center" }}>
            {partner ? `You and ${partner.name}` : "Your practice"}
          </Heading>
          <Body style={{ textAlign: "center", maxWidth: 320 }}>
            Small, regular moments of attention are what help a relationship grow.
          </Body>
        </Reveal>
      </View>

      <View style={{ paddingHorizontal: gutter, marginTop: -36, gap: 20 }}>
        {/* Weeks of practice */}
        <Reveal delay={100}>
          <Card style={styles.weeks}>
            <View style={styles.weeksNumber}>
              <Text style={styles.number} accessibilityLabel={`${weeks} ${weeks === 1 ? "week" : "weeks"}`}>
                {weeks}
              </Text>
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Eyebrow>{weeks === 1 ? "Week of practice" : "Weeks of practice"}</Eyebrow>
              <Body>
                {!data
                  ? error
                    ? friendlyError(error)
                    : "Gathering your weeks…"
                  : data.practice.thisWeek
                    ? "You have made time for this already this week."
                    : weeks === 0
                      ? "Every week you make time for this will count here."
                      : "This week is still open, whenever you are ready."}
              </Body>
            </View>
          </Card>
        </Reveal>

        {/* Three small tools */}
        <Reveal delay={160} style={styles.tools}>
          <Tool icon={SunMedium} label="Check in" detail="How are you both?" onPress={() => router.push("/checkin")} tourId="together.checkin" />
          <Tool icon={Layers} label="Talk" detail="Conversation cards" onPress={() => router.push("/cards")} tourId="together.cards" />
          <Tool icon={Wind} label="Pause" detail="A calmer moment" onPress={() => router.push("/calm")} tourId="together.calm" />
        </Reveal>

        {/* Check-ins over time */}
        <Reveal delay={220}>
          <Card style={{ gap: 16 }}>
            <View style={{ gap: 8 }}>
              <Dash />
              <Heading size={28}>Check-ins over time</Heading>
              {partner && !data?.checkins.partner.length ? (
                <Small>
                  {partner.name}&apos;s line appears here if they choose to share their check-ins.
                </Small>
              ) : null}
            </View>
            {data && (
              <CheckinChart mine={data.checkins.mine} partner={data.checkins.partner} partnerName={partner?.name ?? null} />
            )}
            <Button label="Check in today" variant="secondary" onPress={() => router.push("/checkin")} />
          </Card>
        </Reveal>

        {/* Shared with you */}
        <Reveal delay={260} style={{ gap: 12, marginTop: 12 }}>
          <View ref={sharedRef} collapsable={false} style={{ gap: 12 }}>
            <Dash />
            <Heading size={32}>{partner ? `From ${partner.name}` : "Shared with you"}</Heading>
          </View>
          {!partner ? (
            <Card tinted style={{ gap: 12 }}>
              <Users size={26} color={colors.sageDark} strokeWidth={1.75} />
              <Body>
                When you link accounts with a partner, the reflections they choose to share with you will gather
                here, and you can respond gently.
              </Body>
              {data?.canInvitePartner && (
                <Button label="Your partner" variant="secondary" onPress={() => router.push("/partner")} />
              )}
            </Card>
          ) : !data?.shared.length && !waiting.length ? (
            <Card tinted>
              <Body>
                Nothing is shared between you yet. When you and {partner.name} have both chosen to share your
                answers to an exercise, theirs will appear here, in your own time and always by choice.
              </Body>
            </Card>
          ) : (
            <>
              {waiting.length > 0 && (
                <Card tinted style={{ gap: 12 }}>
                  <Eyebrow>Waiting for you</Eyebrow>
                  <Body>
                    {partner.name} has shared answers to the exercises below. You will see each other&apos;s answers
                    once you have shared yours too, so neither of you reads the other first. There is no rush, and
                    sharing is always your choice.
                  </Body>
                  <View>
                    {waiting.map((item, i) => (
                      <Pressable
                        key={`${item.lessonId}/${item.exerciseId}`}
                        accessibilityRole="button"
                        onPress={() => {
                          tap();
                          router.push({ pathname: "/lesson/[id]", params: { id: item.lessonId } });
                        }}
                        style={({ pressed }) => [
                          styles.waitingRow,
                          i < waiting.length - 1 && styles.waitingLine,
                          pressed && { opacity: 0.7 },
                        ]}
                      >
                        <View style={{ flex: 1, gap: 4 }}>
                          <Small>{item.moduleTitle}</Small>
                          <Text style={styles.sharedTitle}>{item.exerciseTitle}</Text>
                        </View>
                        <ChevronRight size={18} color={colors.sageDark} strokeWidth={2} />
                      </Pressable>
                    ))}
                  </View>
                </Card>
              )}
              {data && data.shared.length > 0 && (
                <Card style={{ padding: 0, overflow: "hidden" }}>
                  {data.shared.map((item, i) => (
                    <Pressable
                      key={item.responseId}
                      accessibilityRole="button"
                      onPress={() => {
                        tap();
                        router.push({ pathname: "/shared/[id]", params: { id: item.responseId } });
                      }}
                      style={({ pressed }) => [
                        styles.sharedRow,
                        i < data.shared.length - 1 && styles.rowLine,
                        pressed && { backgroundColor: colors.sagePale },
                      ]}
                    >
                      <View style={{ flex: 1, gap: 4 }}>
                        <Small>{item.moduleTitle}</Small>
                        <Text style={styles.sharedTitle}>{item.exerciseTitle}</Text>
                        <Small>
                          {item.reaction ? "You responded" : "Waiting for your response"}
                          {item.sharedAt ? ` · ${sharedWhen(item.sharedAt)}` : ""}
                        </Small>
                      </View>
                      <ChevronRight size={18} color={colors.greyMid} strokeWidth={2} />
                    </Pressable>
                  ))}
                </Card>
              )}
            </>
          )}
        </Reveal>

        {/* Milestones */}
        {data && data.milestones.length > 0 && (
          <Reveal delay={300} style={{ gap: 12, marginTop: 12 }}>
            <Dash />
            <Heading size={32}>Milestones</Heading>
            <Card style={{ gap: 0, paddingVertical: 8 }}>
              {data.milestones.map((m, i) => (
                <View key={m.id} style={[styles.milestone, i < data.milestones.length - 1 && styles.rowLine]}>
                  <View style={[styles.badge, m.who === "both" && { backgroundColor: colors.sageDark }]}>
                    {m.who === "both" ? (
                      <Sprout size={18} color={colors.cream} strokeWidth={2} />
                    ) : (
                      <LeafIcon size={18} color={colors.sageDark} strokeWidth={2} />
                    )}
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.milestoneTitle}>{m.title}</Text>
                    <Small>
                      {m.detail} · {sharedWhen(m.at)}
                    </Small>
                  </View>
                </View>
              ))}
            </Card>
          </Reveal>
        )}

        <Button
          label="Reminders and sharing"
          variant="quiet"
          icon={Bell}
          arrow={false}
          onPress={() => router.push("/reminders")}
          style={{ marginTop: 8 }}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  band: { backgroundColor: colors.sagePale, paddingHorizontal: gutter, paddingBottom: 64, alignItems: "center", overflow: "hidden" },
  weeks: { flexDirection: "row", alignItems: "center", gap: 18, padding: 20 },
  weeksNumber: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.sagePale,
    alignItems: "center",
    justifyContent: "center",
  },
  number: { fontFamily: fonts.bodyMedium, fontSize: 36, lineHeight: 44, fontVariant: ["lining-nums", "tabular-nums"], color: colors.sageDark },
  tools: { flexDirection: "row", gap: 10 },
  tool: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.greyLight,
    padding: 14,
    gap: 6,
    minHeight: 132,
    ...cardShadow,
  },
  toolIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.sagePale,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  toolLabel: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.charcoal },
  sharedRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingVertical: 16, minHeight: 64 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: colors.greyLight },
  waitingRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, minHeight: 60 },
  waitingLine: { borderBottomWidth: 1, borderBottomColor: colors.sageLight },
  sharedTitle: { fontFamily: fonts.bodyMedium, fontSize: 17, lineHeight: 23, color: colors.charcoal },
  milestone: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14 },
  badge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.sagePale,
    alignItems: "center",
    justifyContent: "center",
  },
  milestoneTitle: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.charcoal },
});
