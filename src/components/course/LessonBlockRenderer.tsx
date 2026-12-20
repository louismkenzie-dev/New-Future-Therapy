import Link from "next/link";
import { FileDown } from "lucide-react";
import LessonVideoPlayer from "@/components/course/LessonVideoPlayer";
import { videoPosterFor } from "@/lib/content/courses/thumbnails";
import JournalExercise, {
  type ReceivedReaction,
} from "@/components/course/exercises/JournalExercise";
import WorksheetExercise from "@/components/course/exercises/WorksheetExercise";
import PairedReflection from "@/components/course/exercises/PairedReflection";
import QuizExercise from "@/components/course/exercises/QuizExercise";
import CheckinExercise from "@/components/course/exercises/CheckinExercise";
import BlockNote from "@/components/course/blocks/BlockNote";
import { withBold } from "@/components/course/blocks/RichText";
import IconCards from "@/components/course/blocks/IconCards";
import Accordion from "@/components/course/blocks/Accordion";
import Contrast from "@/components/course/blocks/Contrast";
import FlipCards from "@/components/course/blocks/FlipCards";
import TapChoice from "@/components/course/blocks/TapChoice";
import Flow from "@/components/course/blocks/Flow";
import Callout from "@/components/course/blocks/Callout";
import PhotoPlaceholder from "@/components/PhotoPlaceholder";
import type { LessonBlock } from "@/lib/content/courses";
import { getPlaybackTokens, getTranscriptCues } from "@/lib/mux";
import { scenesForVideo, resolveSceneTimes } from "@/lib/content/courses/visuals";
import { sentenceCaseTitles } from "@/lib/app/sentenceCase";
import {
  TOGETHER_SUFFIX,
  getCoupleResponse,
  getPartnerExerciseStatus,
  getPartnerSharedResponse,
  getOwnResponsesForLesson,
  type ResponseRecord,
} from "@/lib/dal/responses";
import type { SideBySideRow } from "@/components/course/exercises/SideBySide";
import type { PartnerAnswersView } from "@/components/course/exercises/PartnerAnswers";
import LookBackButtons, {
  type LookBackEntry,
  type LookBackItem,
} from "@/components/course/exercises/LookBackButtons";
import { loadCourse } from "@/lib/content/courses/live";
import { findLookBackSource } from "@/lib/content/courses/lookBack";
import type { LookBackLink } from "@/lib/content/courses/types";

/* Renders one lesson block. Shared by the member lesson page and the admin
   preview (which passes interactive=false, so every exercise renders in its
   signed-out shape and nothing is saved). */

export type { ReceivedReaction };

/* Short label for the step list. */
export function stepLabel(block: LessonBlock, index: number): string {
  switch (block.kind) {
    case "video":
      return block.title ? `Watch: ${block.title}` : "Watch";
    case "audio":
      return `Listen: ${block.title}`;
    case "prose":
      return block.heading ?? (index === 0 ? "Introduction" : "Read");
    case "quote":
      return "A thought to hold";
    case "photo":
      return block.caption ?? "Laura and Esther";
    case "iconCards":
    case "accordion":
    case "contrast":
    case "flipCards":
    case "flow":
      return block.heading ?? "Explore";
    case "callout":
      return block.title;
    case "tapChoice":
    case "journal":
    case "sharedJournal":
    case "quiz":
    case "checkin":
    case "worksheet":
    case "pairedReflection":
    case "download":
      return block.title;
    default:
      return `Step ${index + 1}`;
  }
}

