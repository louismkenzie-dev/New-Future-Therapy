"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, CircleAlert, Clock } from "lucide-react";
import { submitPricingAnswers, type PricingFormState } from "@/app/actions/pricing";
import Honeypot from "@/components/testers/Honeypot";
import { FormErrorBox, FormSuccessPanel } from "@/components/testers/FormStatus";
import { fieldClass, fieldLabel, submitClass } from "@/components/testers/formStyles";
import {
  ALL_PRICING_QUESTIONS,
  PRICING_SECTIONS,
  courseTimeFigures,
  emptyAnswer,
  isAnswered,
  type CourseTime,
  type PricingAnswers,
  type PricingQuestion,
} from "@/lib/pricingQuestions";

const DRAFT_KEY = "nft-pricing-questionnaire-v1";
const REVIEW = PRICING_SECTIONS.length;
const initialState: PricingFormState = { status: "idle" };

const pill =
  "inline-flex items-center gap-2 min-h-[44px] font-body text-sm px-5 py-2 rounded-full border transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-dark";
const pillOff = "bg-cream border-grey-light text-charcoal hover:border-sage-light";
const pillOn = "bg-sage-dark border-sage-dark text-cream";
const ghostBtn =
  "inline-flex items-center gap-2 min-h-[48px] font-body text-sm border border-grey-light bg-white text-charcoal px-6 py-3 rounded-full hover:border-sage-light hover:text-sage-dark transition-colors duration-200";

interface Draft {
  step: number;
  answers: PricingAnswers;
  time: CourseTime;
  name: string;
  email: string;
}

