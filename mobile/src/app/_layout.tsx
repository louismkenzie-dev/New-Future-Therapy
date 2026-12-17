import { useEffect } from "react";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import {
  CormorantGaramond_300Light,
  CormorantGaramond_300Light_Italic,
  CormorantGaramond_500Medium,
  CormorantGaramond_600SemiBold,
  useFonts,
} from "@expo-google-fonts/cormorant-garamond";
import { DMSans_400Regular, DMSans_500Medium } from "@expo-google-fonts/dm-sans";
import { useEngagement } from "@/lib/engagement";
import { SessionProvider, useSession } from "@/lib/session";
import { colors } from "@/theme";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <StatusBar style="dark" />
        <Screens />
      </SessionProvider>
    </SafeAreaProvider>
  );
}

function Screens() {
  const { session } = useSession();
  useEngagement();
  const [fontsLoaded] = useFonts({
    CormorantGaramond_300Light,
    CormorantGaramond_300Light_Italic,
    CormorantGaramond_500Medium,
    CormorantGaramond_600SemiBold,
    DMSans_400Regular,
    DMSans_500Medium,
  });
  const ready = fontsLoaded && session !== undefined;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  const signedIn = Boolean(session);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.cream },
        // The app stays upright; only a video in full screen turns to
        // landscape (app.json allows every orientation so that it can).
        orientation: "portrait_up",
      }}
    >
      <Stack.Protected guard={signedIn} redirectTo="/welcome">
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="lesson/[id]" options={{ animation: "slide_from_bottom", gestureEnabled: false }} />
        <Stack.Screen name="agreement" options={{ animation: "slide_from_bottom" }} />
        <Stack.Screen name="details" />
        <Stack.Screen name="partner" />
        <Stack.Screen name="ready" options={{ animation: "fade", gestureEnabled: false }} />
        <Stack.Screen name="calm" options={{ animation: "fade" }} />
        <Stack.Screen name="cards" options={{ animation: "slide_from_bottom" }} />
        <Stack.Screen name="checkin" options={{ presentation: "modal" }} />
        <Stack.Screen name="shared/[id]" />
        <Stack.Screen name="reminders" />
        <Stack.Screen name="downloads" />
        <Stack.Screen name="contact" />
        <Stack.Screen name="delete-account" />
        <Stack.Screen name="reflect-entry" options={{ animation: "slide_from_bottom" }} />
        <Stack.Screen name="closer-look" options={{ animation: "slide_from_bottom" }} />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="welcome" options={{ animation: "fade" }} />
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="forgot-password" />
        <Stack.Screen name="create-account" />
      </Stack.Protected>
    </Stack>
  );
}
