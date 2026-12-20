"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Circle,
  HeartHandshake,
  Lock,
  Printer,
  Users,
} from "lucide-react";
import {
  savePairedIndividual,
  savePairedTogether,
  toggleResponseShare,
  type ExerciseFormState,
} from "@/app/actions/exercises";
import { FormError, FormSuccess } from "@/components/auth/FormParts";
import JourneyNudge from "@/components/journey/JourneyNudge";
import SideBySide, { type SideBySideRow } from "@/components/course/exercises/SideBySide";
import RefreshNote, { usePartnerRefresh } from "@/components/course/exercises/PartnerRefresh";
import type { PairedQuestion } from "@/lib/content/courses";
import StatementBox from "@/components/course/exercises/StatementBox";
import HintBox from "@/components/course/exercises/HintBox";
import { splitQuote } from "@/components/course/blocks/speechMarks";
import { withBold } from "@/components/course/blocks/RichText";

/* The closing quote: the words in speech marks, the credit beneath. */
function ClosingQuote({ text }: { text: string }) {
  const { words, credit } = splitQuote(text);
  if (!words) return null;
  return (
    <figure className="text-center max-w-2xl mx-auto pt-4">
      <blockquote className="font-heading text-xl md:text-2xl font-light italic text-sage-dark leading-snug whitespace-pre-line">
        &ldquo;{words}&rdquo;
      </blockquote>
      {credit && (
        <figcaption className="font-body text-sm text-muted mt-3">&mdash; {credit}</figcaption>
      )}
    </figure>
  );
}

/* The programme's paired reflection.

   1. Individual — each partner answers privately in their own login.
   2. Share — one deliberate, reversible act per partner.
   3. Side by side — once BOTH have shared, the answers appear together,
      question by question. Neither sees the other's answers first.
   4. Questions Together — answered the same way: each partner writes their
      own answers, chooses to share, and sees both side by side. (Until 7 Dec
      2026 these were one joint record per couple, so whoever saved last
      replaced the other's answers. An old joint record now only fills in
      the form, so nothing written before is lost.)

   Members without a linked partner complete both halves privately. */

const initialState: ExerciseFormState = { status: "idle" };

interface Answers {
  texts: Record<string, string>;
  scales: Record<string, number>;
}

interface PairedReflectionProps {
  courseId: string;
  lessonId: string;
  exerciseId: string;
  eyebrow?: string;
  title: string;
  intro?: string;
  order?: "individualFirst" | "togetherFirst";
  individual: { title: string; intro?: string; questions: PairedQuestion[] };
  together: {
    title: string;
    intro?: string;
    steps?: string[];
    questions: { id: string; label: string; hint?: string; hintBox?: boolean }[];
  };
  compare?: Record<string, string>;
  revealNote?: string;
  closing?: { text: string };
  statement?: string;
  viewerName: string;
  saved?: Answers & { responseId: string; isShared: boolean };
  /** Present when the member has an active linked partner. */
  partner: {
    name: string;
    saved: boolean;
    shared: boolean;
    /** Their answers — only present once they have shared. */
    answers?: Answers;
  } | null;
  togetherSaved?: {
    texts: Record<string, string>;
    /** The member's own saved row. Absent when the texts come only from an
        old joint record and have not been saved as their own yet. */
    responseId?: string;
    isShared: boolean;
    /** true when the texts were filled in from the couple's old joint record. */
    fromJoint: boolean;
  };
  /** The partner's "Questions Together" status, when a partner is linked. */
  partnerTogether?: {
    saved: boolean;
    shared: boolean;
    /** Their answers — only present once both have shared. */
    texts?: Record<string, string>;
  } | null;
  interactive: boolean;
}

const questionLabelClass =
  "block font-body text-base font-medium text-charcoal leading-relaxed text-balance";
const hintClass = "font-body text-base text-muted leading-relaxed mt-1.5 mb-3";
const textareaClass =
  "w-full font-body text-base text-charcoal bg-white border border-grey-light rounded-lg px-4 py-3 focus:outline-none focus:border-sage min-h-[104px] resize-y placeholder:text-muted/70 disabled:bg-cream/60";