export default function PricingQuestionnaire({ formKey }: { formKey: string }) {
  const [state, formAction, pending] = useActionState(submitPricingAnswers, initialState);
  const [draft, setDraft] = useState<Draft>({
    step: 0,
    answers: {},
    time: { hours: "", minutes: "", lessons: "" },
    name: "",
    email: "",
  });
  const [ready, setReady] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  // Restore a saved draft so the form can be finished later on this device.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null");
      if (saved && typeof saved === "object" && saved.answers) setDraft((d) => ({ ...d, ...saved }));
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    // Only save once the saved draft has been read, so it is never overwritten by the empty start.
    if (!ready) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {}
  }, [draft, ready]);
  useEffect(() => {
    if (state.status === "success") {
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {}
    }
  }, [state.status]);

  const { step, answers, time } = draft;
  const answer = (id: string) => answers[id] ?? emptyAnswer();
  const update = (id: string, fn: (a: ReturnType<typeof emptyAnswer>) => ReturnType<typeof emptyAnswer>) =>
    setDraft((d) => ({ ...d, answers: { ...d.answers, [id]: fn(d.answers[id] ?? emptyAnswer()) } }));
  const goTo = (n: number) => {
    setDraft((d) => ({ ...d, step: n }));
    topRef.current?.scrollIntoView({ block: "start" });
  };

  const done = ALL_PRICING_QUESTIONS.filter((q) => isAnswered(answers[q.id])).length;
  const essentials = ALL_PRICING_QUESTIONS.filter((q) => q.essential);

  if (state.status === "success") {
    return (
      <div className="max-w-3xl mx-auto">
        <FormSuccessPanel title="Thank You" message={state.message} />
      </div>
    );
  }

  return (
    <div ref={topRef} className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-8 lg:gap-12 scroll-mt-28">
      {/* Section rail */}
      <nav aria-label="Sections" className="lg:sticky lg:top-28 self-start flex lg:flex-col gap-2 overflow-x-auto -mx-6 px-6 lg:mx-0 lg:px-0 pb-1">
        {[...PRICING_SECTIONS.map((s) => s.title), "Review and Send"].map((title, i) => {
          const qs = PRICING_SECTIONS[i]?.questions ?? [];
          const full = qs.length > 0 && qs.every((q) => isAnswered(answers[q.id]));
          const current = step === i;
          return (
            <button
              key={title}
              type="button"
              onClick={() => goTo(i)}
              aria-current={current ? "step" : undefined}
              className={`shrink-0 flex items-center gap-3 min-h-[44px] rounded-full lg:rounded-xl px-3 py-2 text-left font-body text-sm transition-colors duration-200 ${
                current ? "bg-white border border-grey-light text-charcoal shadow-sm" : "text-muted hover:bg-sage-pale hover:text-charcoal"
              }`}
            >
              <span
                className={`grid place-items-center w-7 h-7 rounded-full border text-xs shrink-0 ${
                  full ? "bg-sage-dark border-sage-dark text-cream" : "border-sage-light text-sage-dark"
                }`}
              >
                {full ? <Check size={14} /> : i + 1}
              </span>
              <span className="whitespace-nowrap">{title}</span>
              {qs.length > 0 && (
                <span className="ml-auto hidden lg:inline text-xs tabular-nums">
                  {qs.filter((q) => isAnswered(answers[q.id])).length}/{qs.length}
                </span>
              )}
            </button>
          );
        })}
        <p className="hidden lg:block font-body text-xs text-muted mt-4 px-3">
          {done} of {ALL_PRICING_QUESTIONS.length} answered. Your answers are saved on this device until you send them.
        </p>
      </nav>

      <div className="min-w-0">
        {step < REVIEW ? (
          <>
            <h2 className="font-heading text-4xl md:text-5xl font-light text-charcoal">{PRICING_SECTIONS[step].title}</h2>
            <p className="font-body text-muted mt-2 mb-8">{PRICING_SECTIONS[step].intro}</p>
            <div className="space-y-4">
              {PRICING_SECTIONS[step].questions.map((q) => (
                <QuestionCard key={q.id} q={q} a={answer(q.id)} update={(fn) => update(q.id, fn)} />
              ))}
            </div>
            <div className="flex flex-wrap justify-between gap-3 mt-8">
              {step > 0 ? (
                <button type="button" className={ghostBtn} onClick={() => goTo(step - 1)}>
                  <ArrowLeft size={16} /> Back
                </button>
              ) : (
                <span />
              )}
              <button type="button" className={submitClass} onClick={() => goTo(step + 1)}>
                {step === REVIEW - 1 ? "Review and Send" : `Next: ${PRICING_SECTIONS[step + 1].title}`}
                <ArrowRight size={16} />
              </button>
            </div>
          </>
        ) : (
          <form action={formAction} className="relative">
            <Honeypot />
            <input type="hidden" name="key" value={formKey} />
            <input type="hidden" name="payload" value={JSON.stringify({ answers, time })} />
            <h2 className="font-heading text-4xl md:text-5xl font-light text-charcoal">Review and Send</h2>
            <p className="font-body text-muted mt-2 mb-8">
              Check your answers below. You can go back to any section to change them, then send them when you are ready.
            </p>

            <div className="bg-sage-pale border border-sage-light/50 rounded-xl p-5 mb-6">
              <h3 className="font-body font-medium text-charcoal mb-3">The three answers the checkout needs</h3>
              <ul className="space-y-2">
                {essentials.map((q) => {
                  const ok = isAnswered(answers[q.id]);
                  return (
                    <li key={q.id} className={`flex items-center gap-3 font-body text-sm ${ok ? "text-charcoal" : "text-[#8A4B2A]"}`}>
                      {ok ? <Check size={18} className="text-sage-dark shrink-0" /> : <CircleAlert size={18} className="shrink-0" />}
                      {q.title}
                      {!ok && " (not answered yet, and that is fine)"}
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="space-y-4">
              {PRICING_SECTIONS.map((s, i) => (
                <div key={s.id} className="bg-white border border-grey-light rounded-2xl p-6 shadow-sm">
                  <div className="flex items-baseline justify-between gap-4 mb-2">
                    <h3 className="font-heading text-2xl font-light text-charcoal">{s.title}</h3>
                    <button type="button" onClick={() => goTo(i)} className="font-body text-sm text-sage-dark underline underline-offset-4 min-h-[44px]">
                      Change
                    </button>
                  </div>
                  <dl>
                    {s.questions.map((q) => {
                      const a = answers[q.id];
                      const ok = isAnswered(a);
                      const value = ok
                        ? [...a.selected, ...Object.entries(a.fields).filter(([, v]) => v.trim()).map(([k, v]) => `${k}: ${v}`)].join("; ")
                        : "";
                      return (
                        <div key={q.id} className="grid grid-cols-1 sm:grid-cols-[2fr_3fr] gap-1 sm:gap-4 py-3 border-t border-grey-light first:border-t-0">
                          <dt className="font-body text-sm text-muted">{q.title}</dt>
                          <dd className={`font-body text-sm ${ok ? "text-charcoal font-medium" : "text-muted italic"}`}>
                            {ok ? value || "See note" : "Not answered"}
                            {ok && a.note.trim() && <span className="block font-normal text-muted whitespace-pre-wrap mt-1">{a.note}</span>}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
              <div>
                <label htmlFor="pq-name" className={fieldLabel}>
                  Your Name <span className="text-sage-dark">*</span>
                </label>
                <input
                  id="pq-name"
                  name="name"
                  required
                  autoComplete="name"
                  value={draft.name}
                  onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                  className={fieldClass}
                />
              </div>
              <div>
                <label htmlFor="pq-email" className={fieldLabel}>Your Email</label>
                <input
                  id="pq-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={draft.email}
                  onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))}
                  className={fieldClass}
                />
              </div>
            </div>

            {state.status === "error" && (
              <div className="mt-6">
                <FormErrorBox message={state.message} />
              </div>
            )}

            <div className="flex flex-wrap justify-between gap-3 mt-8">
              <button type="button" className={ghostBtn} onClick={() => goTo(REVIEW - 1)}>
                <ArrowLeft size={16} /> Back
              </button>
              <button type="submit" disabled={pending} className={submitClass}>
                {pending ? "Sending..." : "Send My Answers"}
                {!pending && <ArrowRight size={16} />}
              </button>
            </div>
          </form>
        )}

        <CourseTimeBox
          time={time}
          answers={answers}
          onChange={(t) => setDraft((d) => ({ ...d, time: { ...d.time, ...t } }))}
        />
      </div>
    </div>
  );
}

function QuestionCard({
  q,
  a,
  update,
}: {
  q: PricingQuestion;
  a: ReturnType<typeof emptyAnswer>;
  update: (fn: (a: ReturnType<typeof emptyAnswer>) => ReturnType<typeof emptyAnswer>) => void;
}) {
  const answered = isAnswered(a);
  const toggle = (o: string) =>
    update((cur) => ({
      ...cur,
      selected: q.multi
        ? cur.selected.includes(o)
          ? cur.selected.filter((x) => x !== o)
          : [...cur.selected, o]
        : cur.selected[0] === o
          ? []
          : [o],
    }));

  return (
    <div className={`bg-white border rounded-2xl p-6 shadow-sm transition-colors duration-300 ${answered ? "border-sage-light" : "border-grey-light"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-body text-xl font-medium text-charcoal">{q.title}</h3>
        <div className="flex gap-2">
          {q.essential && (
            <span className="font-body text-xs font-medium text-sage-dark bg-sage-pale border border-sage-light/50 rounded-full px-3 py-1">Needed for checkout</span>
          )}
          {q.multi && (
            <span className="font-body text-xs font-medium text-sage-dark bg-sage-pale border border-sage-light/50 rounded-full px-3 py-1">Choose any</span>
          )}
        </div>
      </div>
      {q.hint && <p className="font-body text-sm text-muted mt-2">{q.hint}</p>}

      {q.options && (
        <div className="flex flex-wrap gap-2 mt-4">
          {q.options.map((o) => {
            const on = a.selected.includes(o);
            return (
              <button key={o} type="button" aria-pressed={on} onClick={() => toggle(o)} className={`${pill} ${on ? pillOn : pillOff}`}>
                {on && <Check size={16} />}
                {o}
              </button>
            );
          })}
        </div>
      )}

      {q.fields && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
          {q.fields.map((f, i) => (
            <div key={f}>
              <label htmlFor={`${q.id}-f${i}`} className={fieldLabel}>{f}</label>
              <input
                id={`${q.id}-f${i}`}
                value={a.fields[f] ?? ""}
                onChange={(e) => update((cur) => ({ ...cur, fields: { ...cur.fields, [f]: e.target.value } }))}
                className={fieldClass}
                autoComplete="off"
              />
            </div>
          ))}
        </div>
      )}

      <label htmlFor={`${q.id}-note`} className="sr-only">Note for: {q.title}</label>
      <textarea
        id={`${q.id}-note`}
        rows={2}
        placeholder="Add a note (optional)"
        value={a.note}
        onChange={(e) => update((cur) => ({ ...cur, note: e.target.value }))}
        className={`${fieldClass} mt-4 resize-y`}
      />
    </div>
  );
}

function CourseTimeBox({
  time,
  answers,
  onChange,
}: {
  time: CourseTime;
  answers: PricingAnswers;
  onChange: (t: Partial<CourseTime>) => void;
}) {
  const t = courseTimeFigures(time, answers);
  const inputs: { key: keyof CourseTime; label: string }[] = [
    { key: "hours", label: "Hours" },
    { key: "minutes", label: "Minutes" },
    { key: "lessons", label: "Lessons" },
  ];
  return (
    <section aria-labelledby="course-time" className="mt-12 bg-sage-dark text-cream rounded-2xl p-6 md:p-8">
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] gap-6 items-center">
        <div>
          <h2 id="course-time" className="flex items-center gap-3 font-heading text-3xl font-light">
            <Clock size={24} className="text-sage-light" /> Total Course Time
          </h2>
          <p className="font-body text-sm text-sage-light mt-2">Roughly how long the whole programme takes to watch and work through.</p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {inputs.map(({ key, label }) => (
            <div key={key}>
              <label htmlFor={`time-${key}`} className="block font-body text-xs uppercase tracking-widest text-sage-light mb-2">{label}</label>
              <input
                id={`time-${key}`}
                inputMode="numeric"
                value={time[key]}
                onChange={(e) => onChange({ [key]: e.target.value })}
                className="w-full min-h-[48px] font-body text-base text-charcoal bg-white rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-sage-light"
              />
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-x-8 gap-y-3 border-t border-cream/20 mt-6 pt-5 font-body text-sm">
        {t.total ? (
          <>
            <span>
              <strong className="font-heading text-3xl font-light mr-2 whitespace-nowrap">{t.total}</strong>in total
            </span>
            {t.perLesson && (
              <span>
                <strong className="font-heading text-3xl font-light mr-2 whitespace-nowrap">{t.perLesson}</strong>per lesson
              </span>
            )}
            {t.perHour && (
              <span>
                <strong className="font-heading text-3xl font-light mr-2 whitespace-nowrap">{t.perHour}</strong>per hour of content
              </span>
            )}
          </>
        ) : (
          <span className="text-sage-light">
            No time entered yet. Add an exact price in Course Price to see the price per hour.
          </span>
        )}
      </div>
    </section>
  );
}
