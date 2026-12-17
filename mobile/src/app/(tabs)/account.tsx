import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import Constants from "expo-constants";
import { Bell, ChevronRight, Compass, Download, FileText, HeartHandshake, LifeBuoy, LogOut, ShieldCheck, Trash2, UserRound, Users, type LucideIcon } from "lucide-react-native";
import Decor from "@/components/Decor";
import { Body, Button, Card, Eyebrow, Heading, Small } from "@/components/ui";
import { SITE_URL } from "@/lib/config";
import { tap } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { useTour, useTourScroll, useTourTarget } from "@/lib/tour";
import { colors, fonts, gutter, touch } from "@/theme";

function open(path: string) {
  void WebBrowser.openBrowserAsync(`${SITE_URL}${path}`, { controlsColor: colors.sageDark });
}

function Row({
  icon: Icon,
  label,
  onPress,
  last,
  tourId,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  last?: boolean;
  tourId?: string;
}) {
  const ref = useTourTarget(tourId ?? `account.${label}`);
  return (
    <Pressable
      ref={ref}
      collapsable={false}
      accessibilityRole="button"
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [styles.row, !last && styles.rowLine, pressed && { backgroundColor: colors.sagePale }]}
    >
      <Icon size={20} color={colors.sageDark} strokeWidth={2} />
      <Text style={styles.rowLabel}>{label}</Text>
      <ChevronRight size={18} color={colors.greyMid} strokeWidth={2} />
    </Pressable>
  );
}

export default function Account() {
  const insets = useSafeAreaInsets();
  const { session, home, signOut } = useSession();
  const name = home?.member.displayName ?? "";
  const email = home?.member.email ?? session?.user.email ?? "";
  const tour = useTour();
  const tourScroll = useTourScroll("account");

  return (
    <ScrollView {...tourScroll} style={{ flex: 1, backgroundColor: colors.cream }} contentContainerStyle={{ paddingBottom: 48 }}>
      <View style={[styles.band, { paddingTop: insets.top + 28 }]}>
        <Decor />
        <Eyebrow>Your account</Eyebrow>
        <Heading size={42} style={{ textAlign: "center" }}>
          {name || "Account"}
        </Heading>
        {email ? <Body style={{ textAlign: "center" }}>{email}</Body> : null}
      </View>

      <View style={{ paddingHorizontal: gutter, paddingTop: 28, gap: 20 }}>
        <Card style={{ padding: 0, overflow: "hidden" }}>
          <Row icon={UserRound} label="Your details" onPress={() => router.push("/details")} />
          <Row icon={Users} label="Your partner" onPress={() => router.push("/partner")} tourId="account.partner" />
          <Row icon={Bell} label="Reminders and sharing" onPress={() => router.push("/reminders")} tourId="account.reminders" />
          <Row icon={Download} label="Saved for offline" onPress={() => router.push("/downloads")} tourId="account.downloads" />
          {tour && home?.course ? (
            <Row icon={Compass} label="Take the app tour" onPress={() => tour.start()} tourId="account.tour" />
          ) : null}
          <Row icon={HeartHandshake} label="Participation agreement" onPress={() => router.push("/agreement")} />
          <Row icon={LifeBuoy} label="Contact us" onPress={() => router.push("/contact")} />
          <Row icon={ShieldCheck} label="Privacy policy" onPress={() => open("/app-view/privacy-policy")} />
          <Row icon={FileText} label="Terms" onPress={() => open("/app-view/terms")} last />
        </Card>

        <Card tinted style={{ gap: 8 }}>
          <Eyebrow>Everyone is welcome here</Eyebrow>
          <Body>
            Whoever you are and however you love, this programme is for you. If anything in it does
            not feel right for you, please tell us.
          </Body>
        </Card>

        <Button label="Sign out" variant="secondary" icon={LogOut} arrow={false} onPress={() => void signOut()} />

        <Card style={{ padding: 0, overflow: "hidden" }}>
          <Row icon={Trash2} label="Delete my account" onPress={() => router.push("/delete-account")} last />
        </Card>

        <Small style={{ textAlign: "center" }}>
          NewFuture Wellbeing, from NewFuture Therapy{"\n"}Wakefield & Online · Version {Constants.expoConfig?.version ?? "1.0.0"}
        </Small>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  band: {
    backgroundColor: colors.sagePale,
    paddingHorizontal: gutter,
    paddingBottom: 36,
    alignItems: "center",
    gap: 10,
    overflow: "hidden",
  },
  row: { minHeight: Math.max(touch, 60), flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 20 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: colors.greyLight },
  rowLabel: { flex: 1, fontFamily: fonts.body, fontSize: 17, color: colors.charcoal },
});
