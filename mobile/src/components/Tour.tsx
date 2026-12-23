import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import {
  Bell,
  BookOpen,
  Check,
  ChevronLeft,
  Compass,
  Download,
  HeartHandshake,
  House,
  Layers,
  LayoutGrid,
  Lightbulb,
  LockKeyhole,
  NotebookPen,
  PenLine,
  Play,
  RotateCcw,
  Route,
  Sparkles,
  SunMedium,
  TrendingUp,
  UserRound,
  Users,
  Wind,
  type LucideIcon,
} from "lucide-react-native";
import Breathing from "@/components/Breathing";
import { Leaf } from "@/components/Logo";
import { Body, Button, Eyebrow, Heading } from "@/components/ui";
import { tap } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { useTour, type ViewNode } from "@/lib/tour";
import { cardShadow, colors, fonts, gutter, motion, radius } from "@/theme";

/* The app tour: a calm, game-like walk through every tab. The screen dims,
   a soft spotlight glides to the real thing being explained, and a card
   says what it is for. Tap the spotlight or "Next" to move on; skip at any
   time. Nothing bounces: the spotlight eases like a slow exhale. */

type Tab = "index" | "programme" | "journey" | "together" | "account";
const PATHS: Record<Tab, "/" | "/programme" | "/journey" | "/together" | "/account"> = {
  index: "/",
  programme: "/programme",
  journey: "/journey",
  together: "/together",
  account: "/account",
};

const CHAPTERS = ["Home", "Programme", "Our journey", "Together", "Account"] as const;
type Chapter = (typeof CHAPTERS)[number];

interface TourStep {
  chapter: Chapter | null;
  tab: Tab;
  /** What to spotlight; falls back to the tab itself. None: a centred card. */
  target?: string;
  icon: LucideIcon;
  title: string;
  body: string;
  scene?: () => ReactNode;
}

