import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import Constants from "expo-constants";
import { Bell, ChevronRight, Download, FileText, HeartHandshake, LifeBuoy, LogOut, ShieldCheck, UserRound, Users, type LucideIcon } from "lucide-react-native";
import Decor from "@/components/Decor";
import { Body, Button, Card, Eyebrow, Heading, Small } from "@/components/ui";
import { SITE_URL } from "@/lib/config";
import { tap } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { colors, fonts, gutter, touch } from "@/theme";

function open(path: string) {
  void WebBrowser.openBrowserAsync(`${SITE_URL}${path}`, { controlsColor: colors.sageDark });
}

function Row({ icon: Icon, label, onPress, last }: { icon: LucideIcon; label: string; onPress: () => void; last?: boolean }) {
  return (
    <Pressable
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

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.cream }} contentContainerStyle={{ paddingBottom: 48 }}>
      <View style={[styles.band, { paddingTop: insets.top + 28 }]}>
        <Decor />
        <Eyebrow>Your Account</Eyebrow>
        <Heading size={42} style={{ textAlign: "center" }}>
          {name || "Account"}
        </Heading>
        {email ? <Body style={{ textAlign: "center" }}>{email}</Body> : null}
      </View>

      <View style={{ paddingHorizontal: gutter, paddingTop: 28, gap: 20 }}>
        <Card style={{ padding: 0, overflow: "hidden" }}>
          <Row icon={UserRound} label="Your Details" onPress={() => router.push("/details")} />
          <Row icon={Users} label="Your Partner" onPress={() => router.push("/partner")} />
          <Row icon={Bell} label="Reminders and Sharing" onPress={() => router.push("/reminders")} />
          <Row icon={Download} label="Saved for Offline" onPress={() => router.push("/downloads")} />
          <Row icon={HeartHandshake} label="Participation Agreement" onPress={() => router.push("/agreement")} />
          <Row icon={LifeBuoy} label="Contact Us" onPress={() => open("/contact")} />
          <Row icon={ShieldCheck} label="Privacy Policy" onPress={() => open("/privacy-policy")} />
          <Row icon={FileText} label="Terms" onPress={() => open("/terms")} last />
        </Card>

        <Card tinted style={{ gap: 8 }}>
          <Eyebrow>Everyone Is Welcome Here</Eyebrow>
          <Body>
            Whoever you are and however you love, this programme is for you. If anything in it does
            not feel right for you, please tell us.
          </Body>
        </Card>

        <Button label="Sign Out" variant="secondary" icon={LogOut} arrow={false} onPress={() => void signOut()} />

        <Small style={{ textAlign: "center" }}>
          New Future Therapy · Wakefield & Online{"\n"}Version {Constants.expoConfig?.version ?? "1.0.0"}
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
