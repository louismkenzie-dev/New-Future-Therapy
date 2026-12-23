"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { submitGeneralFeedback } from "@/app/actions/feedback";
import QuestionField from "@/components/feedback/QuestionField";
import { useFeedbackForm } from "@/components/feedback/useFeedbackForm";
import Honeypot from "@/components/testers/Honeypot";
import { FormErrorBox, FormSuccessPanel } from "@/components/testers/FormStatus";
import { fieldClass, fieldLabel, submitClass } from "@/components/testers/formStyles";
import { questionsFor } from "@/lib/feedback/questions";

const link = "text-sage-dark underline underline-offset-2 hover:text-charcoal transition-colors duration-200";

/* Feedback about the website, from anyone. */
export default function SiteFeedbackForm() {
  const { state, pending, onSubmit } = useFeedbackForm(submitGeneralFeedback);

  if (state.status === "success") return <FormSuccessPanel title="Thank you" message={state.message} />;

  return (
    <form method="post" onSubmit={onSubmit} className="space-y-8">
      <Honeypot />
      {questionsFor("general").map((question) => (
        <div key={question.id}>
          {question.id === "comments" && (
            <p className="font-body text-sm text-muted leading-relaxed bg-sage-pale rounded-xl border border-sage-light/50 p-4 mb-6">
              Please do not include details about your health, your relationship or your therapy. This
              form is not monitored for urgent support. If you would like to talk to us, please use our{" "}
              <Link href="/contact" className={link}>contact page</Link>.
            </p>
          )}
          <QuestionField question={question} />
        </div>
      ))}

      <fieldset>
        <legend className="font-body text-base text-charcoal leading-relaxed mb-3">
          Would you like a reply? If so, please leave your name and email.
        </legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="site-feedback-name" className={fieldLabel}>Name</label>
            <input id="site-feedback-name" name="name" autoComplete="name" maxLength={100} className={fieldClass} />
          </div>
          <div>
            <label htmlFor="site-feedback-email" className={fieldLabel}>Email</label>
            <input id="site-feedback-email" name="email" type="email" autoComplete="email" maxLength={254} className={fieldClass} />
          </div>
        </div>
      </fieldset>

      {state.status === "error" && <FormErrorBox message={state.message} />}

      <button type="submit" disabled={pending} className={submitClass}>
        {pending ? "Sending…" : "Send my feedback"}
        {!pending && <ArrowRight size={16} />}
      </button>
      <p className="font-body text-sm text-muted leading-relaxed">
        Your feedback is read by Laura, Esther and the small technical team who run this website. See our{" "}
        <Link href="/privacy-policy" className={link}>privacy and data protection policy</Link>.
      </p>
    </form>
  );
}
