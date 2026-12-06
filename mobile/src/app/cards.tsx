import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, {
  Easing,
  ReduceMotion,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { ArrowLeft, ArrowRight, Info, Shuffle, X } from "lucide-react-native";
import Decor from "@/components/Decor";
import { Loading } from "@/components/States";
import { Body, Card, Eyebrow, Heading, Small } from "@/components/ui";
import { friendlyError, type AppConversationCard } from "@/lib/api";
import { useCompanion } from "@/lib/companion";
import { tap } from "@/lib/haptics";
import { cardShadow, colors, fonts, gutter, motion, radius, touch } from "@/theme";

/* Conversation cards: questions from the lessons, to talk through
   together on one phone. Swipe, or use the arrows, to move between cards.
   Every card names the lesson it comes from, and any card can be skipped. */

function shuffled<T>(list: T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const ease = Easing.bezier(...motion.ease);

function Deck({ cards, onIndex }: { cards: AppConversationCard[]; onIndex?: (i: number) => void }) {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const x = useSharedValue(0);
  const card = cards[index];

  function move(step: number) {
    const next = (index + step + cards.length) % cards.length;
    setIndex(next);
    onIndex?.(next);
  }
  function settle(step: number) {
    move(step);
    x.value = -step * width * 0.4;
    x.value = withTiming(0, { duration: motion.quick, easing: ease, reduceMotion: ReduceMotion.System });
  }

  const pan = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .onUpdate((e) => {
      x.value = e.translationX;
    })
    .onEnd((e) => {
      const step = e.translationX < -80 || e.velocityX < -600 ? 1 : e.translationX > 80 || e.velocityX > 600 ? -1 : 0;
      if (step === 0) {
        x.value = withTiming(0, { duration: motion.quick, easing: ease, reduceMotion: ReduceMotion.System });
        return;
      }
      x.value = withTiming(
        -step * width,
        { duration: motion.quick, easing: ease, reduceMotion: ReduceMotion.System },
        (finished) => {
          if (finished) runOnJS(settle)(step);
        }
      );
    });

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { rotate: `${x.value / 60}deg` }],
    opacity: 1 - Math.min(0.5, Math.abs(x.value) / (width * 1.5)),
  }));

  if (!card) return null;
  return (
    <View style={{ gap: 18 }}>
      <View style={{ minHeight: 360 }}>
        {/* The next card waits underneath. */}
        <View style={[styles.card, styles.under]} />
        <GestureDetector gesture={pan}>
          <Animated.View
            style={[styles.card, style]}
            accessible
            accessibilityLabel={`Card ${index + 1} of ${cards.length}. ${card.prompt}. From ${card.source}.`}
            accessibilityActions={[
              { name: "increment", label: "Next card" },
              { name: "decrement", label: "Previous card" },
            ]}
            onAccessibilityAction={(e) => move(e.nativeEvent.actionName === "increment" ? 1 : -1)}
          >
            <Decor />
            <Eyebrow>
              Card {index + 1} of {cards.length}
            </Eyebrow>
            <Text style={styles.prompt} maxFontSizeMultiplier={1.4}>
              {card.prompt}
            </Text>
            <Small>From {card.source}</Small>
          </Animated.View>
        </GestureDetector>
      </View>
      <View style={styles.arrows}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous card"
          onPress={() => {
            tap();
            settle(-1);
          }}
          style={({ pressed }) => [styles.arrow, pressed && { backgroundColor: colors.sagePale }]}
        >
          <ArrowLeft size={22} color={colors.sageDark} strokeWidth={2} />
        </Pressable>
        <Small style={{ flex: 1, textAlign: "center" }}>Swipe for another question</Small>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next card"
          onPress={() => {
            tap();
            settle(1);
          }}
          style={({ pressed }) => [styles.arrow, styles.arrowMain, pressed && { backgroundColor: colors.charcoal }]}
        >
          <ArrowRight size={22} color={colors.cream} strokeWidth={2} />
        </Pressable>
      </View>
    </View>
  );
}