const STEPS: TourStep[] = [
  {
    chapter: null,
    tab: "index",
    icon: Compass,
    title: "Let us show you around",
    body: "A short tour of everything in your app, one step at a time. It takes about two minutes. You can skip it, and take it again from your account whenever you like.",
  },
  {
    chapter: "Home",
    tab: "index",
    target: "tab.index",
    icon: House,
    title: "Home is where you begin",
    body: "Whenever you open the app, you land here: your next lesson, your progress and a calmer moment, all in one place.",
  },
  {
    chapter: "Home",
    tab: "index",
    target: "home.next",
    icon: Play,
    title: "Your next step, always first",
    body: "This card always shows the lesson to do next. Tap it to begin, or to carry on exactly where you left off.",
  },
  {
    chapter: "Home",
    tab: "index",
    target: "home.progress",
    icon: TrendingUp,
    title: "Every step counts",
    body: "The ring fills as you complete lessons. There are no deadlines, and nothing is lost if you take a break.",
  },
  {
    chapter: "Home",
    tab: "index",
    target: "home.calm",
    icon: Wind,
    title: "A calmer moment",
    body: "If things feel heavy, tap here to pause and breathe along with a slow, steady guide. It is always one tap away.",
  },
  {
    chapter: "Programme",
    tab: "programme",
    target: "tab.programme",
    icon: Route,
    title: "Your path through the programme",
    body: "Every module and lesson, laid out as a path. Finished lessons are ticked, and you can open any of them again.",
  },
  {
    chapter: "Programme",
    tab: "programme",
    target: "programme.next",
    icon: BookOpen,
    title: "Inside each lesson",
    body: "Each lesson is a short path of steps: a video to watch, something to read, then an exercise or journal questions. Your answers save as you go.",
    scene: LessonScene,
  },
  {
    chapter: "Programme",
    tab: "programme",
    target: "programme.next",
    icon: Lightbulb,
    title: "Take a closer look",
    body: "Inside every lesson, tap Take a closer look whenever you would like an idea explained more simply or in more depth. It suggests questions to help you go further.",
  },
  {
    chapter: "Our journey",
    tab: "journey",
    target: "tab.journey",
    icon: NotebookPen,
    title: "Our journey",
    body: "Your private journal. Write about how you are feeling about each other, yourself and the course, with prompts to help you begin.",
  },
  {
    chapter: "Our journey",
    tab: "journey",
    target: "journey.header",
    icon: LockKeyhole,
    title: "Reflect on what you wrote",
    body: "Tap Reflect on any entry, and NewFuture Reflections asks gentle questions to help you say more. It runs on Apple Intelligence on your iPhone, so the conversation is not sent to us or anyone else.",
  },
  {
    chapter: "Together",
    tab: "together",
    target: "tab.together",
    icon: HeartHandshake,
    title: "Together",
    body: "A shared space for you and your partner: your weeks of practice, small tools to use together, and anything your partner chooses to share.",
  },
  {
    chapter: "Together",
    tab: "together",
    target: "together.checkin",
    icon: SunMedium,
    title: "Check in",
    body: "A quick way to note how you are feeling, day by day, and see it over time. Your check-ins stay private unless you choose to share them.",
  },
  {
    chapter: "Together",
    tab: "together",
    target: "together.cards",
    icon: Layers,
    title: "Conversation cards",
    body: "Questions to open up the conversations that matter, one card at a time, for each module of the programme.",
  },
  {
    chapter: "Together",
    tab: "together",
    target: "together.shared",
    icon: Users,
    title: "Shared with you",
    body: "Once you and your partner have both shared your answers to an exercise, theirs gather here. Nothing you write is shared unless you choose.",
  },
  {
    chapter: "Account",
    tab: "account",
    target: "tab.account",
    icon: UserRound,
    title: "Your account",
    body: "Your details, your partner, reminders and saved lessons all live here.",
  },
  {
    chapter: "Account",
    tab: "account",
    target: "account.partner",
    icon: Users,
    title: "Link with your partner",
    body: "Each of you has your own account. Send an invitation from here to link them. You each keep a private space either way.",
  },
  {
    chapter: "Account",
    tab: "account",
    target: "account.reminders",
    icon: Bell,
    title: "Gentle reminders",
    body: "Choose a weekly nudge towards your next lesson, or an evening check-in, on the day and at the time that suit you.",
  },
  {
    chapter: "Account",
    tab: "account",
    target: "account.downloads",
    icon: Download,
    title: "Take lessons with you",
    body: "Choose Save for offline on a lesson to watch it without a connection. Everything you have saved is kept here.",
  },
  {
    chapter: "Account",
    tab: "account",
    icon: LayoutGrid,
    title: "Your next step at a glance",
    body: "Add our widget to your home screen: touch and hold an empty space, tap Edit, then Add widget, and choose NewFuture.",
    scene: WidgetScene,
  },
  {
    chapter: "Account",
    tab: "account",
    target: "account.tour",
    icon: RotateCcw,
    title: "Come back any time",
    body: "You can take this tour again from here whenever you like.",
  },
  {
    chapter: null,
    tab: "index",
    icon: Sparkles,
    title: "You are ready to explore",
    body: "Growth begins with understanding. Begin your first lesson whenever it feels right, with no pressure to rush.",
  },
];

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
}

interface Placement {
  hole: Rect;
  /** Where the card sits: below the spotlight, above it, or in the middle. */
  card: { top?: number; bottom?: number } | "centre";
}

const PAD = 8;
const GAP = 14;
const EASE = Easing.bezier(...motion.ease);

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function measure(node: ViewNode): Promise<{ x: number; y: number; w: number; h: number } | null> {
  return new Promise((resolve) => {
    try {
      node.measureInWindow((x, y, w, h) => resolve(w > 0 && h > 0 ? { x, y, w, h } : null));
    } catch {
      resolve(null);
    }
  });
}

/* The spotlight glides between targets on the JS thread, so the dimmed
   layer's path and the ring always agree, on every platform. */
