import { Platform } from "react-native";
import * as Haptics from "expo-haptics";

/* Touch feedback, kept soft: a light tap for choices and steps, and one
   gentle "done" for finishing a lesson. Silent on the web. */

export function tap() {
  if (Platform.OS === "web") return;
  void Haptics.selectionAsync().catch(() => {});
}

export function done() {
  if (Platform.OS === "web") return;
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}
