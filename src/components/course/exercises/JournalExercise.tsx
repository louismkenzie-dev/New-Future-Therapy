"use client";

import { useActionState, type ReactNode } from "react";
import Link from "next/link";
import { Heart, Lock, PenLine, Users } from "lucide-react";
import {
  saveJournalResponse,
  toggleResponseShare,
  type ExerciseFormState,
} from "@/app/actions/exercises";
import {
  inputClass,
  labelClass,
  FormError,
  FormSuccess,
} from "@/components/auth/FormParts";
import { REACTION_META } from "@/components/course/reactionMeta";
import HintBox from "@/components/course/exercises/HintBox";
import StatementBox from "@/components/course/exercises/StatementBox";
import PartnerAnswers, { type PartnerAnswersView } from "@/components/course/exercises/PartnerAnswers";
import { withBold } from "@/components/course/blocks/RichText";

const initialState: ExerciseFormState = { status: "idle" };

export interface ReceivedReaction {
  reactionType: string;
  replyText: string | null;
  reactorName: string;
}

interface JournalExerciseProps {
  courseId: string;
  lessonId: string;
  exerciseId: string;
  kind: "journal" | "sharedJournal";
  title: string;
  intro?: string;
  prompts: string[];
  /** A heading for the box the questions sit in. */
  questionsTitle?: string;
  /** A hint under each question, matched by position. */
  hints?: string[];
  /** The final statement box at the bottom. */
  statement?: string;
  saved?: {
    responseId: string;
    answers: string[];
    isShared: boolean;
  };
  /** Active partner's name, when linked — enables the share toggle. */
  partnerName?: string | null;
  /** false on the free preview for signed-out visitors. */
  interactive: boolean;
  reactions?: ReceivedReaction[];
  /** Buttons back to the member's earlier answers, under the introduction. */
  lookBack?: ReactNode;
  /** The partner's side, once this member has shared (side by side). */
  partnerAnswers?: PartnerAnswersView | null;
  viewerName?: string;
}

