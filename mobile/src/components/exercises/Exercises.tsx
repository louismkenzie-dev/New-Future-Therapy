import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { CheckCircle2, Circle, HeartHandshake, Users } from "lucide-react-native";
import type { AppBlock, AppResponseData } from "@/lib/api";
import RichText from "@/components/blocks/RichText";
import { Body, Button, Card, Dash, Eyebrow, Heading, Small } from "@/components/ui";
import { colors, fonts, radius, space } from "@/theme";
import {
  HintBox,
  Notice,
  Options,
  PrivateLine,
  Question,
  Scale,
  SharePanel,
  useDraft,
  useExercise,
  WriteBox,
  type ExerciseContext,
} from "./parts";

/* The programme's exercises, written and saved in the app. Each one matches
   an exercise on the website and saves to the same place, so answers move
   freely between the two. */

type Of<K extends AppBlock["kind"]> = Extract<AppBlock, { kind: K }>;

const firstName = (name: string | null) => name?.trim().split(/\s+/)[0] ?? null;

function Head({ title, intro }: { title: string; intro?: string }) {
  return (
    <View style={{ gap: 10 }}>
      <Heading size={30}>{title}</Heading>
      {intro && <RichText body={intro} />}
    </View>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

/* ------------------------------ Journals ------------------------------- */

export function Journal({ block, ctx }: { block: Of<"journal"> | Of<"sharedJournal">; ctx: ExerciseContext }) {
  const own = ctx.state?.own ?? null;
  const { draft, setDraft, clear } = useDraft(ctx.exerciseId, own?.data);
  const { busy, notice, save, share } = useExercise(ctx);
  const answers = block.prompts.map((_p, i) => draft.answers?.[i] ?? "");

  return (
    <View style={styles.stack}>
      <Head title={block.title} intro={block.intro} />
      {block.questionsTitle?.trim() ? <Eyebrow>{block.questionsTitle.trim()}</Eyebrow> : null}
      {block.prompts.map((prompt, i) => (
        <Question key={i} label={prompt}>
          {block.hints?.[i]?.trim() ? <HintBox hint={block.hints[i].trim()} /> : null}
          <WriteBox
            label={prompt}
            value={answers[i]}
            onChangeText={(text) =>
              setDraft((d) => ({ ...d, answers: answers.map((a, j) => (j === i ? text : a)) }))
            }
          />
        </Question>
      ))}
      <StatementBox text={block.statement} />
      <Notice notice={notice} />
      <Button
        label={own ? "Update my reflection" : "Save my reflection"}
        arrow={false}
        loading={busy === "save"}
        onPress={() => void save({ answers }, undefined, clear)}
      />
      {block.kind === "sharedJournal" ? (
        <SharePanel
          saved={Boolean(own)}
          shared={Boolean(own?.isShared)}
          partnerName={ctx.partnerName}
          busy={busy === "share"}
          onShare={(on) => void share(on)}
        />
      ) : (
        <PrivateLine>Private to you. Nobody else can read this.</PrivateLine>
      )}
    </View>
  );
}

/* -------------------------------- Quiz --------------------------------- */

export function Quiz({ block, ctx }: { block: Of<"quiz">; ctx: ExerciseContext }) {
  const own = ctx.state?.own ?? null;
  const { draft, setDraft, clear } = useDraft(ctx.exerciseId, own?.data);
  const { busy, notice, save } = useExercise(ctx);
  const selections = draft.selections ?? {};

  // The profiles the saved answers lean towards. Never a score.
  const saved = own?.data.selections ?? {};
  const counts = new Map<string, number>();
  for (const value of Object.values(saved)) counts.set(value, (counts.get(value) ?? 0) + 1);
  const max = Math.max(0, ...counts.values());
  const results = max === 0 ? [] : block.profiles.filter((p) => counts.get(p.id) === max);

  return (
    <View style={styles.stack}>
      <Head title={block.title} intro={block.intro} />
      {block.questions.map((q) => (
        <Question key={q.id} label={q.text}>
          <Options
            label={q.text}
            options={q.options}
            chosen={selections[q.id] ? [selections[q.id]] : []}
            onChange={([value]) => setDraft((d) => ({ ...d, selections: { ...selections, [q.id]: value } }))}
          />
        </Question>
      ))}
      <Notice notice={notice} />
      <Button
        label={own ? "Update my answers" : "See my reflection"}
        arrow={false}
        loading={busy === "save"}
        onPress={() => void save({ selections }, undefined, clear)}
      />
      {results.map((profile) => (
        <Card key={profile.id} tinted style={{ gap: 10 }}>
          <Eyebrow>Your reflection</Eyebrow>
          <Heading size={26}>{profile.title}</Heading>
          <Body style={{ color: colors.charcoal }}>{profile.description}</Body>
        </Card>
      ))}
      <PrivateLine>There are no right answers, and this is private to you.</PrivateLine>
    </View>
  );
}

/* ------------------------------ Check-in ------------------------------- */

export function Checkin({ block, ctx }: { block: Of<"checkin">; ctx: ExerciseContext }) {
  const own = ctx.state?.own ?? null;
  const { draft, setDraft, clear } = useDraft(ctx.exerciseId, own?.data);
  const { busy, notice, save } = useExercise(ctx);

  return (
    <View style={styles.stack}>
      <Head title={block.title} intro={block.intro} />
      {block.fields.map((field) => (
        <Question key={field.id} label={field.label}>
          {field.type === "scale" ? (
            <Scale
              label={field.label}
              value={draft.scales?.[field.id]}
              onChange={(value) => setDraft((d) => ({ ...d, scales: { ...d.scales, [field.id]: value } }))}
            />
          ) : field.type === "text" ? (
            <WriteBox
              label={field.label}
              value={draft.texts?.[field.id] ?? ""}
              onChangeText={(text) => setDraft((d) => ({ ...d, texts: { ...d.texts, [field.id]: text } }))}
            />
          ) : (
            <Options
              multiple
              label={field.label}
              options={(field.options ?? []).map((o) => ({ value: o, label: o }))}
              chosen={draft.choices?.[field.id] ?? []}
              onChange={(chosen) => setDraft((d) => ({ ...d, choices: { ...d.choices, [field.id]: chosen } }))}
            />
          )}
        </Question>
      ))}
      <StatementBox text={block.statement} />
      <Notice notice={notice} />
      <Button
        label={own ? "Update my check-in" : "Save my check-in"}
        arrow={false}
        loading={busy === "save"}
        onPress={() => void save(draft, undefined, clear)}
      />
      <PrivateLine>
        {own ? `Last saved on ${formatDate(own.updatedAt)}. Private to you.` : "Private to you."}
      </PrivateLine>
    </View>
  );
}

/* ------------------------------ Worksheet ------------------------------ */

export function Worksheet({ block, ctx }: { block: Of<"worksheet">; ctx: ExerciseContext }) {
  const own = ctx.state?.own ?? null;
  const { draft, setDraft, clear } = useDraft(ctx.exerciseId, own?.data);
  const { busy, notice, save, share } = useExercise(ctx);
  const setText = (id: string, text: string) => setDraft((d) => ({ ...d, texts: { ...d.texts, [id]: text } }));
  const setChoices = (id: string, chosen: string[]) =>
    setDraft((d) => ({ ...d, choices: { ...d.choices, [id]: chosen } }));

  return (
    <View style={styles.stack}>
      <Head title={block.title} intro={block.intro} />
      {block.fields.map((field) => (
        <View key={field.id} style={{ gap: 16 }}>
          {field.section && (
            <View style={{ gap: 10, marginTop: 8 }}>
              <Dash />
              <Heading size={24}>{field.section}</Heading>
            </View>
          )}
          <Question label={field.label} hint={field.hint} hintBox={field.hintBox}>
            {field.type === "text" ? (
              <WriteBox label={field.label} value={draft.texts?.[field.id] ?? ""} onChangeText={(t) => setText(field.id, t)} />
            ) : (
              <Options
                multiple={field.type === "choices"}
                label={field.label}
                options={(field.options ?? []).map((o) => ({ value: o, label: o }))}
                chosen={draft.choices?.[field.id] ?? []}
                onChange={(chosen) => setChoices(field.id, chosen)}
              />
            )}
          </Question>
        </View>
      ))}

      {block.coupleSection && (
        <Card tinted style={{ gap: 16 }}>
          <View style={styles.inline}>
            <Users size={18} color={colors.sageDark} strokeWidth={2} />
            <Eyebrow>Together</Eyebrow>
          </View>
          <Heading size={26}>{block.coupleSection.title}</Heading>
          <RichText body={block.coupleSection.intro} />
          {block.coupleSection.groundRules.length > 0 && (
            <View style={{ gap: 8 }}>
              {block.coupleSection.groundRules.map((rule) => (
                <View key={rule} style={styles.rule}>
                  <View style={styles.ruleDash} />
                  <Body style={{ flex: 1, color: colors.charcoal }}>{rule}</Body>
                </View>
              ))}
            </View>
          )}
          {block.coupleSection.fields.map((field) => (
            <Question key={field.id} label={field.label}>
              {field.hint ? <HintBox hint={field.hint} /> : null}
              <WriteBox label={field.label} value={draft.texts?.[field.id] ?? ""} onChangeText={(t) => setText(field.id, t)} />
            </Question>
          ))}
        </Card>
      )}

      <Notice notice={notice} />
      <Button
        label={own ? "Update my worksheet" : "Save my worksheet"}
        arrow={false}
        loading={busy === "save"}
        onPress={() => void save(draft, undefined, clear)}
      />
      <SharePanel
        saved={Boolean(own)}
        shared={Boolean(own?.isShared)}
        partnerName={ctx.partnerName}
        note={block.partnerNote}
        busy={busy === "share"}
        onShare={(on) => void share(on)}
      />
      {block.closing && (
        <View style={styles.closing}>
          <Heading size={26} style={{ color: colors.cream }}>
            {block.closing.heading}
          </Heading>
          <RichText body={block.closing.body} style={{ color: colors.sagePale }} />
          {block.closing.question?.trim() ? (
            <Text style={styles.closingQuestion}>{block.closing.question.trim()}</Text>
          ) : null}
          {block.closing.pull?.trim() ? (
            <RichText body={block.closing.pull.trim()} style={styles.closingPull} />
          ) : null}
        </View>
      )}
      <StatementBox text={block.statement} />
    </View>
  );
}

/* -------------------------- Paired reflection -------------------------- */

function StatusPill({ who, saved, shared }: { who: string; saved: boolean; shared: boolean }) {
  const Icon = saved ? CheckCircle2 : Circle;
  return (
    <View style={styles.pill}>
      <Icon size={16} color={saved ? colors.sageDark : colors.greyMid} strokeWidth={2} />
      <Text style={styles.pillText}>
        {who}: {shared ? "shared" : saved ? "saved" : "not yet"}
      </Text>
    </View>
  );
}

function Answer({ who, label, scale, text }: { who: string; label: string; scale?: number; text?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Eyebrow>{who}</Eyebrow>
      <Text style={styles.answerLabel}>{label}</Text>
      {scale !== undefined && <Text style={styles.answerScale}>{scale} out of 10</Text>}
      {text ? (
        <Body style={{ color: colors.charcoal }}>{text}</Body>
      ) : (
        <Body style={{ fontStyle: "italic", color: colors.greyMid }}>No written answer</Body>
      )}
    </View>
  );
}

/* Partner answers arrive when the app loads the lesson again. Laura asked
   for people to be told (7 Dec 2026). */
function RefreshLine({ them }: { them: string }) {
  return (
    <Small>
      {them}'s answers appear here once you have both shared. If they do not, close this lesson
      and open it again to refresh it.
    </Small>
  );
}

export function Paired({
  block,
  ctx,
  viewerName,
}: {
  block: Of<"pairedReflection">;
  ctx: ExerciseContext;
  viewerName: string;
}) {
  const own = ctx.state?.own ?? null;
  const paired = ctx.state?.paired;
  const partner = paired?.partner ?? null;
  const together = paired?.together ?? null;
  const me = firstName(viewerName) ?? "You";
  const them = firstName(ctx.partnerName);

  const mine = useDraft(ctx.exerciseId, own?.data);
  const ours = useDraft(`${ctx.exerciseId}::together`, together ? { texts: together.texts } : undefined);
  const { busy, notice, save, share } = useExercise(ctx);
  const [savedPart, setSavedPart] = useState<"individual" | "together" | null>(null);
  const [sharedPart, setSharedPart] = useState<"individual" | "together">("individual");
  const togetherSharing = paired?.togetherSharing;
  const togetherOwn = togetherSharing?.own ?? null;
  const togetherPartner = togetherSharing?.partner ?? null;
  const togetherBothShared = Boolean(togetherOwn?.isShared && togetherPartner?.shared && togetherPartner.texts);

  const bothShared = Boolean(own?.isShared && partner?.shared && partner.answers);

  const individual = (
    <Card key="individual" style={{ gap: 20 }}>
      <View style={{ gap: 8 }}>
        <Eyebrow>On your own</Eyebrow>
        <Heading size={26}>{block.individual.title}</Heading>
        {block.individual.intro && <RichText body={block.individual.intro} />}
      </View>
      {block.individual.questions.map((q) => (
        <Question key={q.id} label={q.label} hint={q.hint} hintBox={q.hintBox}>
          {q.scale && (
            <Scale
              label={q.label}
              low={q.scale.low}
              high={q.scale.high}
              value={mine.draft.scales?.[q.id]}
              onChange={(value) => mine.setDraft((d) => ({ ...d, scales: { ...d.scales, [q.id]: value } }))}
            />
          )}
          <WriteBox
            label={q.label}
            value={mine.draft.texts?.[q.id] ?? ""}
            onChangeText={(text) => mine.setDraft((d) => ({ ...d, texts: { ...d.texts, [q.id]: text } }))}
          />
        </Question>
      ))}
      {savedPart === "individual" && <Notice notice={notice} />}
      <Button
        label={own ? "Update my answers" : "Save my answers"}
        arrow={false}
        loading={busy === "save" && savedPart === "individual"}
        onPress={() => {
          setSavedPart("individual");
          void save(mine.draft, "individual", mine.clear);
        }}
      />
      <PrivateLine>Private to you unless you choose to share</PrivateLine>
    </Card>
  );

  const sharing = (
    <Card key="sharing" tinted style={{ gap: 14 }}>
      <View style={styles.inline}>
        <Users size={18} color={colors.sageDark} strokeWidth={2} />
        <Eyebrow>Sharing your answers</Eyebrow>
      </View>
      {!partner || !them ? (
        <Body>
          This activity is designed for two. When you link accounts with a partner, you will each be
          able to share your answers and see them side by side here. Until then, everything you
          write stays private to you.
        </Body>
      ) : (
        <>
          <View style={styles.pills}>
            <StatusPill who={me} saved={Boolean(own)} shared={Boolean(own?.isShared)} />
            <StatusPill who={them} saved={partner.saved} shared={partner.shared} />
          </View>
          {!own ? (
            <Body>
              Save your own answers first. Sharing is always your choice. You do not have to share
              an individual reflection with {them}.
            </Body>
          ) : own.isShared ? (
            <>
              <View style={styles.inline}>
                <HeartHandshake size={18} color={colors.sageDark} strokeWidth={2} />
                <Text style={styles.sharedText}>You have shared your answers with {them}</Text>
              </View>
              <Button
                label="Stop sharing"
                variant="quiet"
                arrow={false}
                loading={busy === "share" && sharedPart === "individual"}
                onPress={() => {
                  setSharedPart("individual");
                  void share(false);
                }}
              />
            </>
          ) : (
            <>
              <Body>
                When you are ready, share your answers with {them}. You will see each other's
                answers side by side only once you have both chosen to share, so neither of you
                reads the other first. You can stop sharing at any time.
              </Body>
              <Button
                label={`Share my answers with ${them}`}
                icon={HeartHandshake}
                arrow={false}
                loading={busy === "share" && sharedPart === "individual"}
                onPress={() => {
                  setSharedPart("individual");
                  void share(true);
                }}
              />
            </>
          )}
          {savedPart === null && sharedPart === "individual" && <Notice notice={notice} />}
          {!bothShared && <RefreshLine them={them} />}
          {own?.isShared && !partner.shared && (
            <Body>
              {partner.saved
                ? `${them} has saved their answers but has not shared them yet. Their answers will appear here, beside yours, when they choose to.`
                : `${them} has not saved their answers yet. When they have saved and shared, both sets will appear here side by side.`}
            </Body>
          )}
          {bothShared && (
            <View style={{ gap: 14, marginTop: 6 }}>
              <Heading size={26}>Side by side</Heading>
              {block.individual.questions.map((q) => {
                const theirId = block.compare?.[q.id] ?? q.id;
                const theirQuestion = block.individual.questions.find((x) => x.id === theirId) ?? q;
                return (
                  <View key={q.id} style={styles.pair}>
                    <Answer who={me} label={q.label} scale={own?.data.scales?.[q.id]} text={own?.data.texts?.[q.id]} />
                    <View style={styles.pairLine} />
                    <Answer
                      who={them}
                      label={theirQuestion.label}
                      scale={partner.answers?.scales?.[theirId]}
                      text={partner.answers?.texts?.[theirId]}
                    />
                  </View>
                );
              })}
              {block.revealNote && <Text style={styles.reveal}>{block.revealNote}</Text>}
            </View>
          )}
        </>
      )}
    </Card>
  );

  /* A reflection can be "Questions For You" alone: no together card then. */
  const hasTogether =
    block.together.questions.length > 0 || Boolean(block.together.intro?.trim()) || Boolean(block.together.steps?.length);
  const togetherCard = !hasTogether ? null : (
    <Card key="together" style={{ gap: 20 }}>
      <View style={{ gap: 8 }}>
        <View style={styles.inline}>
          <HeartHandshake size={18} color={colors.sageDark} strokeWidth={2} />
          <Eyebrow>Together</Eyebrow>
        </View>
        <Heading size={26}>{block.together.title}</Heading>
        {block.together.intro && <RichText body={block.together.intro} />}
      </View>
      {block.together.steps && block.together.steps.length > 0 && (
        <View style={{ gap: 10 }}>
          {block.together.steps.map((step, i) => (
            <View key={step} style={styles.rule}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>{i + 1}</Text>
              </View>
              <Body style={{ flex: 1, color: colors.charcoal }}>{step}</Body>
            </View>
          ))}
        </View>
      )}
      {block.together.questions.map((q) => (
        <Question key={q.id} label={q.label} hint={q.hint} hintBox={q.hintBox}>
          <WriteBox
            label={q.label}
            value={ours.draft.texts?.[q.id] ?? ""}
            onChangeText={(text) => ours.setDraft((d) => ({ ...d, texts: { ...d.texts, [q.id]: text } }))}
          />
        </Question>
      ))}
      {savedPart === "together" && <Notice notice={notice} />}
      {together?.joint && (
        <Small>
          You and {them ?? "your partner"} saved answers here together before. They are filled in
          above so nothing is lost. Save them to keep them as your own.
        </Small>
      )}
      <Button
        label={together && !together.joint ? "Update my answers" : "Save my answers"}
        arrow={false}
        loading={busy === "save" && savedPart === "together"}
        onPress={() => {
          setSavedPart("together");
          void save({ texts: ours.draft.texts ?? {} }, "together", ours.clear);
        }}
      />
      <PrivateLine>
        {together && !together.joint
          ? `Saved on ${formatDate(together.updatedAt)}. Private to you${partner ? " unless you choose to share" : ""}.`
          : partner
            ? "Private to you unless you choose to share"
            : "Saved privately to your account."}
      </PrivateLine>
    </Card>
  );

  const togetherShareCard =
    partner && them && togetherSharing && block.together.questions.length > 0 ? (
      <Card key="together-sharing" tinted style={{ gap: 14 }}>
        <View style={styles.inline}>
          <Users size={18} color={colors.sageDark} strokeWidth={2} />
          <Eyebrow>Sharing your {block.together.title}</Eyebrow>
        </View>
        <View style={styles.pills}>
          <StatusPill who={me} saved={Boolean(togetherOwn)} shared={Boolean(togetherOwn?.isShared)} />
          <StatusPill
            who={them}
            saved={Boolean(togetherPartner?.saved)}
            shared={Boolean(togetherPartner?.shared)}
          />
        </View>
        {!togetherOwn ? (
          <Body>
            Save your own answers first. When you have both shared, your answers will appear here side
            by side.
          </Body>
        ) : togetherOwn.isShared ? (
          <>
            <View style={styles.inline}>
              <HeartHandshake size={18} color={colors.sageDark} strokeWidth={2} />
              <Text style={styles.sharedText}>You have shared your answers with {them}</Text>
            </View>
            <Button
              label="Stop sharing"
              variant="quiet"
              arrow={false}
              loading={busy === "share" && sharedPart === "together"}
              onPress={() => {
                setSharedPart("together");
                void share(false, togetherSharing.exerciseId);
              }}
            />
          </>
        ) : (
          <Button
            label={`Share my answers with ${them}`}
            icon={HeartHandshake}
            arrow={false}
            loading={busy === "share" && sharedPart === "together"}
            onPress={() => {
              setSharedPart("together");
              void share(true, togetherSharing.exerciseId);
            }}
          />
        )}
        {savedPart === null && sharedPart === "together" && <Notice notice={notice} />}
        {togetherOwn?.isShared && !togetherPartner?.shared && (
          <Body>
            {togetherPartner?.saved
              ? `${them} has saved their answers but has not shared them yet. Their answers will appear here, beside yours, when they choose to.`
              : `${them} has not saved their answers yet. When they have saved and shared, both sets will appear here side by side.`}
          </Body>
        )}
        {!togetherBothShared && <RefreshLine them={them} />}
        {togetherBothShared && (
          <View style={{ gap: 14, marginTop: 6 }}>
            <Heading size={26}>Side by side</Heading>
            {block.together.questions.map((q) => (
              <View key={q.id} style={styles.pair}>
                <Answer who={me} label={q.label} text={ours.draft.texts?.[q.id] ?? together?.texts[q.id]} />
                <View style={styles.pairLine} />
                <Answer who={them} label={q.label} text={togetherPartner?.texts?.[q.id]} />
              </View>
            ))}
          </View>
        )}
      </Card>
    ) : null;

  const order =
    block.order === "togetherFirst"
      ? [togetherCard, togetherShareCard, individual, sharing]
      : [individual, sharing, togetherCard, togetherShareCard];

  return (
    <View style={styles.stack}>
      <View style={{ gap: 10 }}>
        {block.eyebrow && <Eyebrow>{block.eyebrow}</Eyebrow>}
        <Head title={block.title} intro={block.intro} />
      </View>
      {order}
      {block.closing && <ClosingQuote text={block.closing.text} />}
      <StatementBox text={block.statement} />
    </View>
  );
}

/* The closing quote: the words in speech marks, the credit beneath. Speech
   marks typed by hand are tidied so they never show doubled. */
function ClosingQuote({ text }: { text: string }) {
  const lines = text.trim().split("\n");
  let credit: string | undefined;
  const last = lines[lines.length - 1]?.trim() ?? "";
  if (lines.length > 1 && /^[—–-]\s*\S/.test(last)) {
    credit = last.replace(/^[—–-]\s*/, "").replace(/["“”]+$/, "").trim();
    lines.pop();
  }
  const words = lines.join("\n").trim().replace(/^["“”]+/, "").replace(/["“”]+$/, "").trim();
  if (!words) return null;
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.reveal}>{`“${words}”`}</Text>
      {credit ? <Small style={{ textAlign: "center" }}>{`— ${credit}`}</Small> : null}
    </View>
  );
}

/* A final statement in its own box at the end of a reflection. */
function StatementBox({ text }: { text?: string }) {
  if (!text?.trim()) return null;
  return (
    <View style={styles.statement}>
      <RichText body={text.trim()} style={{ color: colors.charcoal }} />
    </View>
  );
}

const styles = StyleSheet.create({
  statement: {
    backgroundColor: colors.sagePale,
    borderRadius: radius.panel,
    borderWidth: 1,
    borderColor: "rgba(196,217,198,0.5)",
    padding: space.xl,
  },
  stack: { gap: 24 },
  inline: { flexDirection: "row", alignItems: "center", gap: 8 },
  rule: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  ruleDash: { width: 20, height: 2, borderRadius: 1, backgroundColor: colors.sage, marginTop: 12 },
  closing: { backgroundColor: colors.sageDark, borderRadius: radius.card, padding: space.xxl, gap: 14 },
  closingQuestion: { fontFamily: fonts.bodyMedium, fontSize: 17, lineHeight: 25, color: colors.cream },
  closingPull: { fontFamily: fonts.headingItalic, fontSize: 24, lineHeight: 31, color: colors.sageLight },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.white,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: "rgba(196,217,198,0.7)",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  pillText: { fontFamily: fonts.body, fontSize: 14, color: colors.charcoal },
  sharedText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 23, color: colors.sageDark },
  pair: {
    backgroundColor: colors.white,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: "rgba(196,217,198,0.7)",
    padding: space.xl,
    gap: 16,
  },
  pairLine: { height: 1, backgroundColor: "rgba(196,217,198,0.7)" },
  answerLabel: { fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 23, color: colors.charcoal },
  answerScale: { fontFamily: fonts.bodyMedium, fontSize: 18, lineHeight: 24, fontVariant: ["lining-nums"], color: colors.sageDark },
  reveal: {
    fontFamily: fonts.headingItalic,
    fontSize: 22,
    lineHeight: 29,
    color: colors.sageDark,
    textAlign: "center",
    paddingHorizontal: 8,
  },
  stepNumber: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.sagePale,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  stepNumberText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.sageDark },
});
