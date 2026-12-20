"use client";

import { useActionState } from "react";
import Link from "next/link";
import { CalendarHeart } from "lucide-react";
import StatementBox from "@/components/course/exercises/StatementBox";
import {
  saveCheckinResponse,
  type ExerciseFormState,
} from "@/app/actions/exercises";
import {
  inputClass,
  labelClass,
  FormError,
  FormSuccess,
} from "@/components/auth/FormParts";
import { withBold } from "@/components/course/blocks/RichText";

const initialState: ExerciseFormState = { status: "idle" };

interface CheckinField {
  id: string;
  label: string;
  type: "scale" | "text" | "choices";
  options?: string[];
}

interface CheckinExerciseProps {
  courseId: string;
  lessonId: string;
  exerciseId: string;
  title: string;
  intro?: string;
  /** The final statement box at the bottom. */
  statement?: string;
  fields: CheckinField[];
  cadence?: "once" | "weekly" | "monthly";
  saved?: {
    scales: Record<string, number>;
    texts: Record<string, string>;
    choices: Record<string, string[]>;
  };
  /** Earlier answers shown alongside (the Module 10 then-and-now). */
  compare?: {
    label: string;
    scales: Record<string, number>;
  };
  interactive: boolean;
}

export default function CheckinExercise({
  courseId,
  lessonId,
  exerciseId,
  title,
  intro,
  statement,
  fields,
  cadence,
  saved,
  compare,
  interactive,
}: CheckinExerciseProps) {
  const [state, formAction, isPending] = useActionState(
    saveCheckinResponse,
    initialState
  );

  return (
    <div className="bg-white rounded-2xl border border-grey-light shadow-sm p-5 sm:p-5 sm:p-8 md:p-10">
      <div className="flex items-center gap-3 mb-2">
        <CalendarHeart size={18} className="text-sage-dark" />
        <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em]">
          Check-In
          {cadence === "weekly" && " · A weekly practice"}
          {cadence === "monthly" && " · A monthly practice"}
        </p>
      </div>
      <h3 className="font-heading text-2xl font-light text-charcoal mb-3">
        {title}
      </h3>
      {intro && (
        <p className="font-body text-sm text-muted leading-relaxed mb-8 whitespace-pre-line">
          {withBold(intro)}
        </p>
      )}

      {!interactive ? (
        <>
        {/* What the check-in asks, so visitors and the editor preview can
            see the questions and the scale before an account exists. */}
        <ul className="space-y-5 mb-8">
          {fields.map((field) => (
            <li key={field.id} className="border-l-2 border-sage-light pl-4">
              <p className="font-body text-sm text-charcoal leading-relaxed">{field.label}</p>
              {field.type === "scale" && (
                <div className="flex items-center gap-4 mt-2" aria-hidden="true">
                  <span className="font-body text-xs text-muted">Not at all</span>
                  <input type="range" min={1} max={10} defaultValue={5} disabled className="flex-1 accent-(--color-sage-dark)" />
                  <span className="font-body text-xs text-muted">Completely</span>
                </div>
              )}
              {field.type === "text" && <p className="font-body text-xs text-muted mt-1">A written answer</p>}
              {field.type === "choices" && field.options && (
                <p className="font-body text-xs text-muted mt-1">Choose any: {field.options.join(", ")}</p>
              )}
            </li>
          ))}
        </ul>
        <StatementBox text={statement} />
        <div className={statement?.trim() ? "mt-8" : ""}>
        <Link
          href={`/signup?next=${encodeURIComponent(`/learn/${courseId}/${lessonId}`)}`}
          className="inline-flex items-center gap-2 font-body text-sm bg-sage-dark text-cream px-6 py-3 rounded-full hover:bg-charcoal transition-colors duration-200"
        >
          Create an account to begin this check-in
        </Link>
        </div>
        </>
      ) : (
        <form action={formAction} className="space-y-8">
          <input type="hidden" name="courseId" value={courseId} />
          <input type="hidden" name="lessonId" value={lessonId} />
          <input type="hidden" name="exerciseId" value={exerciseId} />

          {fields.map((field) => (
            <div key={field.id}>
              {field.type === "scale" && (
                <div>
                  <label
                    htmlFor={`${exerciseId}-${field.id}`}
                    className={labelClass}
                  >
                    {field.label}
                  </label>
                  <div className="flex items-center gap-4">
                    <span className="font-body text-xs text-grey-mid">
                      Not at all
                    </span>
                    <input
                      id={`${exerciseId}-${field.id}`}
                      type="range"
                      name={`scale-${field.id}`}
                      min={1}
                      max={10}
                      step={1}
                      defaultValue={saved?.scales[field.id] ?? 5}
                      className="flex-1 accent-(--color-sage-dark)"
                    />
                    <span className="font-body text-xs text-grey-mid">
                      Completely
                    </span>
                  </div>
                  {compare && compare.scales[field.id] !== undefined && (
                    <p className="font-body text-xs text-sage-dark mt-2">
                      {compare.label}: {compare.scales[field.id]} out of 10
                    </p>
                  )}
                </div>
              )}

              {field.type === "text" && (
                <div>
                  <label
                    htmlFor={`${exerciseId}-${field.id}`}
                    className={labelClass}
                  >
                    {field.label}
                  </label>
                  <textarea
                    id={`${exerciseId}-${field.id}`}
                    name={`text-${field.id}`}
                    rows={3}
                    defaultValue={saved?.texts[field.id] ?? ""}
                    className={`${inputClass} resize-y min-h-20`}
                  />
                </div>
              )}

              {field.type === "choices" && field.options && (
                <fieldset>
                  <legend className={labelClass}>{field.label}</legend>
                  <div className="flex flex-wrap gap-2">
                    {field.options.map((option) => (
                      <label
                        key={option}
                        className="inline-flex items-center gap-2 font-body text-sm border border-grey-light rounded-full px-4 py-2 cursor-pointer transition-colors duration-200 hover:border-sage-light has-checked:bg-sage-pale has-checked:border-sage has-checked:text-sage-dark"
                      >
                        <input
                          type="checkbox"
                          name={`choices-${field.id}`}
                          value={option}
                          defaultChecked={saved?.choices[field.id]?.includes(
                            option
                          )}
                          className="sr-only"
                        />
                        {option}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
            </div>
          ))}

          <StatementBox text={statement} />

          {state.status === "error" && <FormError message={state.message} />}
          {state.status === "success" && <FormSuccess message={state.message} />}

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-2 font-body text-sm bg-sage-dark text-cream px-6 py-3 rounded-full hover:bg-charcoal transition-colors duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isPending ? "Saving…" : saved ? "Update check-in" : "Save check-in"}
          </button>
        </form>
      )}
    </div>
  );
}