/* 1–10 slider with the therapists' end labels and a live value. */
function ScaleInput({
  id,
  name,
  low,
  high,
  defaultValue,
  disabled,
}: {
  id: string;
  name: string;
  low: string;
  high: string;
  defaultValue?: number;
  disabled: boolean;
}) {
  const [value, setValue] = useState(defaultValue ?? 5);
  return (
    <div className="mb-4">
      <div className="flex items-center gap-3 sm:gap-4">
        <input
          id={id}
          type="range"
          name={name}
          min={1}
          max={10}
          value={value}
          onChange={(e) => setValue(Number(e.target.value))}
          disabled={disabled}
          className="flex-1 accent-[#3A5A40] min-h-[44px]"
          aria-valuetext={`${value} of 10`}
        />
        <span className="font-heading text-2xl font-light text-sage-dark w-8 text-right">
          {value}
        </span>
      </div>
      <div className="flex justify-between font-body text-xs text-grey-mid -mt-1 pr-11">
        <span>{low}</span>
        <span>{high}</span>
      </div>
    </div>
  );
}

function StatusPill({
  who,
  saved,
  shared,
}: {
  who: string;
  saved: boolean;
  shared: boolean;
}) {
  const Icon = shared ? HeartHandshake : saved ? CheckCircle2 : Circle;
  const text = shared ? "Shared" : saved ? "Saved, not yet shared" : "Not yet saved";
  return (
    <span
      className={`inline-flex items-center gap-2 font-body text-xs rounded-full px-4 py-2 border ${
        shared
          ? "bg-sage-dark text-cream border-sage-dark"
          : saved
            ? "bg-white text-sage-dark border-sage-light"
            : "bg-white text-muted border-grey-light"
      }`}
    >
      <Icon size={14} />
      <span className="font-medium">{who}</span>
      <span aria-hidden="true">·</span>
      {text}
    </span>
  );
}

