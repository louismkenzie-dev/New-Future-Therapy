import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { sendDevice } from "./api";
import { readPref, removePref, writePref } from "./prefs";
import { notificationsAllowed } from "./reminders";

/* Partner nudges arrive as push notifications sent by the website. This
   registers the phone's Expo push token with the member's account once
   notifications are allowed, and removes it on sign-out. */

const KEY = "nft.push";

// Shown while the app is open too, quietly (no sound, no badge).
if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function registerPush(): Promise<void> {
  if (Platform.OS === "web" || !Device.isDevice) return;
  if (!(await notificationsAllowed())) return;
  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
  try {
    const { data: token } = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
    await sendDevice({ action: "register", token, platform: Platform.OS === "android" ? "android" : "ios" });
    await writePref(KEY, { token });
  } catch {
    // No push credentials yet, or offline: reminders still work.
  }
}

/** Before signing out: stop nudges reaching this phone. */
export async function unregisterPush(): Promise<void> {
  const { token } = await readPref<{ token: string | null }>(KEY, { token: null });
  if (!token) return;
  await sendDevice({ action: "remove", token }).catch(() => {});
  await removePref(KEY);
}