function useGlide(to: Rect, reduced: boolean): Rect {
  const [now, setNow] = useState(to);
  const from = useRef(to);
  const shown = useRef(to);
  useEffect(() => {
    if (reduced) {
      shown.current = to;
      setNow(to);
      return;
    }
    from.current = shown.current;
    const start = Date.now();
    const duration = 650;
    let frame = 0;
    const ease = Easing.bezier(...motion.ease).factory();
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / duration);
      const k = ease(t);
      const a = from.current;
      const next = {
        x: a.x + (to.x - a.x) * k,
        y: a.y + (to.y - a.y) * k,
        w: a.w + (to.w - a.w) * k,
        h: a.h + (to.h - a.h) * k,
        r: a.r + (to.r - a.r) * k,
      };
      shown.current = next;
      setNow(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, reduced]);
  return now;
}

function holePath(W: number, H: number, { x, y, w, h, r }: Rect) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  return (
    `M0 0H${W}V${H}H0Z` +
    `M${x + rr} ${y}H${x + w - rr}A${rr} ${rr} 0 0 1 ${x + w} ${y + rr}` +
    `V${y + h - rr}A${rr} ${rr} 0 0 1 ${x + w - rr} ${y + h}` +
    `H${x + rr}A${rr} ${rr} 0 0 1 ${x} ${y + h - rr}` +
    `V${y + rr}A${rr} ${rr} 0 0 1 ${x + rr} ${y}Z`
  );
}

/** Starts the tour by itself the first time the tabs are on screen. */
export function useTourAutoStart() {
  const tour = useTour();
  const { home } = useSession();
  const ready = Boolean(tour?.pending && !tour.running && home?.course && !home.access.needsAgreement);
  useFocusEffect(
    useCallback(() => {
      if (!ready) return;
      // A short pause, so passing through on the way to a lesson does not start it.
      const timer = setTimeout(() => tour?.start(), 900);
      return () => clearTimeout(timer);
    }, [ready, tour])
  );
}

export default function Tour() {
  const tour = useTour();
  if (!tour?.running) return null;
  return <TourOverlay />;
}

