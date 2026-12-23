"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { submitTesterFeedback } from "@/app/actions/feedback";
import QuestionField from "@/components/feedback/QuestionField";
import { useFeedbackForm } from "@/components/feedback/useFeedbackForm";
import { FormErrorBox, FormSuccessPanel } from "@/components/testers/FormStatus";
import { submitClass } from "@/components/testers/formStyles";
import { questionsFor, type FeedbackAnswers } from "@/lib/feedback/questions";

const checkbox = "mt-0.5 w-5 h-5 shrink-0 rounded border-grey-light accent-[#3A5A40]";
const link = "text-sage-dark underline underline-offset-2 hover:text-charcoal transition-colors duration-200";

/* The two tester forms: a short check-in about one module (with `moduleId`)
   and the longer final form (without). */
export default function TesterFeedbackForm({
  moduleId,
  moduleNames,
  answers,
  mayQuote = false,
  sentBefore,
  continueTo,
}: {
  moduleId?: string;
  moduleNames: string[];
  answers: FeedbackAnswers;
  mayQuote?: boolean;
  sentBefore: boolean;
  continueTo: { href: string; label: string };
}) {
  const { state, pending, onSubmit } = useFeedbackForm(submitTesterFeedback);

  if (state.status === "success") {
    return (
      <FormSuccessPanel title="Thank you" message={state.message}>
        <Link href={continueTo.href} className={submitClass}>
          {continueTo.label}
          <ArrowRight size={16} />
        </Link>
      </FormSuccessPanel>
    );
  }

  return (
    <form method="post" onSubmit={onSubmit} className="space-y-10">
      {moduleId && <input type="hidden" name="moduleId" value={moduleId} />}

      <div className="font-body text-sm text-muted leading-relaxed bg-sage-pale rounded-xl border border-sage-light/50 p-5 space-y-2">
        {sentBefore && (
          <p className="text-charcoal font-medium">
            You have already sent this form. Sending it again replaces your earlier answers.
          </p>
        )}
        <p>
          Your partner cannot see your answers. They are read by Laura, Esther and the small technical
          team who run this website. You can skip any question.
        </p>
        <p>
          Feedback is not monitored for urgent support. If you or someone else is in immediate danger,
          please call <a href="tel:999" className={link}>999</a>. You can call Samaritans at any time,
          free, on <a href="tel:116123" className={link}>116 123</a>.
        </p>
      </div>

      {questionsFor(moduleId ? "module" : "final").map((question) => (
        <QuestionField key={question.id} question={question} value={answers[question.id]} moduleNames={moduleNames} />
      ))}

      <div className="space-y-3">
        {!moduleId && (
          <label className="flex items-start gap-3 p-4 rounded-lg border border-grey-light bg-white cursor-pointer">
            <input name="may-quote" type="checkbox" defaultChecked={mayQuote} className={checkbox} />
            <span className="font-body text-sm text-muted leading-relaxed">
              You may quote my feedback anonymously when you talk about the programme.
            </span>
          </label>
        )}
        <label className="flex items-start gap-3 p-4 bg-sage-pale/60 rounded-lg border border-sage-light/50 cursor-pointer">
          <input name="consent" type="checkbox" required className={checkbox} />
          <span className="font-body text-sm text-muted leading-relaxed">
            I agree to NewFuture Therapy keeping my answers to improve the programme, including anything
            sensitive I choose to share, such as details about my health or sex life. I can ask for them
            to be deleted at any time. See the{" "}
            <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" className={link}>
              privacy and data protection policy
            </a>
            . <span className="text-sage-dark">*</span>
          </span>
        </label>
      </div>

      {state.status === "error" && <FormErrorBox message={state.message} />}

      <button type="submit" disabled={pending} className={submitClass}>
        {pending ? "Sending…" : "Send my feedback"}
        {!pending && <ArrowRight size={16} />}
      </button>
    </form>
  );
}
