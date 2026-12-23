"use client";

import { startTransition, useActionState, useEffect, useId, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from "lucide-react";
import { saveJourneyWording, type JourneyCopyFormState } from "@/app/actions/journeyCopy";
import { FormError, FormSuccess } from "@/components/auth/FormParts";
import { inputClass, labelClass, primaryButton, secondaryButton } from "@/components/admin/course/formStyles";
import { looksTitleCase } from "@/lib/app/sentenceCase";
import {
  JOURNEY_FIELD_GROUPS,
  JOURNEY_ORIGINAL_COPY,
  JOURNEY_TOPIC_LIMITS,
  type JourneyCopy,
  type JourneyFieldGroup,
  type JourneyTopicPrompts,
} from "@/lib/content/journey";

/* Admin, Journal: every heading, blurb, button and prompt in the members'
   journal, in plain boxes laid out in the order they appear on the page. */

const initialState: JourneyCopyFormState = { status: "idle" };

const iconButton =
  "inline-flex items-center justify-center w-11 h-11 rounded-full text-sage-dark hover:bg-sage-pale transition-colors duration-200 shrink-0 disabled:opacity-30 disabled:hover:bg-transparent";
const quietButton =
  "inline-flex items-center gap-1.5 min-h-[44px] font-body text-sm text-sage-dark hover:text-charcoal transition-colors duration-200";
const cardClass = "bg-white rounded-2xl border border-grey-light shadow-sm p-6 md:p-8";

/** The same list with one item moved up (-1) or down (1). */
function moved<T>(list: T[], index: number, by: -1 | 1): T[] {
  const next = [...list];
  [next[index], next[index + by]] = [next[index + by], next[index]];
  return next;
}

function TextBox({
  label,
  value,
  original,
  max,
  paragraph = false,
  heading = false,
  help,
  note,
  onChange,
}: {
  label: string;
  value: string;
  original: string;
  max: number;
  paragraph?: boolean;
  /** Headings and buttons get the sentence case reminder. */
  heading?: boolean;
  help?: string;
  note?: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const shared = {
    id,
    value,
    maxLength: max,
    "aria-describedby": `${id}-help`,
    className: `${inputClass} text-base leading-relaxed`,
  };
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {paragraph ? (
        <textarea
          {...shared}
          rows={Math.min(8, Math.ceil(value.length / 75) + value.split("\n").length)}
          onChange={(e) => onChange(e.target.value)}
          className={`${shared.className} resize-y`}
        />
      ) : (
        <input {...shared} type="text" onChange={(e) => onChange(e.target.value)} />
      )}
      <div id={`${id}-help`} className="font-body text-sm text-muted leading-relaxed mt-1.5 space-y-1">
        {help && <p>{help}</p>}
        {note && <p>{note}</p>}
        {value.length > max * 0.9 && (
          <p>
            {value.length} of {max} characters used.
          </p>
        )}
        {heading && looksTitleCase(value) && (
          <p className="text-sage-dark">
            Our style is sentence case: a capital for the first word and names only.
          </p>
        )}
      </div>
      {value !== original && (
        <button type="button" onClick={() => onChange(original)} className={quietButton}>
          <RotateCcw size={14} aria-hidden />
          Use the original wording
          <span className="sr-only"> for {label}</span>
        </button>
      )}
    </div>
  );
}

function TopicEditor({
  topic,
  position,
  count,
  onChange,
  onMove,
}: {
  topic: JourneyTopicPrompts;
  position: number;
  count: number;
  onChange: (topic: JourneyTopicPrompts) => void;
  onMove: (by: -1 | 1) => void;
}) {
  const original = JOURNEY_ORIGINAL_COPY.topics.find((t) => t.id === topic.id)!;
  const name = topic.label || original.label;
  const setPrompts = (prompts: string[]) => onChange({ ...topic, prompts });

  return (
    <li className="bg-cream rounded-xl border border-grey-light p-5 md:p-6">
      <div className="flex items-center justify-between gap-4 mb-5">
        <h3 className="font-body text-xl font-medium text-charcoal">
          {position + 1}. {name}
        </h3>
        <div className="flex">
          <button type="button" className={iconButton} disabled={position === 0} onClick={() => onMove(-1)} aria-label={`Move the ${name} theme earlier`}>
            <ArrowUp size={18} />
          </button>
          <button type="button" className={iconButton} disabled={position === count - 1} onClick={() => onMove(1)} aria-label={`Move the ${name} theme later`}>
            <ArrowDown size={18} />
          </button>
        </div>
      </div>
      <div className="space-y-5">
        <TextBox
          label="Button name"
          heading
          value={topic.label}
          original={original.label}
          max={JOURNEY_TOPIC_LIMITS.label}
          help="Also shown on entries written to this theme."
          onChange={(label) => onChange({ ...topic, label })}
        />
        <TextBox
          label="Blurb under the button"
          paragraph
          value={topic.detail}
          original={original.detail}
          max={JOURNEY_TOPIC_LIMITS.detail}
          onChange={(detail) => onChange({ ...topic, detail })}
        />
        <fieldset>
          <legend className={labelClass}>Prompts</legend>
          <ul className="space-y-3">
            {topic.prompts.map((prompt, i) => (
              <li key={i} className="flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-2">
                <textarea
                  aria-label={`${name}, prompt ${i + 1}`}
                  rows={2}
                  value={prompt}
                  maxLength={JOURNEY_TOPIC_LIMITS.prompt}
                  onChange={(e) => setPrompts(topic.prompts.map((p, n) => (n === i ? e.target.value : p)))}
                  className={`${inputClass} text-base leading-relaxed resize-y`}
                />
                <div className="flex self-end sm:self-center">
                  <button type="button" className={iconButton} disabled={i === 0} onClick={() => setPrompts(moved(topic.prompts, i, -1))} aria-label={`Move prompt ${i + 1} up`}>
                    <ArrowUp size={16} />
                  </button>
                  <button type="button" className={iconButton} disabled={i === topic.prompts.length - 1} onClick={() => setPrompts(moved(topic.prompts, i, 1))} aria-label={`Move prompt ${i + 1} down`}>
                    <ArrowDown size={16} />
                  </button>
                  <button type="button" className={iconButton} disabled={topic.prompts.length === 1} onClick={() => setPrompts(topic.prompts.filter((_, n) => n !== i))} aria-label={`Remove prompt ${i + 1}`}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mt-3">
            {topic.prompts.length < JOURNEY_TOPIC_LIMITS.prompts && (
              <button type="button" className={secondaryButton} onClick={() => setPrompts([...topic.prompts, ""])}>
                <Plus size={16} aria-hidden />
                Add a prompt
              </button>
            )}
            {JSON.stringify(topic.prompts) !== JSON.stringify(original.prompts) && (
              <button type="button" className={quietButton} onClick={() => setPrompts(original.prompts)}>
                <RotateCcw size={14} aria-hidden />
                Use the original prompts
              </button>
            )}
          </div>
        </fieldset>
      </div>
    </li>
  );
}

export default function JourneyCopyForm({ initial, version }: { initial: JourneyCopy; version: string }) {
  const [copy, setCopy] = useState(initial);
  const [submitted, setSubmitted] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [state, formAction, pending] = useActionState(saveJourneyWording, { ...initialState, version });
  const dirty = JSON.stringify(copy) !== JSON.stringify(saved);

  // What was sent is now the saved wording.
  useEffect(() => {
    if (state.status === "success") setSaved(submitted);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  // Leaving with unsaved wording asks first.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const data = new FormData();
    data.set("copy", JSON.stringify(copy));
    data.set("version", state.version ?? version);
    setSubmitted(copy);
    startTransition(() => formAction(data));
  }

  const group = (id: string) => JOURNEY_FIELD_GROUPS.find((g) => g.id === id)!;
  const card = (g: JourneyFieldGroup) => (
    <section key={g.id} className={cardClass}>
      <h2 className="font-heading text-3xl font-light text-charcoal mb-1">{g.title}</h2>
      <p className="font-body text-base text-muted leading-relaxed mb-6">{g.intro}</p>
      <div className="space-y-6">
        {g.fields.map((f) => (
          <TextBox
            key={f.key}
            label={f.label}
            value={copy[f.key]}
            original={JOURNEY_ORIGINAL_COPY[f.key]}
            max={f.max}
            paragraph={f.paragraph}
            heading={!f.paragraph}
            help={f.help}
            note={f.where === "website" ? "Website only." : undefined}
            onChange={(value) => setCopy((c) => ({ ...c, [f.key]: value }))}
          />
        ))}
      </div>
    </section>
  );

  return (
    <form onSubmit={submit} className="space-y-8">
      {card(group("top"))}
      {card(group("new"))}

      <section className={cardClass}>
        <h2 className="font-heading text-3xl font-light text-charcoal mb-1">Prompts</h2>
        <p className="font-body text-base text-muted leading-relaxed mb-6">
          The three themes members can choose from, in the order shown here. Changing a prompt does not change
          entries already written to it.
        </p>
        <ol className="space-y-5">
          {copy.topics.map((topic, i) => (
            <TopicEditor
              key={topic.id}
              topic={topic}
              position={i}
              count={copy.topics.length}
              onChange={(next) => setCopy((c) => ({ ...c, topics: c.topics.map((t) => (t.id === next.id ? next : t)) }))}
              onMove={(by) => setCopy((c) => ({ ...c, topics: moved(c.topics, i, by) }))}
            />
          ))}
        </ol>
      </section>

      {card(group("entries"))}
      {card(group("lessons"))}
      {card(group("nudge"))}

      <div className="sticky bottom-4 z-10 bg-white rounded-2xl border border-grey-light shadow-sm p-4 space-y-3">
        <div role="status" className="empty:hidden">
          <FormError message={state.status === "error" ? state.message : undefined} />
          <FormSuccess message={state.status === "success" && !dirty ? state.message : undefined} />
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" disabled={pending || !dirty} className={primaryButton}>
            {pending ? "Saving…" : "Save and make live"}
          </button>
          <p className="font-body text-sm text-muted">
            {dirty ? "You have changes that are not saved yet." : "Everything is saved."}
          </p>
        </div>
      </div>
    </form>
  );
}