function TourOverlay() {
  const tour = useTour()!;
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const [step, setStep] = useState(0);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const [reduced, setReduced] = useState(false);
  const cardHeight = useRef(300);
  const visited = useRef(new Set<Tab>());
  const currentTab = useRef<Tab | null>(null);
  const run = useRef(0);

  const centre: Rect = { x: W / 2, y: H / 2, w: 0, h: 0, r: 0 };
  const [holeTarget, setHoleTarget] = useState<Rect>(centre);
  const hole = useGlide(holeTarget, reduced);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => {});
  }, []);

  const current = STEPS[step];

  // Move to a step: open its tab, find what it points at, bring it into view.
  useEffect(() => {
    const id = ++run.current;
    const alive = () => id === run.current;
    setPlacement(null);

    void (async () => {
      const s = STEPS[step];
      if (currentTab.current !== s.tab) {
        currentTab.current = s.tab;
        router.navigate(PATHS[s.tab]);
        // The first visit to a tab lets its own gentle reveal finish first.
        await wait(visited.current.has(s.tab) ? 380 : 1150);
        visited.current.add(s.tab);
      } else {
        await wait(120);
      }
      if (!alive()) return;

      if (!s.target) {
        setHoleTarget({ x: W / 2, y: H / 2, w: 0, h: 0, r: 0 });
        setPlacement({ hole: centre, card: "centre" });
        return;
      }

      const barNode = tour.targets.get("tab.bar");
      const bar = barNode ? await measure(barNode) : null;
      const zoneTop = insets.top + 12;
      const zoneBottom = (bar?.y ?? H - 84) - 12;
      const isTab = s.target.startsWith("tab.");

      let node = tour.targets.get(s.target) ?? tour.targets.get(`tab.${s.tab}`);
      let box = node ? await measure(node) : null;
      if (!alive()) return;

      // Not on screen, or no room for the card: scroll it near the top.
      const scroller = tour.scrollers.get(s.tab);
      if (box && !isTab && scroller?.ref.current) {
        const need = cardHeight.current + GAP + PAD;
        const fitsBelow = box.y + box.h + need <= zoneBottom;
        const fitsAbove = box.y - need >= zoneTop;
        const onScreen = box.y - PAD >= zoneTop && box.y + box.h + PAD <= zoneBottom;
        if (!onScreen || (!fitsBelow && !fitsAbove)) {
          const y = Math.max(0, scroller.y + box.y - (zoneTop + PAD + 4));
          scroller.ref.current.scrollTo({ y, animated: !reduced });
          scroller.y = y;
          await wait(reduced ? 80 : 480);
          if (!alive()) return;
          node = tour.targets.get(s.target) ?? node;
          box = node ? await measure(node) : box;
        }
      }
      if (!alive()) return;

      if (!box) {
        setHoleTarget({ x: W / 2, y: H / 2, w: 0, h: 0, r: 0 });
        setPlacement({ hole: centre, card: "centre" });
        return;
      }

      const left = Math.max(8, box.x - PAD);
      const right = Math.min(W - 8, box.x + box.w + PAD);
      const r: Rect = {
        x: left,
        y: box.y - PAD,
        w: right - left,
        h: box.h + PAD * 2,
        r: isTab ? 22 : radius.card + 4,
      };
      setHoleTarget(r);
      const spaceBelow = zoneBottom - (r.y + r.h);
      const spaceAbove = r.y - zoneTop;
      const card =
        !isTab && spaceBelow >= cardHeight.current + GAP
          ? { top: r.y + r.h + GAP }
          : spaceAbove >= cardHeight.current + GAP || isTab
            ? { bottom: H - r.y + GAP }
            : spaceBelow > spaceAbove
              ? { bottom: Math.max(insets.bottom, 12) + 8 }
              : { top: zoneTop };
      setPlacement({ hole: r, card });
    })();
  }, [step]);

  function close() {
    run.current++;
    tour.scrollers.forEach((s) => {
      s.ref.current?.scrollTo({ y: 0, animated: false });
      s.y = 0;
    });
    router.navigate("/");
    tour.finish();
  }

  const go = (to: number) => {
    tap();
    if (to >= STEPS.length) return close();
    setStep(Math.max(0, to));
  };

  const first = step === 0;
  const last = step === STEPS.length - 1;
  const centred = placement?.card === "centre";
  const hasHole = Boolean(current.target) && placement && !centred;

  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      {/* The dimmed screen, with a soft window cut where we are looking */}
      <Animated.View entering={FadeIn.duration(600).reduceMotion(ReduceMotion.System)} style={StyleSheet.absoluteFill}>
        <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={() => {}}>
          <Svg width={W} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Path d={holePath(W, H, hole)} fill="rgba(45,41,38,0.74)" fillRule="evenodd" />
          </Svg>
        </Pressable>
      </Animated.View>

      {hasHole && (
        <>
          <Glow hole={hole} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next"
            onPress={() => go(step + 1)}
            style={{ position: "absolute", left: hole.x, top: hole.y, width: hole.w, height: hole.h, borderRadius: hole.r }}
          />
        </>
      )}

      {placement && (
        <Animated.View
          key={step}
          entering={FadeInDown.duration(motion.duration)
            .easing(EASE)
            .withInitialValues({ opacity: 0, transform: [{ translateY: centred ? motion.rise : 16 }] })
            .reduceMotion(ReduceMotion.System)}
          exiting={FadeOut.duration(180).reduceMotion(ReduceMotion.System)}
          onLayout={(e) => {
            if (!centred) cardHeight.current = Math.max(200, e.nativeEvent.layout.height);
          }}
          style={[
            styles.cardWrap,
            centred
              ? { top: insets.top + 24, bottom: Math.max(insets.bottom, 16) + 16, justifyContent: "center" }
              : placement.card === "centre"
                ? null
                : placement.card,
          ]}
          pointerEvents="box-none"
        >
          {centred && (first || last || !current.scene) ? (
            <CentreCard
              step={step}
              first={first}
              last={last}
              onNext={() => go(step + 1)}
              onBack={() => go(step - 1)}
              onSkip={close}
            />
          ) : (
            <CoachCard step={step} onNext={() => go(step + 1)} onBack={() => go(step - 1)} onSkip={close} />
          )}
        </Animated.View>
      )}
    </View>
  );
}

