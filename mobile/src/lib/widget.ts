import { Platform } from "react-native";
import type { AppHome } from "./api";
import { cardOfTheDay, refreshCompanion } from "./companion";
import type { NextStepProps } from "@/widgets/NextStep";

/* Keeps the home-screen widget in step with the app: the next lesson and
   today's conversation card. iOS only. */

async function widget() {
  if (Platform.OS !== "ios") return null;
  try {
    return (await import("@/widgets/NextStep")).default;
  } catch {
    return null;
  }
}

export async function updateWidget(home: AppHome | null): Promise<void> {
  const w = await widget();
  if (!w) return;
  const props: NextStepProps = { lesson: null, card: null, signedIn: Boolean(home) };
  const course = home?.course;
  if (course?.nextLessonId) {
    for (const module of course.modules) {
      const lesson = module.lessons.find((l) => l.id === course.nextLessonId);
      if (lesson) {
        props.lesson = { eyebrow: module.label, title: lesson.title, url: `newfuturetherapy://lesson/${lesson.id}` };
        break;
      }
    }
  }
  const companion = home?.course ? await refreshCompanion().catch(() => null) : null;
  try {
    // A week ahead, so the card changes each morning without the app open.
    const entries = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      if (i > 0) {
        date.setDate(date.getDate() + i);
        date.setHours(0, 1, 0, 0);
      }
      const card = cardOfTheDay(companion, date);
      return {
        date,
        props: {
          ...props,
          card: card ? { prompt: card.prompt, source: card.source, url: "newfuturetherapy://cards" } : null,
        },
      };
    });
    w.updateTimeline(entries);
  } catch {
    // The widget extension is not in this build (development preview).
  }
}

export async function clearWidget(): Promise<void> {
  const w = await widget();
  try {
    w?.updateSnapshot({ lesson: null, card: null, signedIn: false });
  } catch {
    // Nothing to clear.
  }
}
