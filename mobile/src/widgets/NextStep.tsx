import { Spacer, Text, VStack } from "@expo/ui/swift-ui";
import {
  containerBackground,
  font,
  foregroundStyle,
  lineLimit,
  padding,
  widgetURL,
} from "@expo/ui/swift-ui/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";

/* "Your next step": the home-screen and lock-screen widget. Shows the
   member's next lesson, or a conversation card, as they choose when they
   add it. Never anything anyone wrote, and never a card from Sex and
   Intimacy (the app leaves those out before it gets here).

   The function below runs in the widget's own small runtime: no hooks, no
   imports other than Expo UI, and no outside variables, so the colours
   are written out in full. Keep TypeScript-only syntax (such as "!")
   out of the body: it is sent to the widget as plain JavaScript. The app updates it with updateSnapshot()
   (src/lib/widget.ts). */

/* Props are saved in the shared UserDefaults, which cannot hold null:
   a null here throws a native exception that closes the app at launch
   (build 13). Leave a key out instead of setting it to null. */
export interface NextStepProps {
  lesson?: { eyebrow: string; title: string; url: string };
  card?: { prompt: string; source: string; url: string };
  signedIn: boolean;
}

type NextStepConfig = { show?: "lesson" | "card" };

const NextStep = (props: NextStepProps, environment: WidgetEnvironment<NextStepConfig>) => {
  "widget";
  const cream = "#F5F3EF";
  const sageDark = "#3A5A40";
  const charcoal = "#2D2926";
  const muted = "#5C5651";
  const family = environment.widgetFamily;
  const wantsCard = environment.configuration?.show === "card";
  const card = props.signedIn && wantsCard ? props.card : null;
  const lesson = props.signedIn && !card ? props.lesson : null;

  const eyebrow = card ? "TALK TOGETHER" : lesson ? lesson.eyebrow.toUpperCase() : "NEW FUTURE THERAPY";
  const title = card
    ? card.prompt
    : lesson
      ? lesson.title
      : props.signedIn
        ? "Growth begins with understanding."
        : "Sign in to see your next step.";
  const detail = card ? card.source : lesson ? "Your next lesson" : "";
  const url = card ? card.url : lesson ? lesson.url : "newfuturetherapy://";

  if (family === "accessoryRectangular") {
    return (
      <VStack alignment="leading" spacing={2} modifiers={[widgetURL(url), containerBackground("clear", "widget")]}>
        <Text modifiers={[font({ size: 11, weight: "semibold" }), lineLimit(1)]}>{eyebrow}</Text>
        <Text modifiers={[font({ size: 14, design: "serif" }), lineLimit(2)]}>{title}</Text>
      </VStack>
    );
  }

  const small = family === "systemSmall";
  return (
    <VStack
      alignment="leading"
      spacing={6}
      modifiers={[widgetURL(url), containerBackground(cream, "widget"), padding({ all: 2 })]}
    >
      <Text modifiers={[font({ size: 10, weight: "semibold" }), foregroundStyle(sageDark), lineLimit(1)]}>{eyebrow}</Text>
      <Text
        modifiers={[
          font({ size: small ? 17 : 20, design: "serif", weight: "light" }),
          foregroundStyle(charcoal),
          lineLimit(small ? 4 : 3),
        ]}
      >
        {title}
      </Text>
      <Spacer />
      {detail ? (
        <Text modifiers={[font({ size: 11 }), foregroundStyle(muted), lineLimit(1)]}>{detail}</Text>
      ) : null}
    </VStack>
  );
};

export default createWidget<NextStepProps, NextStepConfig>("NextStep", NextStep, { signedIn: false });