/* A breathing ring around the spotlight. */
function Glow({ hole }: { hole: Rect }) {
  const breath = useSharedValue(0);
  useEffect(() => {
    breath.value = withRepeat(
      withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.sin), reduceMotion: ReduceMotion.System }),
      -1,
      true,
      undefined,
      ReduceMotion.System
    );
  }, [breath]);
  const outer = useAnimatedStyle(() => ({ opacity: 0.25 + breath.value * 0.45 }));
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: hole.x - 5, top: hole.y - 5, width: hole.w + 10, height: hole.h + 10 }}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.glowOuter, { borderRadius: hole.r + 5 }, outer]} />
      <View style={[styles.glowInner, { borderRadius: hole.r + 1 }]} />
    </View>
  );
}

/* Where you are in the tour, as five chapters, like levels on a map. */
function Chapters({ step }: { step: number }) {
  const s = STEPS[step];
  return (
    <View style={styles.chapters} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {CHAPTERS.map((c) => {
        const steps = STEPS.map((x, i) => ({ x, i })).filter(({ x }) => x.chapter === c);
        const firstIndex = steps[0].i;
        const lastIndex = steps[steps.length - 1].i;
        const fill = step > lastIndex ? 1 : step < firstIndex ? 0 : (step - firstIndex + 1) / steps.length;
        return <ChapterBar key={c} fill={fill} on={s.chapter === c} />;
      })}
    </View>
  );
}

function ChapterBar({ fill, on }: { fill: number; on: boolean }) {
  const width = useSharedValue(fill);
  useEffect(() => {
    width.value = withTiming(fill, { duration: 700, easing: EASE, reduceMotion: ReduceMotion.System });
  }, [fill, width]);
  const style = useAnimatedStyle(() => ({ width: `${width.value * 100}%` }));
  return (
    <View style={[styles.chapter, on && { backgroundColor: colors.sageLight }]}>
      <Animated.View style={[styles.chapterFill, style]} />
    </View>
  );
}

function Counter({ step }: { step: number }) {
  // The welcome and the ending are not counted.
  const total = STEPS.length - 2;
  return (
    <Text style={styles.counter} accessibilityLabel={`Step ${step} of ${total}`}>
      {step} of {total}
    </Text>
  );
}

