import { ActivityIndicator, StyleSheet, View } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { HeartHandshake, Sprout, WifiOff } from "lucide-react-native";
import { friendlyError } from "@/lib/api";
import { SITE_URL } from "@/lib/config";
import { useSession } from "@/lib/session";
import { colors, gutter } from "@/theme";
import { Body, Button, Card, Heading } from "./ui";

/* What Home and Programme show when there is no programme to show yet. */

export function Loading() {
  return (
    <View style={styles.centre} accessibilityLabel="Loading">
      <ActivityIndicator color={colors.sageDark} />
    </View>
  );
}

/** Returns a screen to show instead of the programme, or null when the
   programme is ready. */
export function useProgrammeGate() {
  const { home, homeError, loadingHome, refreshHome } = useSession();

  if (!home) {
    if (homeError) {
      return (
        <View style={styles.centre}>
          <Card style={styles.card}>
            <WifiOff size={28} color={colors.sageDark} strokeWidth={2} />
            <Heading size={30} style={styles.text}>
              We Could Not Load Your Programme
            </Heading>
            <Body style={styles.text}>{friendlyError(homeError)}</Body>
            <Button label="Try Again" onPress={() => void refreshHome()} loading={loadingHome} arrow={false} />
          </Card>
        </View>
      );
    }
    return <Loading />;
  }

  if (home.access.needsAgreement) {
    return (
      <View style={styles.centre}>
        <Card style={styles.card}>
          <HeartHandshake size={28} color={colors.sageDark} strokeWidth={2} />
          <Heading size={30} style={styles.text}>
            One Step Before You Begin
          </Heading>
          <Body style={styles.text}>
            Every couple reads and accepts our Participation Agreement before starting. It takes a
            few minutes, and there is no pressure to rush.
          </Body>
          <Button
            label="Read the Agreement"
            onPress={async () => {
              await WebBrowser.openBrowserAsync(`${SITE_URL}/learn/agreement`, { controlsColor: colors.sageDark });
              void refreshHome();
            }}
          />
          <Button label="I Have Accepted It" variant="quiet" arrow={false} onPress={() => void refreshHome()} loading={loadingHome} />
        </Card>
      </View>
    );
  }

  if (!home.access.active || !home.course) {
    return (
      <View style={styles.centre}>
        <Card style={styles.card}>
          <Sprout size={28} color={colors.sageDark} strokeWidth={2} />
          <Heading size={30} style={styles.text}>
            Your Programme Will Appear Here
          </Heading>
          <Body style={styles.text}>
            This account is not part of the Couples Relationship Programme yet. Once it is, your
            lessons will be waiting for you here.
          </Body>
          <Button label="Check Again" variant="secondary" arrow={false} onPress={() => void refreshHome()} loading={loadingHome} />
        </Card>
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  centre: { flex: 1, backgroundColor: colors.cream, alignItems: "center", justifyContent: "center", padding: gutter },
  card: { gap: 16, alignItems: "center", width: "100%", maxWidth: 440 },
  text: { textAlign: "center" },
});