export default function Cards() {
  const insets = useSafeAreaInsets();
  const { deck: wanted } = useLocalSearchParams<{ deck?: string }>();
  const { data, error } = useCompanion();
  const [deckId, setDeckId] = useState<string>(wanted ?? "all");
  const [seed, setSeed] = useState(0);
  const [showHow, setShowHow] = useState(false);

  const decks = data?.cards.decks ?? [];
  const cards = useMemo(() => {
    if (deckId === "all") return shuffled(decks.flatMap((d) => d.cards));
    return decks.find((d) => d.moduleId === deckId)?.cards ?? [];
  }, [decks, deckId, seed]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!data) {
    return error ? (
      <View style={[styles.fill, { padding: gutter, paddingTop: insets.top + 80 }]}>
        <Card style={{ gap: 12 }}>
          <Heading size={28}>We could not open the cards</Heading>
          <Body>{friendlyError(error)}</Body>
        </Card>
      </View>
    ) : (
      <Loading />
    );
  }

  return (
    <GestureHandlerRootView style={styles.fill}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32 }}>
        <View style={styles.top}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/together"))}
            style={styles.round}
          >
            <X size={22} color={colors.charcoal} strokeWidth={2} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={showHow ? "Hide how to use the cards" : "How to use the cards"}
            onPress={() => {
              tap();
              setShowHow((v) => !v);
            }}
            style={styles.round}
          >
            <Info size={22} color={colors.sageDark} strokeWidth={2} />
          </Pressable>
        </View>

        <View style={{ paddingHorizontal: gutter, gap: 10 }}>
          <Eyebrow>Talk together</Eyebrow>
          <Heading size={38}>Conversation cards</Heading>
          <Body>{data.cards.intro}</Body>
          {showHow && (
            <Card tinted style={{ gap: 8 }}>
              {data.cards.howTo.map((line) => (
                <Body key={line}>{line}</Body>
              ))}
            </Card>
          )}
        </View>

        {decks.length === 0 ? (
          <View style={{ padding: gutter }}>
            <Card tinted>
              <Body>Cards appear here for each module in your programme.</Body>
            </Card>
          </View>
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {[{ moduleId: "all", label: "All modules" }, ...decks.map((d) => ({ moduleId: d.moduleId, label: d.label === "Introduction" ? d.title : `${d.label}: ${d.title}` }))].map(
                (d) => {
                  const on = deckId === d.moduleId;
                  return (
                    <Pressable
                      key={d.moduleId}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      onPress={() => {
                        tap();
                        if (d.moduleId === "all" && on) setSeed((s) => s + 1);
                        setDeckId(d.moduleId);
                      }}
                      style={[styles.chip, on && styles.chipOn]}
                    >
                      {d.moduleId === "all" && <Shuffle size={16} color={on ? colors.cream : colors.sageDark} strokeWidth={2} />}
                      <Text style={[styles.chipText, on && { color: colors.cream }]} numberOfLines={1}>
                        {d.label}
                      </Text>
                    </Pressable>
                  );
                }
              )}
            </ScrollView>
            <View style={{ paddingHorizontal: gutter }}>
              <Deck key={`${deckId}-${seed}`} cards={cards} />
            </View>
          </>
        )}
      </ScrollView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  top: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 12 },
  round: { width: touch, height: touch, borderRadius: touch / 2, alignItems: "center", justifyContent: "center" },
  chips: { paddingHorizontal: gutter, paddingVertical: 20, gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    maxWidth: 260,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.greyLight,
    backgroundColor: colors.white,
  },
  chipOn: { backgroundColor: colors.sageDark, borderColor: colors.sageDark },
  chipText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.sageDark },
  card: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: colors.white,
    borderRadius: radius.sheet,
    borderWidth: 1,
    borderColor: colors.greyLight,
    padding: 28,
    gap: 18,
    justifyContent: "center",
    overflow: "hidden",
    ...cardShadow,
  },
  under: { transform: [{ rotate: "-2deg" }, { scale: 0.97 }], backgroundColor: colors.sagePale },
  prompt: { fontFamily: fonts.heading, fontSize: 32, lineHeight: 40, color: colors.charcoal },
  arrows: { flexDirection: "row", alignItems: "center", gap: 12 },
  arrow: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: colors.greyLight,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  arrowMain: { backgroundColor: colors.sageDark, borderColor: colors.sageDark },
});