function CoachCard({ step, onNext, onBack, onSkip }: { step: number; onNext: () => void; onBack: () => void; onSkip: () => void }) {
  const s = STEPS[step];
  const Icon = s.icon;
  const Scene = s.scene;
  const chapterDone = STEPS[step + 1]?.chapter !== s.chapter && s.chapter !== null;
  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <Eyebrow>{s.chapter}</Eyebrow>
        <Counter step={step} />
        <View style={{ flex: 1 }} />
        <Pressable accessibilityRole="button" onPress={onSkip} style={({ pressed }) => [styles.skip, pressed && { backgroundColor: colors.sagePale }]}>
          <Text style={styles.skipLabel}>Skip tour</Text>
        </Pressable>
      </View>
      <Chapters step={step} />
      {Scene && (
        <View style={styles.scene}>
          <Scene />
        </View>
      )}
      <View style={styles.titleRow}>
        <View style={styles.badge}>
          <Icon size={20} color={colors.sageDark} strokeWidth={2} />
        </View>
        <Heading size={27} style={{ flex: 1 }}>
          {s.title}
        </Heading>
      </View>
      <Body style={{ color: colors.muted }}>{s.body}</Body>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={onBack}
          style={({ pressed }) => [styles.back, pressed && { backgroundColor: colors.sagePale }]}
        >
          <ChevronLeft size={22} color={colors.sageDark} strokeWidth={2} />
        </Pressable>
        <Button label={chapterDone ? "Next chapter" : "Next"} onPress={onNext} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

function CentreCard({
  step,
  first,
  last,
  onNext,
  onBack,
  onSkip,
}: {
  step: number;
  first: boolean;
  last: boolean;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}) {
  const s = STEPS[step];
  return (
    <View style={[styles.card, styles.centreCard]}>
      <View style={{ alignItems: "center", justifyContent: "center", height: 176 }}>
        {last ? <FinishArt /> : <WelcomeArtSmall />}
      </View>
      <Eyebrow style={{ textAlign: "center" }}>{first ? "Welcome to your app" : "Tour complete"}</Eyebrow>
      <Heading size={34} style={{ textAlign: "center" }}>
        {s.title}
      </Heading>
      <Body style={{ textAlign: "center", fontSize: 17, lineHeight: 28 }}>{s.body}</Body>
      {first && <ChapterPreview />}
      <View style={{ gap: 4, alignSelf: "stretch", marginTop: 4 }}>
        <Button label={first ? "Show me around" : "Start exploring"} onPress={onNext} />
        {first ? (
          <Button label="Skip for now" variant="quiet" arrow={false} onPress={onSkip} />
        ) : (
          <Button label="Back" variant="quiet" arrow={false} onPress={onBack} />
        )}
      </View>
    </View>
  );
}

/* The five chapters, previewed as a row of stops on the welcome card. */
function ChapterPreview() {
  const icons: LucideIcon[] = [House, Route, NotebookPen, HeartHandshake, UserRound];
  return (
    <View style={styles.preview} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.previewLine} />
      {icons.map((Icon, i) => (
        <Animated.View
          key={i}
          entering={FadeInDown.duration(motion.duration)
            .delay(300 + i * 140)
            .easing(EASE)
            .withInitialValues({ opacity: 0, transform: [{ translateY: 12 }] })
            .reduceMotion(ReduceMotion.System)}
          style={styles.previewStop}
        >
          <Icon size={18} color={colors.sageDark} strokeWidth={2} />
        </Animated.View>
      ))}
    </View>
  );
}

function WelcomeArtSmall() {
  return (
    <Breathing size={176}>
      <Animated.View entering={FadeIn.duration(motion.duration).delay(250).reduceMotion(ReduceMotion.System)}>
        <Compass size={46} color={colors.sageDark} strokeWidth={1.5} />
      </Animated.View>
    </Breathing>
  );
}

function FinishArt() {
  return (
    <Breathing size={176}>
      <Animated.View entering={FadeIn.duration(motion.duration).delay(250).reduceMotion(ReduceMotion.System)}>
        <Leaf height={70} fill={colors.sageDark} vein={colors.cream} />
      </Animated.View>
      <Animated.View
        entering={FadeInDown.duration(motion.duration).delay(700).easing(EASE).reduceMotion(ReduceMotion.System)}
        style={styles.finishTick}
      >
        <Check size={16} color={colors.cream} strokeWidth={3} />
      </Animated.View>
    </Breathing>
  );
}

/* Watch, read, write: the three kinds of step inside a lesson. */
function LessonScene() {
  const stones: { icon: LucideIcon; label: string }[] = [
    { icon: Play, label: "Watch" },
    { icon: BookOpen, label: "Read" },
    { icon: PenLine, label: "Write" },
  ];
  return (
    <View style={styles.lessonScene}>
      {stones.map((s, i) => (
        <Animated.View
          key={s.label}
          entering={FadeInDown.duration(motion.duration)
            .delay(250 + i * 220)
            .easing(EASE)
            .withInitialValues({ opacity: 0, transform: [{ translateY: 14 }] })
            .reduceMotion(ReduceMotion.System)}
          style={{ alignItems: "center", gap: 6 }}
        >
          <View style={[styles.stone, i === 0 && { backgroundColor: colors.sageDark, borderColor: colors.sageDark }]}>
            <s.icon size={20} color={i === 0 ? colors.cream : colors.sageDark} strokeWidth={2} />
          </View>
          <Text style={styles.stoneLabel}>{s.label}</Text>
        </Animated.View>
      ))}
    </View>
  );
}

