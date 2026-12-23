import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LockKeyhole, MessageCircleHeart, Pencil, Trash2, X } from "lucide-react-native";
import { Body, Button, Card, Eyebrow, Heading, Small } from "@/components/ui";
import {
  friendlyError,
  getJourney,
  sendJourney,
  type AppJourney,
  type AppJourneyEntry,
  type AppJourneyTopic,
  type AppLessonJournal,
} from "@/lib/api";
import { reflectOnEntry, takePendingPrompt } from "@/lib/reflections/handoff";
import { done, tap } from "@/lib/haptics";
import { useTourTarget } from "@/lib/tour";
import { colors, fonts, gutter, radius, touch } from "@/theme";

/* Our journey: the member's private journal. They write about each other,
   themselves and the course, with prompts to begin from. On any entry,
   Reflect opens NewFuture Reflections on Apple's on-device model, which
   asks questions to help them say more (src/app/reflect-entry.tsx).
   Entries are saved on the website, encrypted and private to the member;
   the Reflections conversation never leaves the iPhone. */

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export default function JourneyScreen() {
  const insets = useSafeAreaInsets();
  const headerRef = useTourTarget("journey.header");
  const [journey, setJourney] = useState<AppJourney | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [refreshing, setRefreshing] = useState(false);

  // The composer
  const [topicIndex, setTopicIndex] = useState(0);
  const [prompt, setPrompt] = useState<{ topic: AppJourneyTopic; text: string } | null>(null);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setJourney(await getJourney());
      setLoadError(null);
    } catch (e) {
      setLoadError(e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      // A lesson can suggest what to write about.
      const pending = takePendingPrompt();
      if (pending) {
        setPrompt({ topic: "the_course", text: pending });
        setNotice(null);
      }
      void load();
    }, [load])
  );

  async function save() {
    const text = draft.trim();
    if (!text || saving) return;
    tap();
    setSaving(true);
    setNotice(null);
    try {
      const result = await sendJourney({ action: "create", topic: prompt?.topic ?? "free", prompt: prompt?.text ?? null, text });
      done();
      setDraft("");
      setPrompt(null);
      setNotice(result.message);
      if (result.entry) setJourney((j) => (j ? { ...j, entries: [result.entry!, ...j.entries] } : j));
    } catch (e) {
      setNotice(friendlyError(e));
    } finally {
      setSaving(false);
    }
  }

  function reflect(entry: AppJourneyEntry) {
    tap();
    reflectOnEntry({ entryId: entry.id, prompt: entry.prompt, text: entry.text, about: entry.topicLabel.toLowerCase() });
    router.push("/reflect-entry");
  }

  function reflectLesson(journal: AppLessonJournal) {
    tap();
    reflectOnEntry({
      entryId: null,
      lessonId: journal.lessonId,
      prompt: journal.answers.length === 1 ? journal.answers[0].prompt : journal.title,
      text: journal.answers.map((a) => (journal.answers.length > 1 && a.prompt ? `${a.prompt} ${a.text}` : a.text)).join("\n\n"),
      about: `the lesson "${journal.lessonTitle}"`,
    });
    router.push("/reflect-entry");
  }

  // The team edits this wording on the website (Admin, Journal).
  const copy = journey?.copy;
  const topics = journey?.topics ?? [];
  const topic = topics[topicIndex];

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        style={styles.fill}
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: 32, paddingHorizontal: gutter, gap: 16 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.sageDark}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
      >
        <View ref={headerRef} collapsable={false} style={styles.header}>
          <Eyebrow>{copy?.eyebrow ?? "Your private journal"}</Eyebrow>
          <Heading size={40}>{copy?.pageTitle ?? "Our journey"}</Heading>
          <Body>
            {copy?.lede ??
              "A place to write about how you are feeling about each other, yourself and the course. Your entries are private to you only. Your partner and the NewFuture Therapy team cannot read them."}
          </Body>
          <View style={styles.privacy}>
            <LockKeyhole size={16} color={colors.sageDark} strokeWidth={2} />
            <Small style={{ flex: 1, color: colors.sageDark }}>
              Tap Reflect on any entry for gentle questions from NewFuture Reflections, which runs on your iPhone: that
              conversation is not sent to us or anyone else.
            </Small>
          </View>
        </View>

        {!journey && !loadError && (
          <View style={styles.centre}>
            <ActivityIndicator color={colors.sageDark} />
          </View>
        )}

        {loadError && !journey ? (
          <Card style={{ gap: 12 }}>
            <Heading size={26}>We could not open your journal</Heading>
            <Body>{friendlyError(loadError)}</Body>
            <Button label="Try again" arrow={false} onPress={() => void load()} />
          </Card>
        ) : null}

        {journey && !journey.ready && (
          <Card style={{ gap: 8 }}>
            <Heading size={26}>Almost ready</Heading>
            <Body>Our journey is being set up. Please come back a little later to write your first entry.</Body>
          </Card>
        )}

        {journey?.ready && topic && (
          <Card style={{ gap: 14 }}>
            <Eyebrow>{copy?.newEyebrow ?? "New entry"}</Eyebrow>
            <View style={styles.chips} accessibilityRole="tablist">
              {topics.map((t, i) => {
                const on = i === topicIndex;
                return (
                  <Pressable
                    key={t.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: on }}
                    onPress={() => {
                      tap();
                      setTopicIndex(i);
                    }}
                    style={[styles.chip, on && styles.chipOn]}
                  >
                    <Text style={[styles.chipText, on && { color: colors.cream }]}>{t.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Small>{topic.detail}</Small>
            <View style={{ gap: 8 }}>
              {topic.prompts.map((p) => {
                const chosen = prompt?.text === p;
                return (
                  <Pressable
                    key={p}
                    accessibilityRole="button"
                    accessibilityState={{ selected: chosen }}
                    onPress={() => {
                      tap();
                      setPrompt(chosen ? null : { topic: topic.id, text: p });
                    }}
                    style={({ pressed }) => [styles.prompt, (chosen || pressed) && styles.promptOn]}
                  >
                    <Text style={[styles.promptText, chosen && { color: colors.sageDark }]}>{p}</Text>
                  </Pressable>
                );
              })}
            </View>

            {prompt && (
              <View style={styles.chosen}>
                <Text style={styles.chosenText}>{prompt.text}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Write without this prompt"
                  onPress={() => setPrompt(null)}
                  style={styles.round}
                >
                  <X size={20} color={colors.sageDark} strokeWidth={2} />
                </Pressable>
              </View>
            )}

            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={prompt ? "Write your answer" : "Or simply write in your own words"}
              placeholderTextColor={colors.greyMid}
              multiline
              maxLength={journey.maxChars}
              style={styles.input}
              accessibilityLabel="Your entry"
            />
            {notice && <Small style={{ color: colors.sageDark }}>{notice}</Small>}
            <Button label={copy?.saveButton ?? "Save to Our journey"} arrow={false} loading={saving} disabled={!draft.trim()} onPress={() => void save()} />
          </Card>
        )}

        {journey && journey.entries.length > 0 && (
          <View style={{ gap: 12, marginTop: 8 }}>
            <Heading size={30}>{copy?.entriesHeading ?? "Your entries"}</Heading>
            {journey.entries.map((entry) => (
              <EntryCard
                key={entry.id}
                entry={entry}
                maxChars={journey.maxChars}
                onReflect={() => reflect(entry)}
                onChanged={(next) =>
                  setJourney((j) =>
                    j
                      ? {
                          ...j,
                          entries: next
                            ? j.entries.map((e) => (e.id === next.id ? next : e))
                            : j.entries.filter((e) => e.id !== entry.id),
                        }
                      : j
                  )
                }
              />
            ))}
          </View>
        )}

        {journey && journey.lessonJournals.length > 0 && (
          <View style={{ gap: 12, marginTop: 8 }}>
            <Heading size={30}>{copy?.lessonsHeading ?? "From your lessons"}</Heading>
            <Small>The journal questions you have answered inside the course.</Small>
            {journey.lessonJournals.map((j) => (
              <Card key={j.id} style={{ gap: 10 }}>
                <Small>
                  {j.moduleLabel} · {j.lessonTitle}
                </Small>
                <Text style={styles.cardTitle}>{j.title}</Text>
                {j.answers.map((a, i) => (
                  <View key={i} style={{ gap: 4 }}>
                    {a.prompt ? <Text style={styles.entryPrompt}>{a.prompt}</Text> : null}
                    <Body numberOfLines={6}>{a.text}</Body>
                  </View>
                ))}
                <Button label="Reflect" variant="secondary" icon={MessageCircleHeart} arrow={false} onPress={() => reflectLesson(j)} />
              </Card>
            ))}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function EntryCard({
  entry,
  maxChars,
  onReflect,
  onChanged,
}: {
  entry: AppJourneyEntry;
  maxChars: number;
  onReflect: () => void;
  /** The saved entry, or null once deleted. */
  onChanged: (entry: AppJourneyEntry | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(entry.text);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function saveEdit() {
    if (!text.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const result = await sendJourney({ action: "update", id: entry.id, text });
      if (result.entry) onChanged(result.entry);
      setEditing(false);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete() {
    Alert.alert("Delete this entry?", "It will be deleted for good.", [
      { text: "Keep it", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await sendJourney({ action: "delete", id: entry.id });
            onChanged(null);
          } catch (e) {
            setError(friendlyError(e));
          }
        },
      },
    ]);
  }

  return (
    <Card style={{ gap: 10 }}>
      <View style={styles.meta}>
        <Text style={styles.metaTopic}>{entry.topicLabel}</Text>
        <Small>{formatDate(entry.createdAt)}</Small>
      </View>
      {entry.prompt ? <Text style={styles.entryPrompt}>{entry.prompt}</Text> : null}
      {editing ? (
        <>
          <TextInput
            value={text}
            onChangeText={setText}
            multiline
            maxLength={maxChars}
            style={styles.input}
            accessibilityLabel="Edit your entry"
            autoFocus
          />
          <View style={styles.row}>
            <Button label="Save" arrow={false} loading={busy} onPress={() => void saveEdit()} style={{ flex: 1 }} />
            <Button
              label="Cancel"
              variant="quiet"
              arrow={false}
              onPress={() => {
                setText(entry.text);
                setEditing(false);
              }}
            />
          </View>
        </>
      ) : (
        <Pressable accessibilityRole="button" accessibilityHint={open ? "Shows less" : "Shows the whole entry"} onPress={() => setOpen((o) => !o)}>
          <Body numberOfLines={open ? undefined : 6}>{entry.text}</Body>
        </Pressable>
      )}
      {error && <Small style={{ color: colors.error }}>{error}</Small>}
      {!editing && (
        <View style={styles.row}>
          <Button label="Reflect" icon={MessageCircleHeart} arrow={false} onPress={onReflect} style={{ flex: 1 }} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Edit this entry"
            onPress={() => setEditing(true)}
            style={[styles.round, styles.roundBordered]}
          >
            <Pencil size={18} color={colors.sageDark} strokeWidth={2} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete this entry"
            onPress={confirmDelete}
            style={[styles.round, styles.roundBordered]}
          >
            <Trash2 size={18} color={colors.muted} strokeWidth={2} />
          </Pressable>
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  header: { gap: 10, paddingBottom: 4 },
  privacy: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  centre: { paddingVertical: 40, alignItems: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.greyLight,
    backgroundColor: colors.white,
    justifyContent: "center",
  },
  chipOn: { backgroundColor: colors.sageDark, borderColor: colors.sageDark },
  chipText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.charcoal },
  prompt: {
    minHeight: touch,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: radius.panel,
    borderWidth: 1,
    borderColor: colors.greyLight,
    backgroundColor: colors.cream,
    justifyContent: "center",
  },
  promptOn: { backgroundColor: colors.sagePale, borderColor: colors.sageLight },
  promptText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: colors.charcoal },
  chosen: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.sagePale,
    borderRadius: radius.panel,
    paddingLeft: 16,
    paddingVertical: 4,
  },
  chosenText: { flex: 1, fontFamily: fonts.headingItalic, fontSize: 22, lineHeight: 28, color: colors.charcoal },
  input: {
    minHeight: 140,
    maxHeight: 320,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.greyLight,
    borderRadius: radius.input,
    paddingHorizontal: 14,
    paddingTop: 13,
    paddingBottom: 13,
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 23,
    color: colors.charcoal,
    textAlignVertical: "top",
  },
  meta: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  metaTopic: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.sageDark },
  entryPrompt: { fontFamily: fonts.headingItalic, fontSize: 21, lineHeight: 27, color: colors.charcoal },
  cardTitle: { fontFamily: fonts.bodyMedium, fontSize: 17, lineHeight: 23, color: colors.charcoal },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  round: { width: touch, height: touch, borderRadius: touch / 2, alignItems: "center", justifyContent: "center" },
  roundBordered: { borderWidth: 1, borderColor: colors.greyLight, backgroundColor: colors.white },
});
