"use client";

import { useActionState, useEffect, useState } from "react";
import { Pencil, Smartphone, Trash2 } from "lucide-react";
import { editJourneyEntry, removeJourneyEntry, type JourneyFormState } from "@/app/actions/journey";
import { FormError } from "@/components/auth/FormParts";
import { JOURNEY_MAX_CHARS } from "@/lib/content/journey";

/* One Our Journey entry: read, edit or delete it. Reflections on an entry
   runs privately on Apple's on-device model, so it lives in the app; the
   website says so on every entry instead. */

const initialState: JourneyFormState = { status: "idle" };

export interface JourneyEntryView {
  id: string;
  topicLabel: string;
  prompt: string | null;
  text: string;
  date: string;
}

export default function JourneyEntryCard({ entry }: { entry: JourneyEntryView }) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState(editJourneyEntry, initialState);

  useEffect(() => {
    if (state.status === "success") setEditing(false);
  }, [state.savedAt, state.status]);

  return (
    <article className="bg-white rounded-2xl border border-grey-light shadow-sm p-6 md:p-7">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-3">
        <span className="font-body text-xs text-sage-dark uppercase tracking-[0.2em]">{entry.topicLabel}</span>
        <span className="font-body text-xs text-muted">{entry.date}</span>
      </div>
      {entry.prompt && (
        <p className="font-heading italic text-xl text-charcoal leading-snug mb-3">{entry.prompt}</p>
      )}

      {editing ? (
        <form action={action} className="space-y-3">
          <input type="hidden" name="id" value={entry.id} />
          <label htmlFor={`entry-${entry.id}`} className="sr-only">
            Your entry
          </label>
          <textarea
            id={`entry-${entry.id}`}
            name="text"
            rows={7}
            defaultValue={entry.text}
            maxLength={JOURNEY_MAX_CHARS}
            className="w-full font-body text-base text-charcoal bg-white border border-grey-light rounded-lg px-4 py-3 leading-relaxed focus:outline-none focus:border-sage transition-colors duration-200 resize-y"
          />
          <FormError message={state.status === "error" ? state.message : undefined} />
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={pending}
              className="inline-flex items-center min-h-[44px] font-body text-sm bg-sage-dark text-cream px-6 py-2.5 rounded-full hover:bg-charcoal transition-colors duration-200 disabled:opacity-50"
            >
              {pending ? "Saving…" : "Save Changes"}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="inline-flex items-center min-h-[44px] font-body text-sm text-muted px-4 rounded-full hover:text-charcoal transition-colors duration-200"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <p className="font-body text-base text-charcoal leading-relaxed whitespace-pre-wrap">{entry.text}</p>
      )}

      {/* Reflections lives in the app */}
      <div className="mt-5 flex items-start gap-3 bg-sage-pale border border-sage-light/50 rounded-xl px-4 py-3">
        <Smartphone size={18} className="text-sage-dark shrink-0 mt-0.5" />
        <p className="font-body text-sm text-sage-dark leading-relaxed">
          <span className="font-medium">Reflect on this entry in the New Future Therapy app.</span> NewFuture
          Reflections asks gentle questions to help you say more about what you wrote. It runs privately on
          your iPhone, so it is only available in the app.
        </p>
      </div>

      {!editing && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full font-body text-sm text-sage-dark hover:bg-sage-pale transition-colors duration-200"
          >
            <Pencil size={14} />
            Edit
          </button>
          {confirming ? (
            <form action={removeJourneyEntry} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="id" value={entry.id} />
              <span className="font-body text-sm text-charcoal">Delete this entry for good?</span>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full font-body text-sm text-red-700 hover:bg-cream transition-colors duration-200"
              >
                <Trash2 size={14} />
                Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="inline-flex items-center min-h-[44px] px-4 rounded-full font-body text-sm text-muted hover:text-charcoal transition-colors duration-200"
              >
                Keep It
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full font-body text-sm text-muted hover:text-charcoal transition-colors duration-200"
            >
              <Trash2 size={14} />
              Delete
            </button>
          )}
        </div>
      )}
    </article>
  );
}
