import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import { router } from "expo-router";
import * as Notifications from "expo-notifications";
import { sendQueuedCompletions } from "./offline";
import { registerPush } from "./push";
import { applyReminders, loadReminders } from "./reminders";
import { useSession } from "./session";
import { updateWidget } from "./widget";

/* Keeps the phone-side features in step with the member's programme:
   reminders name the right next lesson, the widget shows it, the push
   token is registered, and lessons finished offline are sent. Tapping a
   reminder or a partner nudge opens the right screen. */
export function useEngagement() {
  const { session, home, refreshHome } = useSession();
  const registered = useRef<string | null>(null);
  const signedIn = Boolean(session);

  // The next lesson, for the weekly reminder and the widget.
  const course = home?.course ?? null;
  const nextId = course?.nextLessonId ?? null;
  const nextTitle =
    course?.modules.flatMap((m) => m.lessons).find((l) => l.id === nextId)?.title ?? null;

  useEffect(() => {
    if (!home) return;
    void loadReminders().then((r) => applyReminders(r, nextId && nextTitle ? { id: nextId, title: nextTitle } : null));
    void updateWidget(home);
  }, [home, nextId, nextTitle]);

  useEffect(() => {
    const userId = session?.user.id ?? null;
    if (!userId || registered.current === userId) return;
    registered.current = userId;
    void registerPush();
    void sendQueuedCompletions().then((sent) => {
      if (sent) void refreshHome();
    });
  }, [session?.user.id, refreshHome]);

  // Open what a notification points to.
  const response = Platform.OS === "web" ? null : Notifications.useLastNotificationResponse(); // eslint-disable-line react-hooks/rules-of-hooks
  const handled = useRef<string | null>(null);
  useEffect(() => {
    if (!signedIn || !response) return;
    const id = response.notification.request.identifier + response.notification.date;
    if (handled.current === id) return;
    handled.current = id;
    const url = response.notification.request.content.data?.url;
    if (typeof url === "string" && url.startsWith("/")) {
      // Let the tabs mount first.
      setTimeout(() => router.push(url as never), 300);
    }
  }, [response, signedIn]);
}