/* A small picture of the home screen widget. */
function WidgetScene() {
  const float = useSharedValue(0);
  useEffect(() => {
    float.value = withRepeat(
      withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin), reduceMotion: ReduceMotion.System }),
      -1,
      true,
      undefined,
      ReduceMotion.System
    );
  }, [float]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -4 * float.value }] }));
  return (
    <View style={styles.widgetScene} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {[0, 1].map((i) => (
        <View key={`a${i}`} style={styles.appIcon} />
      ))}
      <Animated.View style={[styles.widget, style]}>
        <Text style={styles.widgetEyebrow}>MODULE 1</Text>
        <Text style={styles.widgetTitle} numberOfLines={2}>
          Your next lesson
        </Text>
        <View style={{ flex: 1 }} />
        <Leaf height={18} fill={colors.sage} vein={colors.cream} />
      </Animated.View>
      {[2, 3].map((i) => (
        <View key={`b${i}`} style={styles.appIcon} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  cardWrap: { position: "absolute", left: gutter - 6, right: gutter - 6 },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.card + 4,
    borderWidth: 1,
    borderColor: colors.greyLight,
    padding: 20,
    gap: 12,
    ...cardShadow,
    shadowOpacity: 0.18,
    shadowRadius: 24,
  },
  centreCard: { alignItems: "center", paddingTop: 12, paddingBottom: 12, gap: 10, backgroundColor: colors.cream },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: -6 },
  counter: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    color: colors.muted,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  skip: { minHeight: 44, paddingHorizontal: 12, marginRight: -8, borderRadius: radius.pill, justifyContent: "center" },
  skipLabel: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.sageDark },
  chapters: { flexDirection: "row", gap: 5 },
  chapter: { flex: 1, height: 6, borderRadius: radius.pill, backgroundColor: colors.sagePale, overflow: "hidden" },
  chapterFill: { height: "100%", borderRadius: radius.pill, backgroundColor: colors.sageDark },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 2 },
  badge: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.sagePale,
    alignItems: "center",
    justifyContent: "center",
  },
  actions: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 4 },
  back: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.greyLight,
    alignItems: "center",
    justifyContent: "center",
  },
  glowOuter: { borderWidth: 3, borderColor: colors.sageLight },
  glowInner: { position: "absolute", left: 4, top: 4, right: 4, bottom: 4, borderWidth: 1.5, borderColor: colors.cream },
  preview: { flexDirection: "row", justifyContent: "space-between", alignSelf: "stretch", paddingHorizontal: 8, marginVertical: 6 },
  previewLine: { position: "absolute", left: 30, right: 30, top: 21, height: 2, borderRadius: 1, backgroundColor: colors.sageLight },
  previewStop: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.sageLight,
    alignItems: "center",
    justifyContent: "center",
  },
  finishTick: {
    position: "absolute",
    right: 52,
    top: 50,
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    backgroundColor: colors.sage,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.white,
  },
  scene: {
    backgroundColor: colors.sagePale,
    borderRadius: radius.panel,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  lessonScene: { flexDirection: "row", gap: 28, alignItems: "center" },
  stone: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.sageLight,
    alignItems: "center",
    justifyContent: "center",
  },
  stoneLabel: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.charcoal },
  widgetScene: { flexDirection: "row", alignItems: "center", gap: 12 },
  appIcon: { width: 40, height: 40, borderRadius: 11, backgroundColor: "rgba(107,140,111,0.22)" },
  widget: {
    width: 104,
    height: 104,
    borderRadius: 24,
    backgroundColor: colors.cream,
    borderWidth: 1,
    borderColor: colors.sageLight,
    padding: 12,
    gap: 4,
    ...cardShadow,
  },
  widgetEyebrow: { fontFamily: fonts.bodyMedium, fontSize: 9, letterSpacing: 1.4, color: colors.sageDark },
  widgetTitle: { fontFamily: fonts.headingMedium, fontSize: 18, lineHeight: 20, color: colors.charcoal },
});