export default function JournalExercise({
  courseId,
  lessonId,
  exerciseId,
  kind,
  title,
  intro,
  prompts,
  hints = [],
  questionsTitle,
  statement,
  saved,
  partnerName,
  interactive,
  reactions = [],
  lookBack,
  partnerAnswers,
  viewerName = "You",
}: JournalExerciseProps) {
  const [state, formAction, isPending] = useActionState(
    saveJournalResponse,
    initialState
  );

  return (
    <div className="bg-white rounded-2xl border border-grey-light shadow-sm p-5 sm:p-8 md:p-10">
      <div className="flex items-center gap-3 mb-2">
        <PenLine size={18} className="text-sage-dark" />
        <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em]">
          {kind === "sharedJournal" ? "Reflection · Shareable" : "Private reflection"}
        </p>
      </div>
      <h3 className="font-heading text-2xl font-light text-charcoal mb-3">
        {title}
      </h3>
      {intro && (
        <p className="font-body text-sm text-muted leading-relaxed mb-6 whitespace-pre-line">
          {withBold(intro)}
        </p>
      )}
      {lookBack}

      {!interactive ? (
        <div>
          <QuestionsBox title={questionsTitle} className="mb-8">
          <ul className="space-y-4">
            {prompts.map((prompt, i) => (
              <li
                key={prompt}
                className="font-body text-sm text-muted leading-relaxed border-l-2 border-sage-light pl-4 whitespace-pre-line"
              >
                <span className="text-charcoal">{prompt}</span>
                {hints[i]?.trim() && <span className="block mt-1">{withBold(hints[i].trim())}</span>}
              </li>
            ))}
          </ul>
          </QuestionsBox>
          {statement?.trim() && <div className="-mt-2 mb-8"><StatementBox text={statement} /></div>}
          <Link
            href={`/signup?next=${encodeURIComponent(`/learn/${courseId}/${lessonId}`)}`}
            className="inline-flex items-center gap-2 font-body text-sm bg-sage-dark text-cream px-6 py-3 rounded-full hover:bg-charcoal transition-colors duration-200"
          >
            Create an account to save your reflections
          </Link>
        </div>
      ) : (
        <>
          <form action={formAction} className="space-y-6">
            <input type="hidden" name="courseId" value={courseId} />
            <input type="hidden" name="lessonId" value={lessonId} />
            <input type="hidden" name="exerciseId" value={exerciseId} />
            <QuestionsBox title={questionsTitle} className="space-y-6">
            {prompts.map((prompt, i) => (
              <div key={prompt}>
                <label htmlFor={`${exerciseId}-${i}`} className={labelClass}>
                  {prompt}
                </label>
                {hints[i]?.trim() && <HintBox hint={hints[i].trim()} />}
                <textarea
                  id={`${exerciseId}-${i}`}
                  name={`answer-${i}`}
                  rows={4}
                  defaultValue={saved?.answers[i] ?? ""}
                  className={`${inputClass} resize-y min-h-24`}
                />
              </div>
            ))}
            </QuestionsBox>

            <StatementBox text={statement} />

            {state.status === "error" && <FormError message={state.message} />}
            {state.status === "success" && (
              <FormSuccess message={state.message} />
            )}

            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 font-body text-sm bg-sage-dark text-cream px-6 py-3 rounded-full hover:bg-charcoal transition-colors duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isPending
                ? "Saving…"
                : saved
                  ? "Update reflection"
                  : "Save reflection"}
            </button>
          </form>

          {kind === "sharedJournal" && saved && (
            <div className="mt-8 border-t border-grey-light pt-6">
              {partnerName ? (
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <p className="flex items-center gap-2 font-body text-sm text-muted flex-1">
                    {saved.isShared ? (
                      <>
                        <Users size={16} className="text-sage-dark" />
                        Shared with {partnerName}
                      </>
                    ) : (
                      <>
                        <Lock size={16} className="text-sage-dark" />
                        Private to you
                      </>
                    )}
                  </p>
                  <form action={toggleResponseShare}>
                    <input type="hidden" name="responseId" value={saved.responseId} />
                    <input type="hidden" name="courseId" value={courseId} />
                    <input type="hidden" name="lessonId" value={lessonId} />
                    <input
                      type="hidden"
                      name="share"
                      value={saved.isShared ? "false" : "true"}
                    />
                    <button
                      type="submit"
                      className="font-body text-sm border border-grey-light text-charcoal px-5 py-2.5 rounded-full hover:border-sage-light hover:text-sage-dark transition-colors duration-200"
                    >
                      {saved.isShared
                        ? `Stop sharing with ${partnerName}`
                        : `Share with ${partnerName}`}
                    </button>
                  </form>
                </div>
              ) : (
                <p className="flex items-center gap-2 font-body text-xs text-muted leading-relaxed">
                  <Lock size={14} className="text-sage-dark shrink-0" />
                  This reflection stays private to you. Sharing becomes
                  available when you link accounts with a partner on the Joint
                  Couples plan.
                </p>
              )}
              {partnerName && (
                <p className="font-body text-xs text-muted leading-relaxed mt-3">
                  Sharing is always your choice. You will see each other&rsquo;s
                  answers only once you have both shared. You can change your
                  mind at any time, and your words will no longer be visible to
                  your partner.
                </p>
              )}
              {partnerName && saved.isShared && partnerAnswers && (
                <PartnerAnswers viewerName={viewerName} partnerName={partnerName} view={partnerAnswers} />
              )}
            </div>
          )}

          {reactions.length > 0 && (
            <div className="mt-6 space-y-3">
              {reactions.map((reaction) => {
                const meta = REACTION_META[reaction.reactionType];
                const Icon = meta?.icon ?? Heart;
                return (
                  <div
                    key={`${reaction.reactorName}-${reaction.reactionType}`}
                    className="bg-sage-pale/60 border border-sage-light/50 rounded-xl p-4"
                  >
                    <p className="flex items-center gap-2 font-body text-sm text-sage-dark">
                      <Icon size={15} />
                      {reaction.reactorName} responded: {meta?.label ?? "…"}
                    </p>
                    {reaction.replyText && (
                      <p className="font-body text-sm text-muted leading-relaxed mt-2">
                        &ldquo;{reaction.replyText}&rdquo;
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* The questions, in their own titled box when the therapists give them a
   heading such as "Questions For You"; otherwise just the questions. */
function QuestionsBox({ title, className = "", children }: { title?: string; className?: string; children: ReactNode }) {
  if (!title?.trim()) return <div className={className}>{children}</div>;
  return (
    <div className={`rounded-xl border border-sage-light/60 bg-sage-pale/40 p-5 sm:p-7 ${className.includes("mb-8") ? "mb-8" : ""}`}>
      <p className="flex items-center gap-3 font-body text-xs text-sage-dark uppercase tracking-[0.25em] mb-5">
        <span className="w-8 h-0.5 bg-sage inline-block" aria-hidden="true" />
        {title.trim()}
      </p>
      <div className={className.replace(/\bmb-8\b/, "")}>{children}</div>
    </div>
  );
}
