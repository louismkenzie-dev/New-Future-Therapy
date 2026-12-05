import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { readPref, writePref } from "./prefs";

/* Gentle reminders, scheduled on the phone itself: no server and no
   account needed. A weekly nudge towards the next lesson on a day and
   time each person picks, and an optional evening check-in. Rescheduled
   whenever progress changes, so the weekly one always names the right
   lesson. Never more than these two. */

export interface Reminders {
  weekly: { on: boolean; /** 1 = Sunday ... 7 = Saturday */ weekday: number; hour: number; minute: number };
  evening: { on: boolean; hour: number; minute: number };
  /** Has the app offered reminders yet? */
  offered: boolean;
}

export const DEFAULT_REMINDERS: Reminders = {
  weekly: { on: false, weekday: 1, hour: 19, minute: 0 },
  evening: { on: false, hour: 20, minute: 30 },
  offered: false,
};

const KEY = "nft.reminders";
const WEEKLY = "weekly-lesson";
const EVENING = "evening-checkin";

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const loadReminders = () => readPref<Reminders>(KEY, DEFAULT_REMINDERS);

export async function saveReminders(next: Reminders): Promise<void> {
  await writePref(KEY, next);
}

export const supported = Platform.OS === "ios" || Platform.OS === "android";

/** Asks once; returns whether notifications are allowed. */
export async function allowNotifications(): Promise<boolean> {
  if (!supported) return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return asked.granted;
}

export async function notificationsAllowed(): Promise<boolean> {
  if (!supported) return false;
  return (await Notifications.getPermissionsAsync()).granted;
}

/** Puts the phone's schedule in line with the member's choices. */
export async function applyReminders(
  reminders: Reminders,
  next: { id: string; title: string } | null
): Promise<void> {
  if (!supported) return;
  await Notifications.cancelScheduledNotificationAsync(WEEKLY).catch(() => {});
  await Notifications.cancelScheduledNotificationAsync(EVENING).catch(() => {});
  if (!(await notificationsAllowed())) return;

  if (reminders.weekly.on) {
    await Notifications.scheduleNotificationAsync({
      identifier: WEEKLY,
      content: next
        ? {
            title: "Your next lesson is ready when you are",
            body: `${next.title}. No pressure, just a gentle nudge.`,
            data: { url: `/lesson/${next.id}` },
          }
        : {
            title: "A few quiet minutes together this week?",
            body: "Choose a conversation card and talk it through.",
            data: { url: "/cards" },
          },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: reminders.weekly.weekday,
        hour: reminders.weekly.hour,
        minute: reminders.weekly.minute,
      },
    });
  }
  if (reminders.evening.on) {
    await Notifications.scheduleNotificationAsync({
      identifier: EVENING,
      content: {
        title: "How are you both today?",
        body: "A moment to check in. It takes ten seconds.",
        data: { url: "/checkin" },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: reminders.evening.hour,
        minute: reminders.evening.minute,
      },
    });
  }
}

export async function clearReminders(): Promise<void> {
  if (!supported) return;
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
}

/** "7:30 pm" */
export function timeLabel(hour: number, minute: number): string {
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${h}:${String(minute).padStart(2, "0")} ${hour < 12 ? "am" : "pm"}`;
}