/* Share controls and the side-by-side reveal, for either half. */
function SharePanel({
  heading,
  courseId,
  lessonId,
  viewerFirst,
  partnerFirst,
  mine,
  hasSaved,
  partner,
  rows,
  revealNote,
  saveFirstText,
}: {
  heading: string;
  courseId: string;
  lessonId: string;
  viewerFirst: string;
  partnerFirst: string;
  mine?: { responseId: string; isShared: boolean };
  hasSaved: boolean;
  partner: { saved: boolean; shared: boolean };
  /** Present once both have shared. */
  rows: SideBySideRow[] | null;
  revealNote?: string;
  saveFirstText: string;
}) {
  const waiting = Boolean(mine?.isShared) && !rows;
  usePartnerRefresh(waiting);

  return (
    <div className="bg-sage-pale rounded-2xl border border-sage-light/50 p-5 sm:p-8 md:p-10 print:hidden">
      <div className="flex items-center gap-3 mb-2">
        <Users size={16} className="text-sage-dark" />
        <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em]">
          {heading}
        </p>
      </div>

      <div className="flex flex-wrap gap-2 mt-4 mb-6">
        <StatusPill who={viewerFirst} saved={hasSaved} shared={Boolean(mine?.isShared)} />
        <StatusPill who={partnerFirst} saved={partner.saved} shared={partner.shared} />
      </div>

      {!mine ? (
        <p className="font-body text-base text-muted leading-relaxed">{saveFirstText}</p>
      ) : mine.isShared ? (
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-2 font-body text-sm text-sage-dark">
            <HeartHandshake size={16} />
            You have shared your answers with {partnerFirst}
          </span>
          <form action={toggleResponseShare}>
            <input type="hidden" name="responseId" value={mine.responseId} />
            <input type="hidden" name="share" value="false" />
            <input type="hidden" name="courseId" value={courseId} />
            <input type="hidden" name="lessonId" value={lessonId} />
            <button
              type="submit"
              className="font-body text-xs text-muted underline underline-offset-2 hover:text-charcoal transition-colors duration-200 min-h-[44px]"
            >
              Stop sharing
            </button>
          </form>
        </div>
      ) : (
        <div>
          <p className="font-body text-base text-muted leading-relaxed mb-4">
            When you are ready, share your answers with {partnerFirst}. You
            will see each other&rsquo;s answers side by side only once you
            have both chosen to share — so neither of you reads the other
            first. You can stop sharing at any time.
          </p>
          <form action={toggleResponseShare}>
            <input type="hidden" name="responseId" value={mine.responseId} />
            <input type="hidden" name="share" value="true" />
            <input type="hidden" name="courseId" value={courseId} />
            <input type="hidden" name="lessonId" value={lessonId} />
            <button
              type="submit"
              className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm bg-sage-dark text-cream px-6 py-3 rounded-full hover:bg-charcoal transition-colors duration-200"
            >
              <HeartHandshake size={15} />
              Share my answers with {partnerFirst}
            </button>
          </form>
        </div>
      )}

      {mine?.isShared && !partner.shared && (
        <p className="font-body text-base text-muted leading-relaxed mt-6">
          {partner.saved
            ? `${partnerFirst} has saved their answers but has not shared them yet. Their answers will appear here, beside yours, when they choose to.`
            : `${partnerFirst} has not saved their answers yet. When they have saved and shared, both sets will appear here side by side.`}
        </p>
      )}

      {!rows && <RefreshNote partnerFirst={partnerFirst} />}

      {rows && (
        <div className="mt-8">
          <SideBySide rows={rows} viewerFirst={viewerFirst} partnerFirst={partnerFirst} />
          {revealNote && (
            <p className="font-heading text-lg md:text-xl font-light italic text-sage-dark leading-snug text-center max-w-xl mx-auto mt-8">
              {revealNote}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function PairedReflection({
  courseId,
  lessonId,
  exerciseId,
  eyebrow,
  title,
  intro,
  order = "individualFirst",
  individual,
  together,
  compare,
  revealNote,
  closing,
  statement,
  viewerName,
  saved,
  partner,
  togetherSaved,
  partnerTogether,
  interactive,
}: PairedReflectionProps) {
  const [indState, indAction, indPending] = useActionState(
    savePairedIndividual,
    initialState
  );
  const [togState, togAction, togPending] = useActionState(
    savePairedTogether,
    initialState
  );

  const hasSaved = Boolean(saved) || indState.status === "success";
  const bothShared = Boolean(saved?.isShared && partner?.shared && partner.answers);
  const viewerFirst = viewerName.split(" ")[0];
  const partnerFirst = partner?.name.split(" ")[0];
  const hidden = { courseId, lessonId, exerciseId };

  /* "Private until you choose to share." is always shown, in italics, under
     the label. If the intro also opens with it (as the founders wrote it),
     that copy is left out so it does not appear twice. */
  const individualIntro = individual.intro
    ?.replace(/^\s*private until you choose to share\.?\s*/i, "")
    .trim();

  /* ---- Individual half -------------------------------------------------- */
  const individualCard = (
    <div className="bg-white rounded-2xl border border-grey-light shadow-sm p-5 sm:p-8 md:p-10">
      <div className="flex items-center gap-3 mb-2">
        <Lock size={16} className="text-sage-dark" />
        <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em]">
          {individual.title}
        </p>
      </div>
      <p className="font-body text-base text-muted italic leading-relaxed mb-4">
        Private until you choose to share.
      </p>
      {individualIntro && (
        <p className="font-body text-base text-muted leading-relaxed mb-8 whitespace-pre-line">
          {withBold(individualIntro)}
        </p>
      )}

      {!interactive ? (
        <div>
          <ol className="space-y-5 mb-8">
            {individual.questions.map((q) => (
              <li key={q.id} className="border-l-2 border-sage-light pl-4">
                <p className="font-body text-base text-charcoal font-medium">{q.label}</p>
                {q.hint && (q.hintBox ? <div className="mt-2"><HintBox hint={q.hint} /></div> : <p className="font-body text-sm text-muted mt-1">{q.hint}</p>)}
              </li>
            ))}
          </ol>
          <Link
            href={`/signup?next=${encodeURIComponent(`/learn/${courseId}/${lessonId}`)}`}
            className="inline-flex items-center gap-2 font-body text-sm bg-sage-dark text-cream px-6 py-3 rounded-full hover:bg-charcoal transition-colors duration-200"
          >
            Create an account to save your answers
          </Link>
        </div>
      ) : (
        <form action={indAction} className="space-y-8">
          <input type="hidden" name="courseId" value={hidden.courseId} />
          <input type="hidden" name="lessonId" value={hidden.lessonId} />
          <input type="hidden" name="exerciseId" value={hidden.exerciseId} />

          {individual.questions.map((q, i) => (
            <div key={q.id}>
              <label htmlFor={`${exerciseId}-${q.id}`} className={questionLabelClass}>
                <span className="font-heading text-lg text-sage mr-2">{i + 1}.</span>
                {q.label}
              </label>
              {q.hint ? (
                q.hintBox ? <div className="mt-3"><HintBox hint={q.hint} /></div> : <p className={hintClass}>{q.hint}</p>
              ) : (
                <div className="mb-3" />
              )}
              {q.scale && (
                <ScaleInput
                  id={`${exerciseId}-${q.id}-scale`}
                  name={`scale-${q.id}`}
                  low={q.scale.low}
                  high={q.scale.high}
                  defaultValue={saved?.scales[q.id]}
                  disabled={!interactive}
                />
              )}
              <textarea
                id={`${exerciseId}-${q.id}`}
                name={`text-${q.id}`}
                defaultValue={saved?.texts[q.id] ?? ""}
                placeholder={q.scale ? "In a few words…" : undefined}
                className={textareaClass}
              />
            </div>
          ))}

          {indState.status === "error" && <FormError message={indState.message} />}
          {indState.status === "success" && <FormSuccess message={indState.message} />}

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={indPending}
              className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm bg-sage-dark text-cream px-8 py-3 rounded-full hover:bg-charcoal transition-colors duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {indPending ? "Saving…" : saved ? "Update my answers" : "Save my answers"}
            </button>
            <span className="inline-flex items-center gap-1.5 font-body text-xs text-muted">
              <Lock size={13} />
              Private to you unless you choose to share
            </span>
          </div>
        </form>
      )}
    </div>
  );

  /* ---- Share + side by side ------------------------------------------- */
  const individualRows: SideBySideRow[] | null =
    bothShared && saved && partner?.answers
      ? individual.questions.map((q) => {
          const partnerQuestionId = compare?.[q.id] ?? q.id;
          const partnerQuestion =
            individual.questions.find((pq) => pq.id === partnerQuestionId) ?? q;
          return {
            key: q.id,
            label: q.label,
            mine: { scale: saved.scales[q.id], text: saved.texts[q.id] },
            theirLabel: partnerQuestion.label,
            theirs: {
              scale: partner.answers!.scales[partnerQuestionId],
              text: partner.answers!.texts[partnerQuestionId],
            },
          };
        })
      : null;

  const sharePanel =
    interactive &&
    (!partner ? (
      <div className="bg-sage-pale rounded-2xl border border-sage-light/50 p-5 sm:p-8 md:p-10 print:hidden">
        <div className="flex items-center gap-3 mb-2">
          <Users size={16} className="text-sage-dark" />
          <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em]">
            Sharing your answers
          </p>
        </div>
        <p className="font-body text-base text-muted leading-relaxed">
          This activity is designed for two. When you link accounts with a
          partner, you will each be able to share your answers and see them
          side by side here. Until then, everything you write stays private to
          you.
        </p>
      </div>
    ) : (
      <SharePanel
        heading="Sharing your answers"
        courseId={courseId}
        lessonId={lessonId}
        viewerFirst={viewerFirst}
        partnerFirst={partnerFirst!}
        mine={saved ? { responseId: saved.responseId, isShared: saved.isShared } : undefined}
        hasSaved={hasSaved}
        partner={{ saved: partner.saved, shared: partner.shared }}
        rows={individualRows}
        revealNote={revealNote}
        saveFirstText={`Save your own answers first. Sharing is always your choice — you do not automatically have to share an individual reflection with ${partnerFirst}.`}
      />
    ));

  const togetherMine =
    togetherSaved?.responseId !== undefined
      ? { responseId: togetherSaved.responseId, isShared: togetherSaved.isShared }
      : undefined;
  const togetherRows: SideBySideRow[] | null =
    togetherMine?.isShared && partnerTogether?.shared && partnerTogether.texts
      ? together.questions.map((q) => ({
          key: q.id,
          label: q.label,
          mine: { text: togetherSaved?.texts[q.id] },
          theirs: { text: partnerTogether.texts![q.id] },
        }))
      : null;
  const togetherSharePanel = interactive && partner && together.questions.length > 0 && (
    <SharePanel
      heading={`Sharing your ${together.title}`}
      courseId={courseId}
      lessonId={lessonId}
      viewerFirst={viewerFirst}
      partnerFirst={partnerFirst!}
      mine={togetherMine}
      hasSaved={Boolean(togetherMine) || togState.status === "success"}
      partner={{ saved: Boolean(partnerTogether?.saved), shared: Boolean(partnerTogether?.shared) }}
      rows={togetherRows}
      saveFirstText={`Save your own answers first. When you have both shared, your answers will appear here side by side.`}
    />
  );

  /* ---- Questions Together ---------------------------------------------- */
  /* A reflection can be "Questions For You" alone: no together card then. */
  const hasTogether = together.questions.length > 0 || Boolean(together.intro?.trim()) || Boolean(together.steps?.length);
  const togetherCard = (
    <div className="bg-white rounded-2xl border border-grey-light shadow-sm p-5 sm:p-8 md:p-10">
      <div className="flex items-center gap-3 mb-2">
        <HeartHandshake size={16} className="text-sage-dark" />
        <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em]">
          {together.title}
        </p>
      </div>
      {together.intro && (
        <p className="font-body text-base text-muted leading-relaxed mb-6 whitespace-pre-line">
          {withBold(together.intro)}
        </p>
      )}
      {interactive && togetherSaved?.fromJoint && (
        <p className="font-body text-sm text-muted leading-relaxed bg-sage-pale rounded-xl px-4 py-3 mb-6">
          You and {partnerFirst ?? "your partner"} saved answers here together
          before. They are filled in below so nothing is lost. Save them to
          keep them as your own, and change anything you like first.
        </p>
      )}
      {together.steps && together.steps.length > 0 && (
        <ol className="space-y-2.5 mb-8">
          {together.steps.map((step, i) => (
            <li key={step} className="flex gap-3 font-body text-base text-charcoal leading-relaxed">
              <span className="font-heading text-lg text-sage shrink-0 w-5">{i + 1}</span>
              {step}
            </li>
          ))}
        </ol>
      )}

      {together.questions.length > 0 &&
        (!interactive ? (
          <ul className="space-y-4">
            {together.questions.map((q) => (
              <li key={q.id} className="border-l-2 border-sage-light pl-4">
                <p className="font-body text-base text-charcoal font-medium">{q.label}</p>
                {q.hint && (q.hintBox ? <div className="mt-2"><HintBox hint={q.hint} /></div> : <p className="font-body text-sm text-muted mt-1">{q.hint}</p>)}
              </li>
            ))}
          </ul>
        ) : (
          <form action={togAction} className="space-y-8">
            <input type="hidden" name="courseId" value={hidden.courseId} />
            <input type="hidden" name="lessonId" value={hidden.lessonId} />
            <input type="hidden" name="exerciseId" value={hidden.exerciseId} />

            {together.questions.map((q) => (
              <div key={q.id}>
                <label htmlFor={`${exerciseId}-together-${q.id}`} className={questionLabelClass}>
                  {q.label}
                </label>
                {q.hint ? (q.hintBox ? <div className="mt-3"><HintBox hint={q.hint} /></div> : <p className={hintClass}>{q.hint}</p>) : <div className="mb-3" />}
                <textarea
                  id={`${exerciseId}-together-${q.id}`}
                  name={`together-${q.id}`}
                  defaultValue={togetherSaved?.texts[q.id] ?? ""}
                  className={textareaClass}
                />
              </div>
            ))}

            {togState.status === "error" && <FormError message={togState.message} />}
            {togState.status === "success" && <FormSuccess message={togState.message} />}

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="submit"
                disabled={togPending}
                className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm bg-sage-dark text-cream px-8 py-3 rounded-full hover:bg-charcoal transition-colors duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {togPending
                  ? "Saving…"
                  : togetherMine
                    ? "Update my answers"
                    : "Save my answers"}
              </button>
              <span className="inline-flex items-center gap-1.5 font-body text-xs text-muted">
                <Lock size={13} />
                {partner ? "Private to you unless you choose to share" : "Private to you"}
              </span>
            </div>
          </form>
        ))}
    </div>
  );

  const reflections = interactive && hasSaved && (
    <div className="print:hidden">
      <JourneyNudge prompt={`What came up for me while working on “${title}”?`} />
    </div>
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          {eyebrow && (
            <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em] mb-3">
              {eyebrow}
            </p>
          )}
          <h3 className="font-heading text-2xl sm:text-3xl md:text-4xl font-light text-charcoal leading-tight">
            {title}
          </h3>
          {intro && (
            <p className="font-body text-base text-muted leading-relaxed mt-3 max-w-2xl">
              {withBold(intro)}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 font-body text-xs text-muted hover:text-sage-dark transition-colors duration-200 print:hidden min-h-[44px]"
        >
          <Printer size={14} />
          Print to complete on paper
        </button>
      </div>

      {order === "togetherFirst" ? (
        <>
          {hasTogether && togetherCard}
          {togetherSharePanel}
          {individualCard}
          {sharePanel}
          {reflections}
        </>
      ) : (
        <>
          {individualCard}
          {sharePanel}
          {reflections}
          {hasTogether && togetherCard}
          {togetherSharePanel}
        </>
      )}

      {closing && <ClosingQuote text={closing.text} />}
      <StatementBox text={statement} />
    </div>
  );
}
