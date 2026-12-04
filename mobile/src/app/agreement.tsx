import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Check, CheckCircle2, WifiOff, X } from "lucide-react-native";
import { Loading } from "@/components/States";
import { Body, Button, Card, Dash, Eyebrow, Heading, Small } from "@/components/ui";
import { acceptAgreement, ApiError, friendlyError, getAgreement, type AppAgreement } from "@/lib/api";
import { done, tap } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { colors, fonts, gutter, radius, touch } from "@/theme";

/* The Couples Participation Agreement, read and accepted in the app. The
   wording comes from the website, and acceptance is recorded there too, so
   the two always match. */

function longDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export default function Agreement() {
  const insets = useSafeAreaInsets();
  const { refreshHome } = useSession();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const [agreement, setAgreement] = useState<AppAgreement | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [ticked, setTicked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setAgreement(await getAgreement());
    } catch (error) {
      setLoadError(error);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

  const accept = async () => {
    if (!agreement) return;
    if (!ticked) {
      setMessage("Please tick the box to confirm you agree.");
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      await acceptAgreement(agreement.version);
      done();
      await refreshHome();
      // First run ends on a moment of welcome; a later re-acceptance just closes.
      if (from === "onboarding") router.replace("/ready");
      else close();
    } catch (error) {
      if (error instanceof ApiError && error.code === "agreement-changed") {
        // The wording was updated while this screen was open: show the new one.
        setTicked(false);
        setMessage("We have updated this agreement. Please read the latest version below.");
        await load();
      } else {
        setMessage(
          error instanceof ApiError && error.code === "offline"
            ? friendlyError(error)
            : "Something went wrong saving your agreement. Please try again."
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const closeButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Close"
      hitSlop={8}
      onPress={() => {
        tap();
        close();
      }}
      style={({ pressed }) => [styles.close, { top: insets.top + 8 }, pressed && { backgroundColor: colors.sageLight }]}
    >
      <X size={20} color={colors.sageDark} strokeWidth={2} />
    </Pressable>
  );

  if (!agreement) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream }}>
        {loadError ? (
          <View style={styles.centre}>
            <Card style={styles.errorCard}>
              <WifiOff size={28} color={colors.sageDark} strokeWidth={2} />
              <Heading size={30} style={styles.centreText}>
                We Could Not Load the Agreement
              </Heading>
              <Body style={styles.centreText}>{friendlyError(loadError)}</Body>
              <Button label="Try Again" arrow={false} onPress={() => void load()} />
            </Card>
          </View>
        ) : (
          <Loading />
        )}
        {closeButton}
      </View>
    );
  }

  const accepted = agreement.acceptedAt;

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        <View style={[styles.band, { paddingTop: insets.top + 64 }]}>
          <Eyebrow style={styles.centreText}>Before You Begin</Eyebrow>
          <Heading size={40} style={styles.centreText}>
            Couples Participation Agreement
          </Heading>
          {accepted ? (
            <View style={styles.acceptedLine}>
              <CheckCircle2 size={18} color={colors.sageDark} strokeWidth={2} />
              <Text style={styles.acceptedText}>You agreed to this on {longDate(accepted)}</Text>
            </View>
          ) : (
            <Body style={styles.centreText}>
              Please read this carefully. Each partner agrees to it separately, in their own
              account, before starting the programme.
            </Body>
          )}
          <Small style={styles.centreText}>Last updated {agreement.updated}</Small>
        </View>

        <View style={styles.sections}>
          {agreement.sections.map((section) => (
            <View key={section.heading} style={{ gap: 12 }}>
              <Dash />
              <Heading size={28}>{section.heading}</Heading>
              {section.paragraphs?.map((p) => <Body key={p}>{p}</Body>)}
              {section.bullets && (
                <View style={{ gap: 10 }}>
                  {section.bullets.map((b) => (
                    <View key={b} style={styles.bullet}>
                      <View style={styles.bulletDash} />
                      <Body style={{ flex: 1 }}>{b}</Body>
                    </View>
                  ))}
                </View>
              )}
              {section.afterBullets?.map((p) => <Body key={p}>{p}</Body>)}
            </View>
          ))}

          <Card style={{ gap: 16 }}>
            <Eyebrow>Agreement</Eyebrow>
            <Heading size={28}>By participating, you confirm that:</Heading>
            <View style={{ gap: 10 }}>
              {agreement.confirmations.map((c) => (
                <View key={c} style={styles.bullet}>
                  <CheckCircle2 size={18} color={colors.sage} strokeWidth={2} style={{ marginTop: 4 }} />
                  <Body style={{ flex: 1, color: colors.charcoal }}>{c}</Body>
                </View>
              ))}
            </View>

            {accepted ? (
              <Small>Thank you. This is already recorded against your account.</Small>
            ) : (
              <>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: ticked }}
                  onPress={() => {
                    tap();
                    setTicked((v) => !v);
                    setMessage(null);
                  }}
                  style={({ pressed }) => [styles.tickRow, pressed && { backgroundColor: colors.sagePale }]}
                >
                  <View style={[styles.box, ticked && styles.boxOn]}>
                    {ticked && <Check size={16} color={colors.cream} strokeWidth={3} />}
                  </View>
                  <Body style={{ flex: 1, color: colors.charcoal }}>
                    I, {agreement.memberName}, have read and agree to the NewFuture Therapy Couples
                    Participation Agreement.
                  </Body>
                </Pressable>
                {message && (
                  <Text accessibilityRole="alert" style={styles.message}>
                    {message}
                  </Text>
                )}
                <Button label="I Agree and Continue" onPress={() => void accept()} loading={saving} />
                <Small>
                  Your agreement is recorded against your account with today's date. You can read
                  this agreement again at any time from your account.
                </Small>
              </>
            )}
          </Card>
        </View>
      </ScrollView>
      {closeButton}
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    backgroundColor: colors.sagePale,
    paddingHorizontal: gutter,
    paddingBottom: 32,
    alignItems: "center",
    gap: 12,
  },
  centre: { flex: 1, alignItems: "center", justifyContent: "center", padding: gutter },
  errorCard: { gap: 16, alignItems: "center", width: "100%", maxWidth: 440 },
  centreText: { textAlign: "center" },
  acceptedLine: { flexDirection: "row", alignItems: "center", gap: 8 },
  acceptedText: { fontFamily: fonts.body, fontSize: 16, color: colors.sageDark },
  sections: { paddingHorizontal: gutter, paddingTop: 32, gap: 36 },
  bullet: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  bulletDash: { width: 20, height: 2, borderRadius: 1, backgroundColor: colors.sage, marginTop: 12 },
  tickRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    minHeight: touch,
    padding: 12,
    marginHorizontal: -12,
    borderRadius: radius.panel,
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
  message: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.error },
  close: {
    position: "absolute",
    right: gutter - 4,
    width: touch,
    height: touch,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.greyLight,
    alignItems: "center",
    justifyContent: "center",
  },
});