export async function Block({
  block,
  courseId,
  lessonId,
  interactive,
  viewer,
  responses,
  partner,
  reactionsByResponse,
  startTime,
  baselineCompare,
  canReflect = false,
  lessonBlocks,
  lessonTitle = "",
}: {
  block: LessonBlock;
  courseId: string;
  lessonId: string;
  interactive: boolean;
  viewer: { id: string; name: string } | null;
  responses: Map<string, ResponseRecord>;
  partner: { id: string; name: string } | null;
  reactionsByResponse: Map<string, ReceivedReaction[]>;
  startTime?: number;
  baselineCompare?: Record<string, number>;
  /** Reflections is available to this viewer (visual-lesson "Your turn"). */
  canReflect?: boolean;
  /** The whole lesson, so a video's graphics can draw on its written steps. */
  lessonBlocks?: LessonBlock[];
  lessonTitle?: string;
}) {
  const partnerName = partner?.name ?? null;

  /* A shareable exercise's partner side, once the viewer has shared: the
     partner's status, and both sets of answers side by side once the
     partner has shared too (RLS only returns their row then). */
  async function partnerSide(
    exerciseId: string,
    saved: ResponseRecord | undefined,
    toRows: (theirs: ResponseRecord) => SideBySideRow[]
  ): Promise<PartnerAnswersView | null> {
    if (!viewer || !partner || !saved?.isShared) return null;
    const [status, theirs] = await Promise.all([
      getPartnerExerciseStatus(courseId, lessonId, exerciseId),
      getPartnerSharedResponse(viewer.id, courseId, lessonId, exerciseId),
    ]);
    return { saved: status.saved, shared: status.shared, rows: theirs ? toRows(theirs) : null };
  }

  switch (block.kind) {
    case "video":
    case "audio": {
      const scenes =
        block.kind === "video"
          ? scenesForVideo(lessonBlocks ?? [block], block, lessonTitle)
          : null;
      const [tokens, cues] = await Promise.all([
        getPlaybackTokens(block.playbackId),
        scenes ? getTranscriptCues(block.playbackId) : Promise.resolve(null),
      ]);
      const visuals =
        scenes && block.kind === "video"
          ? { scenes: sentenceCaseTitles(scenes), times: resolveSceneTimes(scenes, cues, block.durationSeconds || 0) }
          : null;
      return (
        <div>
          {block.title && (
            <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em] mb-4">
              {block.kind === "audio" ? "Audio practice" : "Watch"} ·{" "}
              {block.title}
            </p>
          )}
          <LessonVideoPlayer
            playbackId={block.playbackId}
            tokens={tokens}
            title={block.title ?? ""}
            courseId={courseId}
            lessonId={lessonId}
            startTime={block.kind === "video" ? startTime : undefined}
            canTrack={interactive && block.kind === "video"}
            audioOnly={block.kind === "audio"}
            poster={block.kind === "video" ? videoPosterFor(lessonId) : undefined}
            visuals={visuals}
            canReflect={canReflect}
          />
        </div>
      );
    }

    case "prose":
      return (
        <div>
          {block.heading && (
            <h2 className="font-heading text-2xl sm:text-3xl md:text-4xl font-light text-charcoal leading-tight mb-5 md:mb-6">
              {block.heading}
            </h2>
          )}
          {block.body.split("\n\n").map((para, i) => {
            const lines = para.split("\n");
            if (lines.length > 0 && lines.every((l) => l.startsWith("- "))) {
              return (
                <ul key={i} className="space-y-2.5 mb-6 last:mb-0">
                  {lines.map((line) => (
                    <li
                      key={line}
                      className="flex gap-3 font-body text-base sm:text-lg text-muted leading-[1.7]"
                    >
                      <span
                        className="mt-4 shrink-0 w-6 h-0.5 bg-sage"
                        aria-hidden="true"
                      />
                      <span>{withBold(line.slice(2))}</span>
                    </li>
                  ))}
                </ul>
              );
            }
            return (
              <p
                key={i}
                className="font-body text-base sm:text-lg text-muted leading-[1.8] sm:leading-[1.9] mb-5 sm:mb-6 last:mb-0"
              >
                {withBold(para)}
              </p>
            );
          })}
        </div>
      );

    case "quote":
      return (
        <blockquote className="text-center py-4">
          <span className="block w-8 h-0.5 bg-sage mx-auto mb-6" aria-hidden="true" />
          <p className="font-heading text-2xl md:text-3xl font-light italic text-sage-dark leading-snug max-w-2xl mx-auto">
            &ldquo;{withBold(block.text)}&rdquo;
          </p>
          {block.attribution && (
            <cite className="block font-body text-sm text-muted not-italic mt-4">
              — {withBold(block.attribution.replace(/^\s*[—–-]\s*/, ""))}
            </cite>
          )}
        </blockquote>
      );

    case "journal":
    case "sharedJournal": {
      const saved = responses.get(block.exerciseId);
      const partnerAnswers =
        block.kind === "sharedJournal"
          ? await partnerSide(block.exerciseId, saved, (theirs) =>
              block.prompts.map((prompt, i) => ({
                key: String(i),
                label: prompt,
                mine: { text: saved!.data.answers?.[i] },
                theirs: { text: theirs.data.answers?.[i] },
              }))
            )
          : null;
      const lookBack = block.lookBack?.length
        ? await lookBackItems(block.lookBack, courseId, viewer)
        : [];
      return (
        <JournalExercise
          lookBack={
            lookBack.length ? <LookBackButtons items={lookBack} preview={!viewer} /> : undefined
          }
          courseId={courseId}
          lessonId={lessonId}
          exerciseId={block.exerciseId}
          kind={block.kind}
          title={block.title}
          intro={block.intro}
          prompts={block.prompts}
          hints={block.hints}
          questionsTitle={block.questionsTitle}
          statement={block.statement}
          saved={
            saved
              ? {
                  responseId: saved.id,
                  answers: saved.data.answers ?? [],
                  isShared: saved.isShared,
                }
              : undefined
          }
          partnerName={block.kind === "sharedJournal" ? partnerName : null}
          partnerAnswers={partnerAnswers}
          viewerName={viewer?.name ?? "You"}
          interactive={interactive}
          reactions={saved ? (reactionsByResponse.get(saved.id) ?? []) : []}
        />
      );
    }

    case "quiz": {
      const saved = responses.get(block.exerciseId);
      return (
        <QuizExercise
          courseId={courseId}
          lessonId={lessonId}
          exerciseId={block.exerciseId}
          title={block.title}
          intro={block.intro}
          questions={block.questions}
          profiles={block.profiles}
          saved={
            saved?.data.selections
              ? { selections: saved.data.selections }
              : undefined
          }
          interactive={interactive}
        />
      );
    }

    case "worksheet": {
      const saved = responses.get(block.exerciseId);
      const partnerAnswers = await partnerSide(
        block.exerciseId,
        saved,
        (theirs) => {
          const fields = [
            ...block.fields.map((f) => ({ id: f.id, label: f.label })),
            ...(block.coupleSection?.fields ?? []),
          ];
          const answer = (data: ResponseRecord["data"], id: string) =>
            data.texts?.[id] ?? data.choices?.[id]?.join(", ");
          return fields
            .filter((f) => answer(saved!.data, f.id) || answer(theirs.data, f.id))
            .map((f) => ({
              key: f.id,
              label: f.label,
              mine: { text: answer(saved!.data, f.id) },
              theirs: { text: answer(theirs.data, f.id) },
            }));
        }
      );
      return (
        <WorksheetExercise
          partnerAnswers={partnerAnswers}
          viewerName={viewer?.name ?? "You"}
          courseId={courseId}
          lessonId={lessonId}
          exerciseId={block.exerciseId}
          title={block.title}
          intro={block.intro}
          fields={block.fields}
          coupleSection={block.coupleSection}
          partnerNote={block.partnerNote}
          closing={block.closing}
          statement={block.statement}
          saved={
            saved
              ? {
                  responseId: saved.id,
                  texts: saved.data.texts ?? {},
                  choices: saved.data.choices ?? {},
                  isShared: saved.isShared,
                }
              : undefined
          }
          partnerName={partnerName}
          interactive={interactive}
        />
      );
    }

    case "iconCards":
      return (
        <>
          <IconCards
            heading={block.heading}
            intro={block.intro}
            columns={block.columns}
            items={block.items}
          />
          <BlockNote note={block.note} />
        </>
      );

    case "accordion":
      return (
        <>
          <Accordion heading={block.heading} intro={block.intro} items={block.items} />
          <BlockNote note={block.note} />
        </>
      );

    case "contrast":
      return (
        <Contrast
          heading={block.heading}
          intro={block.intro}
          columns={block.columns}
          note={block.note}
          speechMarks={block.speechMarks !== "off"}
        />
      );

    case "flipCards":
      return (
        <>
          <FlipCards
            heading={block.heading}
            intro={block.intro}
            items={block.items}
            speechMarks={block.speechMarks !== "off"}
          />
          <BlockNote note={block.note} />
        </>
      );

    case "flow":
      return <Flow heading={block.heading} intro={block.intro} steps={block.steps} note={block.note} />;

    case "callout":
      return (
        <Callout icon={block.icon} title={block.title} body={block.body} tone={block.tone} />
      );

    case "photo":
      return (
        <figure>
          <PhotoPlaceholder
            src={block.src}
            alt={block.alt}
            position={block.position}
            className="aspect-[16/9] rounded-2xl shadow-sm"
          />
          {block.caption && (
            <figcaption className="font-body text-sm text-muted text-center mt-3">
              {block.caption}
            </figcaption>
          )}
        </figure>
      );

    case "tapChoice": {
      const saved = responses.get(block.exerciseId);
      return (
        <TapChoice
          courseId={courseId}
          lessonId={lessonId}
          exerciseId={block.exerciseId}
          title={block.title}
          intro={block.intro}
          questions={block.questions}
          closing={block.closing}
          saved={saved?.data.selections}
          interactive={interactive}
        />
      );
    }

    case "pairedReflection": {
      const saved = responses.get(block.exerciseId);
      const togetherId = `${block.exerciseId}${TOGETHER_SUFFIX}`;
      const ownTogether = responses.get(togetherId);

      let partnerView: React.ComponentProps<typeof PairedReflection>["partner"] = null;
      let partnerTogether: React.ComponentProps<typeof PairedReflection>["partnerTogether"] = null;
      let togetherSaved: React.ComponentProps<typeof PairedReflection>["togetherSaved"] =
        ownTogether
          ? {
              texts: ownTogether.data.texts ?? {},
              responseId: ownTogether.id,
              isShared: ownTogether.isShared,
              fromJoint: false,
            }
          : undefined;

      if (viewer && partner) {
        const [status, theirs, togetherStatus, theirTogether, joint] = await Promise.all([
          getPartnerExerciseStatus(courseId, lessonId, block.exerciseId),
          saved?.isShared
            ? getPartnerSharedResponse(viewer.id, courseId, lessonId, block.exerciseId)
            : Promise.resolve(null),
          getPartnerExerciseStatus(courseId, lessonId, togetherId),
          ownTogether?.isShared
            ? getPartnerSharedResponse(viewer.id, courseId, lessonId, togetherId)
            : Promise.resolve(null),
          // An old joint record (before 7 Dec 2026) fills in the form until
          // the member saves their own answers.
          ownTogether ? Promise.resolve(null) : getCoupleResponse(courseId, lessonId, block.exerciseId),
        ]);
        partnerView = {
          name: partner.name,
          saved: status.saved,
          shared: status.shared,
          answers: theirs
            ? { texts: theirs.data.texts ?? {}, scales: theirs.data.scales ?? {} }
            : undefined,
        };
        partnerTogether = {
          saved: togetherStatus.saved,
          shared: togetherStatus.shared,
          texts: theirTogether ? (theirTogether.data.texts ?? {}) : undefined,
        };
        if (!togetherSaved && joint && Object.keys(joint.data.texts ?? {}).length) {
          togetherSaved = { texts: joint.data.texts ?? {}, isShared: false, fromJoint: true };
        }
      }

      return (
        <PairedReflection
          courseId={courseId}
          lessonId={lessonId}
          exerciseId={block.exerciseId}
          eyebrow={block.eyebrow}
          title={block.title}
          intro={block.intro}
          order={block.order}
          individual={block.individual}
          together={block.together}
          compare={block.compare}
          revealNote={block.revealNote}
          closing={block.closing}
          statement={block.statement}
          viewerName={viewer?.name ?? "You"}
          saved={
            saved
              ? {
                  responseId: saved.id,
                  texts: saved.data.texts ?? {},
                  scales: saved.data.scales ?? {},
                  isShared: saved.isShared,
                }
              : undefined
          }
          partner={partnerView}
          togetherSaved={togetherSaved}
          partnerTogether={partnerTogether}
          interactive={interactive}
        />
      );
    }

    case "checkin": {
      const saved = responses.get(block.exerciseId);
      return (
        <CheckinExercise
          courseId={courseId}
          lessonId={lessonId}
          exerciseId={block.exerciseId}
          title={block.title}
          intro={block.intro}
          statement={block.statement}
          fields={block.fields}
          cadence={block.cadence}
          saved={
            saved
              ? {
                  scales: saved.data.scales ?? {},
                  texts: saved.data.texts ?? {},
                  choices: saved.data.choices ?? {},
                }
              : undefined
          }
          compare={
            baselineCompare
              ? { label: "When you began", scales: baselineCompare }
              : undefined
          }
          interactive={interactive}
        />
      );
    }

    case "download":
      return (
        <div className="bg-sage-pale rounded-2xl border border-sage-light/50 p-8 flex flex-col sm:flex-row items-start sm:items-center gap-6">
          <FileDown size={32} className="text-sage-dark shrink-0" strokeWidth={1.5} />
          <div className="flex-1">
            <h3 className="font-body text-lg font-medium text-charcoal mb-1">
              {block.title}
            </h3>
            <p className="font-body text-sm text-muted leading-relaxed">
              {block.description}
            </p>
          </div>
          {interactive ? (
            <a
              href={`/api/downloads/${block.blobPath}`}
              className="inline-flex items-center gap-2 font-body text-sm bg-sage-dark text-cream px-6 py-3 rounded-full hover:bg-charcoal transition-colors duration-200 shrink-0"
            >
              {block.fileLabel}
              <FileDown size={15} />
            </a>
          ) : (
            <Link
              href={`/signup?next=${encodeURIComponent(`/learn/${courseId}/${lessonId}`)}`}
              className="inline-flex items-center gap-2 font-body text-sm border border-sage text-sage-dark px-6 py-3 rounded-full hover:bg-white transition-colors duration-200 shrink-0"
            >
              Sign up to download
            </Link>
          )}
        </div>
      );

    default:
      return null;
  }
}

