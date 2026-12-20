import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";
import { Image } from "expo-image";
import { Check, ChevronDown, RotateCw } from "lucide-react-native";
import { sendExercise, type AppBlock, type AppExerciseState } from "@/lib/api";
import { colors, fonts, radius, space } from "@/theme";
import { Body, Button, Card, Dash, Eyebrow, Heading, Small } from "@/components/ui";
import { courseIcon } from "@/components/icons";
import { tap } from "@/lib/haptics";
import RichText, { withBold } from "./RichText";
import VideoBlock from "./VideoBlock";
import { Checkin, Journal, Paired, Quiz, Worksheet } from "@/components/exercises/Exercises";
import Download from "@/components/exercises/Download";
import type { ExerciseContext } from "@/components/exercises/parts";

/* One lesson step, drawn natively. Each kind matches a block kind in the
   website's course content (src/lib/content/courses/types.ts). */

/** The short label above a step, the same wording as the website. */
export function stepLabel(block: AppBlock, index: number): string {
  switch (block.kind) {
    case "video":
      return "Watch";
    case "audio":
      return "Listen";
    case "prose":
      return index === 0 ? "Introduction" : "Read";
    case "quote":
      return "A thought to hold";
    case "photo":
      return "Laura and Esther";
    case "iconCards":
    case "accordion":
    case "contrast":
    case "flipCards":
    case "flow":
      return "Explore";
    case "callout":
      return "Remember";
    case "tapChoice":
      return "Your turn";
    case "download":
      return "Worksheet";
    default:
      return "Reflect";
  }
}

function Intro({ heading, intro }: { heading?: string; intro?: string }) {
  if (!heading && !intro) return null;
  return (
    <View style={{ gap: 10, marginBottom: 20 }}>
      {heading && <Heading size={30}>{heading}</Heading>}
      {intro && <RichText body={intro} />}
    </View>
  );
}

function Note({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <View style={styles.note}>
      <RichText body={children} style={{ color: colors.charcoal }} />
    </View>
  );
}

function IconBadge({ name, onDark }: { name?: string; onDark?: boolean }) {
  const Icon = courseIcon(name);
  return (
    <View style={[styles.badge, onDark && { backgroundColor: "rgba(196,217,198,0.16)" }]}>
      <Icon size={22} color={onDark ? colors.sageLight : colors.sageDark} strokeWidth={2} />
    </View>
  );
}

function AccordionItem({ icon, title, body }: { icon?: string; title: string; body: string }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={[styles.row, open && { borderColor: colors.sageLight }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => {
          tap();
          setOpen((v) => !v);
        }}
        style={styles.rowHead}
      >
        {icon && <IconBadge name={icon} />}
        <Text style={styles.rowTitle}>{title}</Text>
        <ChevronDown
          size={20}
          color={colors.sageDark}
          strokeWidth={2}
          style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }}
        />
      </Pressable>
      {open && (
        <Animated.View entering={FadeIn.duration(350).reduceMotion(ReduceMotion.System)} style={styles.rowBody}>
          <RichText body={body} />
        </Animated.View>
      )}
    </View>
  );
}

function FlipCard({ item }: { item: { frontLabel?: string; front: string; backLabel?: string; back: string } }) {
  const [turned, setTurned] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Turns the card over"
      onPress={() => {
        tap();
        setTurned((v) => !v);
      }}
      style={[styles.flip, turned && styles.flipBack]}
    >
      <Animated.View
        key={turned ? "back" : "front"}
        entering={FadeIn.duration(450).reduceMotion(ReduceMotion.System)}
        style={{ gap: 10 }}
      >
        <Eyebrow onDark={turned}>{(turned ? item.backLabel : item.frontLabel) ?? (turned ? "And" : "Tap to turn")}</Eyebrow>
        <Text style={[styles.flipText, turned && { color: colors.cream }]}>{withBold(turned ? item.back : item.front)}</Text>
      </Animated.View>
      <View style={styles.flipHint}>
        <RotateCw size={16} color={turned ? colors.sageLight : colors.sageDark} strokeWidth={2} />
        <Small style={{ color: turned ? colors.sageLight : colors.sageDark }}>
          {turned ? "Turn back" : "Turn over"}
        </Small>
      </View>
    </Pressable>
  );
}

