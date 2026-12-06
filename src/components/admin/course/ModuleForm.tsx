"use client";

import { useActionState, useState } from "react";
import { PenLine, Plus } from "lucide-react";
import { saveModule, type EditorFormState } from "@/app/actions/courseEditor";
import { FormError, FormSuccess } from "@/components/auth/FormParts";
import { inputClass, labelClass, primaryButton, secondaryButton } from "./formStyles";

const initialState: EditorFormState = { status: "idle" };

/* Adds a module, or changes a module's title and introduction. Built-in
   modules (the ones written in code) keep their number, so the course order
   cannot change by accident; saving stores the new wording in the editor,
   which replaces the built-in wording for members. */
export default function ModuleForm({
  module,
  nextNumber,
  builtIn = false,
}: {
  module?: { id: string; number: number; title: string; lede: string; essence: string };
  nextNumber: number;
  /** A module written in code: its number is fixed, and the form starts closed. */
  builtIn?: boolean;
}) {
  const [openForm, setOpenForm] = useState(Boolean(module) && !builtIn);
  const [state, formAction, pending] = useActionState(saveModule, initialState);

  if (!openForm) {
    return module ? (
      <button type="button" onClick={() => setOpenForm(true)} className={secondaryButton}>
        <PenLine size={16} />
        Edit Title and Introduction
      </button>
    ) : (
      <button type="button" onClick={() => setOpenForm(true)} className={secondaryButton}>
        <Plus size={16} />
        Add a Module
      </button>
    );
  }

  const idFor = (name: string) => `module-${module?.id ?? "new"}-${name}`;

  return (
    <form action={formAction} className="bg-white rounded-2xl border border-grey-light shadow-sm p-6 space-y-5">
      {module && <input type="hidden" name="moduleId" value={module.id} />}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        {builtIn ? (
          <input type="hidden" name="number" value={module?.number ?? nextNumber} />
        ) : (
          <div>
            <label htmlFor={idFor("number")} className={labelClass}>Number</label>
            <input id={idFor("number")} name="number" type="number" min={0} defaultValue={module?.number ?? nextNumber} className={inputClass} required />
          </div>
        )}
        <div className={builtIn ? "sm:col-span-4" : "sm:col-span-3"}>
          <label htmlFor={idFor("title")} className={labelClass}>
            Title<span className="text-sage-dark"> *</span>
          </label>
          <input id={idFor("title")} name="title" defaultValue={module?.title ?? ""} className={inputClass} required placeholder="e.g. Communication" />
        </div>
      </div>
      <div>
        <label htmlFor={idFor("lede")} className={labelClass}>Introduction</label>
        <textarea
          id={idFor("lede")}
          name="lede"
          rows={module?.lede ? Math.min(12, module.lede.split("\n").length + 3) : 3}
          defaultValue={module?.lede ?? ""}
          className={`${inputClass} text-base leading-relaxed resize-y`}
        />
        <p className="font-body text-xs text-muted leading-relaxed mt-1.5">
          Shown on the programme page under the module title, and on the “Up Next” card at the end of the
          module before. Press Enter for a new line. Leave an empty line between paragraphs.
        </p>
      </div>
      <div>
        <label htmlFor={idFor("essence")} className={labelClass}>One-line essence (optional)</label>
        <input id={idFor("essence")} name="essence" defaultValue={module?.essence ?? ""} className={inputClass} />
      </div>
      {state.status === "error" && <FormError message={state.message} />}
      {state.status === "success" && <FormSuccess message={state.message} />}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Saving…" : module ? "Save Module" : "Add Module"}
        </button>
        {(!module || builtIn) && (
          <button type="button" onClick={() => setOpenForm(false)} className={secondaryButton}>
            {builtIn ? "Close" : "Cancel"}
          </button>
        )}
      </div>
    </form>
  );
}
