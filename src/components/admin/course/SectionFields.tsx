"use client";

import { createContext, useContext, useId, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2, Users, X } from "lucide-react";
import { countSavedAnswers } from "@/app/actions/courseEditor";
import { COURSE_ICONS, courseIcon } from "@/components/course/blocks/courseIcons";
import { inputClass, labelClass } from "./formStyles";
import { SECTION_SPECS, journalToPaired, type ExerciseChoice, type FieldSpec, type Photo } from "./sectionSchemas";

/* Renders a lesson section as plain labelled boxes, from the descriptions in
   sectionSchemas.ts. Every change produces a new copy of the section, with
   any keys the form does not show (ids, playback ids) carried across. */

type Obj = Record<string, unknown>;

/** The course's written reflections, for "Which earlier reflection it opens". */
export const ExerciseChoicesContext = createContext<ExerciseChoice[]>([]);

const ICON_NAMES = Object.keys(COURSE_ICONS).sort();
const iconLabel = (name: string) => {
  const words = name.replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const smallButton =
  "w-10 h-10 inline-flex items-center justify-center rounded-full text-muted hover:text-sage-dark disabled:opacity-30 transition-colors duration-200";
const addButton =
  "inline-flex items-center gap-2 min-h-[44px] font-body text-sm text-sage-dark border border-dashed border-sage-light rounded-full px-5 py-2.5 hover:border-sage hover:bg-sage-pale/60 transition-colors duration-200";

export function SectionForm({
  value,
  onChange,
  photos,
}: {
  value: Obj;
  onChange: (next: Obj) => void;
  photos: Photo[];
}) {
  const spec = SECTION_SPECS[String(value.kind)];
  if (!spec) {
    return (
      <p className="font-body text-sm text-muted">
        This kind of section cannot be edited here yet. Ask for a change in plain English above instead.
      </p>
    );
  }
  return <Fields fields={spec.fields} value={value} onChange={onChange} root={value} photos={photos} />;
}

function Fields({
  fields,
  value,
  onChange,
  root,
  photos,
}: {
  fields: FieldSpec[];
  value: Obj;
  onChange: (next: Obj) => void;
  root: Obj;
  photos: Photo[];
}) {
  const set = (key: string, v: unknown) => {
    const next = { ...value };
    if (v === undefined) delete next[key];
    else next[key] = v;
    /* A hint added to a question that never had one goes in its own Hint
       box; existing plain hints keep their look until it is changed. */
    if (key === "hint" && v && !value.hint && !("hintBox" in value) && fields.some((f) => f.key === "hintBox")) {
      next.hintBox = true;
    }
    onChange(next);
  };
  return (
    <div className="space-y-5">
      {fields
        .filter((f) => !f.showIf || f.showIf(value))
        .map((f) =>
          f.type === "questionsWithHints" ? (
            <QuestionsWithHints key={f.key} spec={f} value={value} onChange={onChange} />
          ) : f.type === "addTogether" ? (
            <AddTogether key={f.key} value={value} onChange={onChange} />
          ) : (
            <Field key={f.key} spec={f} value={value[f.key]} onChange={(v) => set(f.key, v)} root={root} photos={photos} />
          )
        )}
    </div>
  );
}

function Label({ htmlFor, text, required }: { htmlFor?: string; text: string; required?: boolean }) {
  return (
    <label htmlFor={htmlFor} className={labelClass}>
      {text}
      {required && <span className="text-sage-dark"> *</span>}
    </label>
  );
}

function Hint({ text }: { text?: string }) {
  return text ? <p className="font-body text-xs text-muted mt-1.5 leading-relaxed">{text}</p> : null;
}

/** A text box that grows as you type, so every line stays in view. */
export function GrowingArea({
  id,
  value,
  onChange,
  rows = 3,
  placeholder,
  autoFocus,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  /* Roughly how many lines the text fills at this width, plus one spare. */
  const lines = value.split("\n").reduce((n, line) => n + Math.max(1, Math.ceil(line.length / 70)), 0) + 1;
  return (
    <textarea
      id={id}
      value={value}
      placeholder={placeholder}
      autoFocus={autoFocus}
      onChange={(e) => onChange(e.target.value)}
      rows={Math.min(30, Math.max(rows, lines))}
      className={`${inputClass} text-base leading-relaxed resize-y`}
    />
  );
}

function Field({
  spec,
  value,
  onChange,
  root,
  photos,
}: {
  spec: FieldSpec;
  value: unknown;
  onChange: (v: unknown) => void;
  root: Obj;
  photos: Photo[];
}) {
  const id = useId();
  const [added, setAdded] = useState(false);
  /* An empty optional box is left out altogether, so the site falls back to
     its default rather than showing an empty line. */
  const text = (v: string) => onChange(v === "" && !("required" in spec && spec.required) ? undefined : v);

  /* An optional box with nothing in it shows as an "Add a …" button. */
  if ((spec.type === "text" || spec.type === "area") && spec.addLabel) {
    const empty = typeof value !== "string" || value === "";
    if (empty && !added) {
      return (
        <div>
          <button
            type="button"
            onClick={() => {
              setAdded(true);
              if (spec.startWith) onChange(spec.startWith);
            }}
            className={addButton}
          >
            <Plus size={16} />
            {spec.addLabel}
          </button>
        </div>
      );
    }
    const removeBox = () => {
      setAdded(false);
      onChange(undefined);
    };
    return (
      <div className="rounded-xl border border-sage-light/60 bg-sage-pale/40 p-4">
        <div className="flex items-start justify-between gap-2">
          <Label htmlFor={id} text={spec.label} />
          <button
            type="button"
            onClick={removeBox}
            className="inline-flex items-center gap-1.5 min-h-[44px] -mt-3 font-body text-sm text-muted hover:text-red-600 px-2 shrink-0"
          >
            <X size={15} />
            Remove Box
          </button>
        </div>
        {spec.type === "text" ? (
          <input
            id={id}
            value={typeof value === "string" ? value : ""}
            onChange={(e) => text(e.target.value)}
            className={`${inputClass} text-base`}
            autoFocus={added}
          />
        ) : (
          <GrowingArea id={id} value={typeof value === "string" ? value : ""} onChange={text} rows={spec.rows} autoFocus={added} />
        )}
        <Hint text={spec.hint} />
      </div>
    );
  }

  switch (spec.type) {
    case "check":
      return (
        <div>
          <label htmlFor={id} className="flex items-start gap-3 min-h-[44px] cursor-pointer">
            <input
              id={id}
              type="checkbox"
              checked={value === true}
              onChange={(e) => onChange(e.target.checked ? true : undefined)}
              className="mt-1 w-5 h-5 accent-sage-dark shrink-0"
            />
            <span className="font-body text-sm text-charcoal">{spec.label}</span>
          </label>
          <Hint text={spec.hint} />
        </div>
      );

    case "addTogether":
      return null; // drawn by Fields, which can replace the whole section

    case "text":
      return (
        <div>
          <Label htmlFor={id} text={spec.label} required={spec.required} />
          <input
            id={id}
            value={typeof value === "string" ? value : ""}
            placeholder={spec.placeholder}
            onChange={(e) => text(e.target.value)}
            className={`${inputClass} text-base`}
          />
          <Hint text={spec.hint} />
        </div>
      );

    case "area":
      return (
        <div>
          <Label htmlFor={id} text={spec.label} required={spec.required} />
          <GrowingArea
            id={id}
            value={typeof value === "string" ? value : ""}
            onChange={text}
            rows={spec.rows}
            placeholder={spec.placeholder}
          />
          <Hint text={spec.hint} />
        </div>
      );

    case "select":
    case "dynamicSelect": {
      const options = spec.type === "select" ? spec.options : spec.choices(root);
      const current = value === undefined || value === null ? "" : String(value);
      const known = options.some((o) => o.value === current);
      return (
        <div>
          <Label htmlFor={id} text={spec.label} />
          <select
            id={id}
            value={current}
            onChange={(e) => {
              const v = e.target.value;
              if (v === "") onChange(spec.type === "dynamicSelect" ? "" : undefined);
              else onChange(spec.type === "select" && spec.numeric ? Number(v) : v);
            }}
            className={`${inputClass} text-base`}
          >
            {spec.type === "dynamicSelect" && <option value="">Choose…</option>}
            {!known && current !== "" && <option value={current}>{current}</option>}
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <Hint text={spec.hint} />
        </div>
      );
    }

    case "exercise":
      return <ExercisePicker id={id} spec={spec} value={value} onChange={onChange} />;

    case "icon": {
      const current = typeof value === "string" ? value : "";
      const Icon = courseIcon(current || undefined);
      return (
        <div>
          <Label htmlFor={id} text={spec.label} required={spec.required} />
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-sage-pale text-sage-dark shrink-0" aria-hidden="true">
              {current || spec.required ? <Icon size={20} /> : null}
            </span>
            <select
              id={id}
              value={current}
              onChange={(e) => onChange(e.target.value || (spec.required ? "leaf" : undefined))}
              className={`${inputClass} text-base`}
            >
              {!spec.required && <option value="">No icon</option>}
              {ICON_NAMES.map((name) => (
                <option key={name} value={name}>
                  {iconLabel(name)}
                </option>
              ))}
            </select>
          </div>
        </div>
      );
    }

    case "questionsWithHints":
      return null; // drawn by Fields, which can edit two keys at once
    case "photo": {
      const current = typeof value === "string" ? value : "";
      const choices = photos.some((p) => p.src === current) || !current ? photos : [{ src: current, label: current }, ...photos];
      return (
        <div>
          <Label htmlFor={id} text={spec.label} required />
          <div className="flex items-start gap-4">
            {current && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={current} alt="" className="w-24 h-24 object-cover rounded-xl border border-grey-light shrink-0" />
            )}
            <select id={id} value={current} onChange={(e) => onChange(e.target.value)} className={`${inputClass} text-base`}>
              {choices.map((p) => (
                <option key={p.src} value={p.src}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      );
    }

    case "lines": {
      const items = Array.isArray(value) ? value.map((v) => (typeof v === "string" ? v : "")) : [];
      const setItems = (next: string[]) => onChange(next);
      return (
        <fieldset>
          <legend className={labelClass}>
            {spec.label}
            {spec.required && <span className="text-sage-dark"> *</span>}
          </legend>
          <ol className="space-y-3">
            {items.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="font-body text-sm text-muted w-6 pt-3 text-right shrink-0">{i + 1}.</span>
                <div className="flex-1 min-w-0">
                  <GrowingArea
                    value={item}
                    rows={1}
                    onChange={(v) => setItems(items.map((x, j) => (j === i ? v : x)))}
                  />
                </div>
                <MoveButtons
                  index={i}
                  count={items.length}
                  noun={spec.itemLabel.toLowerCase()}
                  onMove={(dir) => setItems(swap(items, i, dir))}
                  onRemove={() => setItems(items.filter((_, j) => j !== i))}
                />
              </li>
            ))}
          </ol>
          <button type="button" onClick={() => setItems([...items, ""])} className={`${addButton} mt-3`}>
            <Plus size={16} />
            {withArticle(spec.itemLabel)}
          </button>
          <Hint text={spec.hint} />
        </fieldset>
      );
    }

    case "list": {
      const items = Array.isArray(value) ? (value as unknown[]).map((v) => (v && typeof v === "object" ? (v as Obj) : {})) : [];
      const setItems = (next: Obj[]) => onChange(next);
      return (
        <fieldset>
          <legend className={labelClass}>{spec.label}</legend>
          <Hint text={spec.hint} />
          <ol className="space-y-4 mt-2">
            {items.map((item, i) => (
              <li key={i} className="rounded-xl border border-grey-light bg-cream/50 p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <p className="font-body text-sm font-medium text-charcoal">
                    {spec.itemLabel} {i + 1}
                  </p>
                  {!spec.fixed && (
                    <MoveButtons
                      index={i}
                      count={items.length}
                      noun={spec.itemLabel.toLowerCase()}
                      onMove={(dir) => setItems(swap(items, i, dir))}
                      onRemove={() => setItems(items.filter((_, j) => j !== i))}
                    />
                  )}
                </div>
                <Fields
                  fields={spec.fields}
                  value={item}
                  onChange={(next) => setItems(items.map((x, j) => (j === i ? next : x)))}
                  root={root}
                  photos={photos}
                />
              </li>
            ))}
          </ol>
          {!spec.fixed && (
            <button type="button" onClick={() => setItems([...items, spec.newItem()])} className={`${addButton} mt-4`}>
              <Plus size={16} />
              {withArticle(spec.itemLabel)}
            </button>
          )}
        </fieldset>
      );
    }

    case "group": {
      const group = value && typeof value === "object" ? (value as Obj) : null;
      if (!group && spec.optional) {
        return (
          <div>
            <button type="button" onClick={() => onChange(spec.optional!.newValue())} className={addButton}>
              <Plus size={16} />
              {spec.optional.addLabel}
            </button>
            <Hint text={spec.hint} />
          </div>
        );
      }
      return (
        <fieldset className="rounded-xl border border-sage-light/60 bg-sage-pale/50 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <legend className="font-body text-xs text-sage-dark uppercase tracking-widest">{spec.label}</legend>
            {spec.optional && (
              <button
                type="button"
                onClick={() => onChange(undefined)}
                className="inline-flex items-center gap-1.5 min-h-[44px] font-body text-sm text-muted hover:text-red-600 px-2"
              >
                <Trash2 size={15} />
                Remove
              </button>
            )}
          </div>
          <Hint text={spec.hint} />
          <Fields fields={spec.fields} value={group ?? {}} onChange={onChange} root={root} photos={photos} />
        </fieldset>
      );
    }
  }
}

function withArticle(noun: string): string {
  return `Add ${/^[aeiou]/i.test(noun) ? "an" : "a"} ${noun}`;
}

function swap<T>(list: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

function MoveButtons({
  index,
  count,
  noun,
  onMove,
  onRemove,
}: {
  index: number;
  count: number;
  noun: string;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center shrink-0">
      <button type="button" onClick={() => onMove(-1)} disabled={index === 0} aria-label={`Move ${noun} ${index + 1} up`} title="Move up" className={smallButton}>
        <ArrowUp size={16} />
      </button>
      <button type="button" onClick={() => onMove(1)} disabled={index === count - 1} aria-label={`Move ${noun} ${index + 1} down`} title="Move down" className={smallButton}>
        <ArrowDown size={16} />
      </button>
      <button type="button" onClick={onRemove} aria-label={`Remove ${noun} ${index + 1}`} title="Remove" className={`${smallButton} hover:text-red-600`}>
        <Trash2 size={16} />
      </button>
    </div>
  );
}

function ExercisePicker({
  id,
  spec,
  value,
  onChange,
}: {
  id: string;
  spec: Extract<FieldSpec, { type: "exercise" }>;
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  const choices = useContext(ExerciseChoicesContext);
  const current = typeof value === "string" ? value : "";
  const known = choices.some((c) => c.value === current);
  return (
    <div>
      <Label htmlFor={id} text={spec.label} required />
      <select id={id} value={current} onChange={(e) => onChange(e.target.value)} className={`${inputClass} text-base`}>
        <option value="">Choose…</option>
        {!known && current !== "" && <option value={current}>A reflection that is no longer in the course</option>}
        {choices.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </select>
      <Hint text={spec.hint} />
    </div>
  );
}

/* Journal questions with an optional hint box under each. The questions and
   hints are stored as two lists side by side, so moving or removing a
   question takes its hint with it. */
function QuestionsWithHints({
  spec,
  value,
  onChange,
}: {
  spec: Extract<FieldSpec, { type: "questionsWithHints" }>;
  value: Obj;
  onChange: (next: Obj) => void;
}) {
  const prompts = Array.isArray(value[spec.key]) ? (value[spec.key] as unknown[]).map((v) => (typeof v === "string" ? v : "")) : [];
  const hints = Array.isArray(value.hints) ? (value.hints as unknown[]).map((v) => (typeof v === "string" ? v : "")) : [];
  const items = prompts.map((q, i) => ({ q, h: hints[i] ?? "" }));
  const setItems = (next: { q: string; h: string }[]) => {
    const out: Obj = { ...value, [spec.key]: next.map((x) => x.q) };
    if (next.some((x) => x.h.trim())) out.hints = next.map((x) => x.h);
    else delete out.hints;
    onChange(out);
  };
  return (
    <fieldset>
      <legend className={labelClass}>
        {spec.label}
        <span className="text-sage-dark"> *</span>
      </legend>
      <Hint text={spec.hint} />
      <ol className="space-y-4 mt-2">
        {items.map((item, i) => (
          <li key={i} className="rounded-xl border border-grey-light bg-cream/50 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <p className="font-body text-sm font-medium text-charcoal">Question {i + 1}</p>
              <MoveButtons
                index={i}
                count={items.length}
                noun="question"
                onMove={(dir) => setItems(swap(items, i, dir))}
                onRemove={() => setItems(items.filter((_, j) => j !== i))}
              />
            </div>
            <div className="space-y-4">
              <div>
                <p className={labelClass}>Question</p>
                <GrowingArea value={item.q} rows={2} onChange={(v) => setItems(items.map((x, j) => (j === i ? { ...x, q: v } : x)))} />
              </div>
              <Field
                spec={{
                  type: "area",
                  key: "hint",
                  label: "Hint",
                  hint: "Shown in a small green box headed “Hint” under the question. Empty it to take the box away.",
                  rows: 2,
                  addLabel: "Add a Hint Box",
                }}
                value={item.h}
                onChange={(v) => setItems(items.map((x, j) => (j === i ? { ...x, h: typeof v === "string" ? v : "" } : x)))}
                root={value}
                photos={[]}
              />
            </div>
          </li>
        ))}
      </ol>
      <button type="button" onClick={() => setItems([...items, { q: "", h: "" }])} className={`${addButton} mt-4`}>
        <Plus size={16} />
        Add a Question
      </button>
    </fieldset>
  );
}

/* "Add Questions Together" on a journal. A journal cannot hold questions
   answered together, so this turns it into a paired reflection (Questions
   For You, then Questions Together) with the same questions and hints. It
   first checks nobody has saved answers, because journal answers are kept
   by position and would not line up with the new questions. */
function AddTogether({ value, onChange }: { value: Obj; onChange: (next: Obj) => void }) {
  const [step, setStep] = useState<"idle" | "confirm" | "blocked" | "error">("idle");
  const [count, setCount] = useState(0);
  const [pending, start] = useTransition();
  const exerciseId = typeof value.exerciseId === "string" ? value.exerciseId : "";
  const hasLookBack = Array.isArray(value.lookBack) && value.lookBack.length > 0;

  const check = () =>
    start(async () => {
      const n = await countSavedAnswers(exerciseId);
      setCount(n);
      setStep(n === 0 ? "confirm" : n > 0 ? "blocked" : "error");
    });

  return (
    <div className="rounded-xl border border-dashed border-sage-light bg-white p-4 sm:p-5 space-y-3">
      <p className={labelClass}>Questions Together</p>
      <p className="font-body text-sm text-muted leading-relaxed">
        Want partners to answer some questions together after the Questions For You? This adds a Questions Together box
        underneath, with Hint boxes, just like the other paired reflections.
      </p>
      {step === "idle" && (
        <button type="button" onClick={check} disabled={pending} className={addButton}>
          <Users size={16} />
          {pending ? "Checking…" : "Add Questions Together"}
        </button>
      )}
      {step === "confirm" && (
        <div className="rounded-xl bg-sage-pale/60 border border-sage-light/50 px-4 py-3 space-y-3">
          <p className="font-body text-sm text-charcoal leading-relaxed">
            Nobody has saved answers here yet, so it is safe to add. Your questions, hints and final statement stay as
            they are, under Questions For You.
            {hasLookBack && " The buttons back to earlier answers will be taken off, because this kind of reflection does not have them."}{" "}
            Nothing changes for members until you press Save Changes.
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => onChange(journalToPaired(value))} className={addButton}>
              <Plus size={16} />
              Yes, Add Questions Together
            </button>
            <button type="button" onClick={() => setStep("idle")} className="min-h-[44px] font-body text-sm text-muted px-3">
              Cancel
            </button>
          </div>
        </div>
      )}
      {step === "blocked" && (
        <p className="font-body text-sm text-charcoal leading-relaxed rounded-xl bg-sage-pale/60 border border-sage-light/50 px-4 py-3">
          {count === 1 ? "One member has" : `${count} members have`} already saved answers here, and changing it now would
          lose them. Instead, add a new “Paired reflection” section underneath this one (Add a Section, at the bottom) and put
          the Questions Together there.
        </p>
      )}
      {step === "error" && (
        <p className="font-body text-sm text-charcoal leading-relaxed">
          We could not check for saved answers just now. Please try again in a moment.
        </p>
      )}
    </div>
  );
}