function TapQuestion({
  question,
  saved,
  onChoose,
}: {
  question: { id: string; text: string; options: { value: string; label: string; response: string }[] };
  /** The choice made last time, so it is still there on return. */
  saved?: string;
  onChoose: (value: string) => void;
}) {
  const [chosen, setChosen] = useState<string | null>(saved ?? null);
  const answer = question.options.find((o) => o.value === chosen);
  return (
    <View style={{ gap: 12 }}>
      <Text style={styles.question}>{question.text}</Text>
      <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
        {question.options.map((option) => {
          const selected = option.value === chosen;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => {
                tap();
                setChosen(option.value);
                onChoose(option.value);
              }}
              style={[styles.choice, selected && styles.choiceOn]}
            >
              <View style={[styles.radio, selected && styles.radioOn]}>
                {selected && <Check size={14} color={colors.cream} strokeWidth={3} />}
              </View>
              <Text style={[styles.choiceText, selected && { color: colors.charcoal }]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {answer && (
        <Animated.View entering={FadeIn.duration(600).reduceMotion(ReduceMotion.System)} style={styles.response}>
          <RichText body={answer.response} style={{ color: colors.charcoal }} />
        </Animated.View>
      )}
    </View>
  );
}

export function Block({
  block,
  courseId,
  lessonId,
  startAt,
  exercises,
  partnerName,
  viewerName,
  onExerciseChange,
  onReflect,
  onPlay,
}: {
  block: AppBlock;
  courseId: string;
  lessonId: string;
  startAt?: number | null;
  /** What the member has saved in this lesson, by exercise id. */
  exercises: Record<string, AppExerciseState>;
  partnerName: string | null;
  viewerName: string;
  onExerciseChange: (exerciseId: string, state: AppExerciseState) => void;
  /** Opens Reflections about this lesson. */
  onReflect?: (prompt?: string) => void;
  /** A video started playing; its top edge from the top of the window. */
  onPlay?: (windowY: number) => void;
}): ReactNode {
  const ctxFor = (exerciseId: string): ExerciseContext => ({
    courseId,
    lessonId,
    exerciseId,
    state: exercises[exerciseId],
    partnerName,
    onChange: (state) => onExerciseChange(exerciseId, state),
  });

  switch (block.kind) {
    case "video":
    case "audio":
      return (
        <View style={{ gap: 16 }}>
          {block.title ? <Heading size={30}>{block.title}</Heading> : null}
          <VideoBlock
            streamUrl={block.streamUrl}
            posterUrl={block.posterUrl}
            title={block.title ?? ""}
            durationSeconds={block.durationSeconds}
            audioOnly={block.kind === "audio"}
            startAt={block.kind === "video" ? startAt : null}
            track={block.kind === "video" ? { courseId, lessonId } : undefined}
            visuals={block.kind === "video" ? block.visuals : null}
            onReflect={onReflect}
            onPlay={onPlay}
          />
        </View>
      );

    case "prose":
      return (
        <View style={{ gap: 16 }}>
          {block.heading && <Heading size={30}>{block.heading}</Heading>}
          <RichText body={block.body} long />
        </View>
      );

    case "quote":
      return (
        <View style={styles.quote}>
          <Text style={styles.quoteText}>{withBold(block.text)}</Text>
          {block.attribution && <Eyebrow onDark>{withBold(block.attribution)}</Eyebrow>}
        </View>
      );

    case "photo":
      return (
        <View style={{ gap: 12 }}>
          <Image
            source={block.src}
            accessibilityLabel={block.alt}
            contentFit="cover"
            contentPosition="top"
            transition={500}
            style={styles.photo}
          />
          {block.caption && <Small style={{ textAlign: "center" }}>{block.caption}</Small>}
        </View>
      );

    case "iconCards":
      return (
        <View>
          <Intro heading={block.heading} intro={block.intro} />
          <View style={{ gap: 12 }}>
            {block.items.map((item, i) => (
              <Card key={i} style={styles.iconCard}>
                <IconBadge name={item.icon} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  {item.body && <RichText body={item.body} />}
                </View>
              </Card>
            ))}
          </View>
          <Note>{block.note}</Note>
        </View>
      );

    case "accordion":
      return (
        <View>
          <Intro heading={block.heading} intro={block.intro} />
          <View style={{ gap: 10 }}>
            {block.items.map((item, i) => (
              <AccordionItem key={i} {...item} />
            ))}
          </View>
          <Note>{block.note}</Note>
        </View>
      );

    case "contrast":
      return (
        <View>
          <Intro heading={block.heading} intro={block.intro} />
          <View style={{ gap: 12 }}>
            {block.columns.map((column, i) => {
              const sage = (column.tone ?? (i === 1 ? "sage" : "muted")) === "sage";
              const Icon = column.icon ? courseIcon(column.icon) : null;
              return (
                <View key={i} style={[styles.column, sage && styles.columnSage]}>
                  <View style={styles.columnHead}>
                    {Icon && <Icon size={18} color={colors.sageDark} strokeWidth={2} />}
                    <Eyebrow>{column.label}</Eyebrow>
                  </View>
                  {column.description ? (
                    <View style={[styles.columnDescription, sage && { backgroundColor: "rgba(255,255,255,0.7)" }]}>
                      <Body>{withBold(column.description)}</Body>
                    </View>
                  ) : null}
                  {column.items.map((line, j) => (
                    <View key={j} style={styles.columnItem}>
                      <View style={[styles.dot, sage && { backgroundColor: colors.sageDark }]} />
                      <Text style={[styles.columnText, sage && { color: colors.charcoal }]}>{withBold(line)}</Text>
                    </View>
                  ))}
                </View>
              );
            })}
          </View>
          <Note>{block.note}</Note>
        </View>
      );

    case "flipCards":
      return (
        <View>
          <Intro heading={block.heading} intro={block.intro} />
          <View style={{ gap: 12 }}>
            {block.items.map((item, i) => (
              <FlipCard key={i} item={item} />
            ))}
          </View>
          <Note>{block.note}</Note>
        </View>
      );

    case "flow":
      return (
        <View>
          <Intro heading={block.heading} intro={block.intro} />
          <View>
            {block.steps.map((step, i) => {
              const Icon = courseIcon(step.icon);
              const last = i === block.steps.length - 1;
              return (
                <View key={i} style={styles.flowRow}>
                  <View style={{ alignItems: "center" }}>
                    <View style={styles.flowNode}>
                      <Icon size={20} color={colors.cream} strokeWidth={2} />
                    </View>
                    {!last && <View style={styles.flowLine} />}
                  </View>
                  <View style={{ flex: 1, paddingBottom: last ? 0 : 24, gap: 4 }}>
                    <Eyebrow>Step {i + 1}</Eyebrow>
                    <Text style={styles.cardTitle}>{step.title}</Text>
                    {step.body && <RichText body={step.body} />}
                  </View>
                </View>
              );
            })}
          </View>
          <Note>{block.note}</Note>
        </View>
      );

    case "callout": {
      const dark = block.tone === "dark";
      return (
        <View style={[styles.callout, dark && { backgroundColor: colors.sageDark, borderColor: colors.sageDark }]}>
          <IconBadge name={block.icon ?? "lightbulb"} onDark={dark} />
          {block.title.trim() ? (
            <Heading size={28} style={dark && { color: colors.cream }}>
              {block.title}
            </Heading>
          ) : null}
          <RichText body={block.body} style={dark ? { color: colors.sagePale } : undefined} />
        </View>
      );
    }

    case "tapChoice":
      return (
        <View>
          <Intro heading={block.title} intro={block.intro} />
          <View style={{ gap: 28 }}>
            {block.questions.map((q) => (
              <TapQuestion
                key={q.id}
                question={q}
                saved={exercises[block.exerciseId]?.own?.data.selections?.[q.id]}
                onChoose={(value) => {
                  // Saved quietly: a tap is the whole exercise.
                  sendExercise({
                    action: "save",
                    courseId,
                    lessonId,
                    exerciseId: block.exerciseId,
                    data: { selections: { [q.id]: value } },
                  })
                    .then((result) => onExerciseChange(block.exerciseId, result.state))
                    .catch(() => {});
                }}
              />
            ))}
          </View>
          {block.closing ? (
            <View style={styles.tapClosing}>
              <RichText body={block.closing} style={{ color: colors.charcoal }} />
            </View>
          ) : null}
        </View>
      );

    case "journal":
    case "sharedJournal":
      return <Journal block={block} ctx={ctxFor(block.exerciseId)} />;
    case "quiz":
      return <Quiz block={block} ctx={ctxFor(block.exerciseId)} />;
    case "checkin":
      return <Checkin block={block} ctx={ctxFor(block.exerciseId)} />;
    case "worksheet":
      return <Worksheet block={block} ctx={ctxFor(block.exerciseId)} />;
    case "pairedReflection":
      return <Paired block={block} ctx={ctxFor(block.exerciseId)} viewerName={viewerName} />;

    case "download":
      return <Download block={block} />;

    default:
      return null;
  }
}

export { Dash };

const styles = StyleSheet.create({
  note: {
    marginTop: 20,
    paddingLeft: space.lg,
    borderLeftWidth: 2,
    borderLeftColor: colors.sage,
  },
  badge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.sagePale,
    alignItems: "center",
    justifyContent: "center",
  },
  row: {
    backgroundColor: colors.white,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.greyLight,
    overflow: "hidden",
  },
  rowHead: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 18, paddingVertical: 12 },
  rowTitle: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 17, lineHeight: 24, color: colors.charcoal },
  rowBody: { paddingHorizontal: 18, paddingBottom: 18 },
  flip: {
    minHeight: 190,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.greyLight,
    backgroundColor: colors.white,
    padding: space.xxl,
    justifyContent: "space-between",
    gap: 18,
  },
  flipBack: { backgroundColor: colors.sageDark, borderColor: colors.sageDark },
  flipText: { fontFamily: fonts.heading, fontSize: 24, lineHeight: 31, color: colors.charcoal },
  flipHint: { flexDirection: "row", alignItems: "center", gap: 8 },
  question: { fontFamily: fonts.bodyMedium, fontSize: 18, lineHeight: 26, color: colors.charcoal },
  choice: {
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: radius.card,
    borderWidth: 1.5,
    borderColor: colors.greyLight,
    backgroundColor: colors.white,
  },
  choiceOn: { borderColor: colors.sageDark, backgroundColor: colors.sagePale },
  choiceText: { flex: 1, fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.muted },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.greyMid,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOn: { backgroundColor: colors.sageDark, borderColor: colors.sageDark },
  response: { backgroundColor: colors.sagePale, borderRadius: radius.panel, padding: space.lg },
  quote: { backgroundColor: colors.sageDark, borderRadius: radius.card, padding: 28, gap: 18 },
  quoteText: { fontFamily: fonts.headingItalic, fontSize: 28, lineHeight: 36, color: colors.cream },
  photo: { width: "100%", aspectRatio: 4 / 3, borderRadius: radius.card, backgroundColor: colors.sagePale },
  iconCard: { flexDirection: "row", gap: 16, padding: 18 },
  cardTitle: { fontFamily: fonts.bodyMedium, fontSize: 18, lineHeight: 25, color: colors.charcoal },
  column: {
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.greyLight,
    backgroundColor: colors.white,
    padding: space.xl,
    gap: 12,
  },
  columnDescription: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.greyLight,
    backgroundColor: colors.cream,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  tapClosing: { marginTop: 24, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.sageLight },
  columnSage: { backgroundColor: colors.sagePale, borderColor: "rgba(196,217,198,0.5)" },
  columnHead: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 2 },
  columnItem: { flexDirection: "row", gap: 12 },
  columnText: { flex: 1, fontFamily: fonts.body, fontSize: 16, lineHeight: 25, color: colors.muted },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.greyMid, marginTop: 10 },
  flowRow: { flexDirection: "row", gap: 16 },
  flowNode: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.sageDark,
    alignItems: "center",
    justifyContent: "center",
  },
  flowLine: { flex: 1, width: 2, backgroundColor: colors.sageLight, marginVertical: 4 },
  callout: {
    backgroundColor: colors.sagePale,
    borderWidth: 1,
    borderColor: "rgba(196,217,198,0.5)",
    borderRadius: radius.card,
    padding: space.xxl,
    gap: 12,
  },
});