/* The member's own answers behind each "back to earlier answers" button. */
async function lookBackItems(
  links: LookBackLink[],
  courseId: string,
  viewer: { id: string } | null
): Promise<LookBackItem[]> {
  const course = await loadCourse(courseId);
  if (!course) return [];
  const items = await Promise.all(
    links.map(async (link): Promise<LookBackItem | null> => {
      const source = findLookBackSource(course, link.exerciseId);
      if (!source) return null;
      const { lesson, block } = source;
      let entries: LookBackEntry[] | null = null;
      if (viewer) {
        try {
          const saved = (await getOwnResponsesForLesson(viewer.id, courseId, lesson.id)).get(block.exerciseId);
          if (saved) entries = answeredEntries(block, saved.data);
        } catch (error) {
          console.error("Earlier answers unavailable:", error);
        }
      }
      return {
        label: link.label,
        title: block.title,
        lessonTitle: lesson.title,
        lessonHref: `/learn/${courseId}/${lesson.id}`,
        entries,
      };
    })
  );
  return items.filter((i): i is LookBackItem => i !== null);
}

/* Only the questions the member actually answered, in the order asked. */
function answeredEntries(
  block: NonNullable<ReturnType<typeof findLookBackSource>>["block"],
  data: ResponseRecord["data"]
): LookBackEntry[] {
  if (block.kind === "worksheet") {
    const out: LookBackEntry[] = [];
    let pendingSection: string | undefined;
    for (const field of block.fields) {
      if (field.section) pendingSection = field.section;
      const answer =
        field.type === "text"
          ? (data.texts?.[field.id] ?? "").trim()
          : (data.choices?.[field.id] ?? []).join("\n");
      if (!answer) continue;
      out.push({ section: pendingSection, question: field.label, answer });
      pendingSection = undefined;
    }
    for (const field of block.coupleSection?.fields ?? []) {
      const answer = (data.texts?.[field.id] ?? "").trim();
      if (answer) out.push({ question: field.label, answer });
    }
    return out;
  }
  return block.prompts
    .map((question, i) => ({ question, answer: (data.answers?.[i] ?? "").trim() }))
    .filter((e) => e.answer);
}
