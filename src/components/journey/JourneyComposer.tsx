"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { PenLine, X } from "lucide-react";
import { saveJourneyEntry, type JourneyFormState } from "@/app/actions/journey";
import { FormError, FormSuccess } from "@/components/auth/FormParts";
import { JOURNEY_MAX_CHARS, type JourneyCopy, type JourneyTopic } from "@/lib/content/journey";

/* Write a new Our Journey entry: choose a prompt about each other, yourself
   or the course, or simply write in your own words. */

const initialState: JourneyFormState = { status: "idle" };

export default function JourneyComposer({
  startPrompt,
  copy,
}: {
  startPrompt?: string | null;
  /** The wording, as edited by the team in Admin, Journal. */
  copy: JourneyCopy;
}) {
  const [state, action, pending] = useActionState(saveJourneyEntry, initialState);
  const [topicIndex, setTopicIndex] = useState(0);
  const [prompt, setPrompt] = useState<{ topic: JourneyTopic; text: string } | null>(
    startPrompt ? { topic: "the_course", text: startPrompt } : null
  );
  const [text, setText] = useState("");
  const textRef = useRef<HTMLTextAreaElement>(null);
  const topic = copy.topics[topicIndex];

  // A saved entry clears the page for the next one.
  useEffect(() => {
    if (state.status === "success") {
      setText("");
      setPrompt(null);
    }
  }, [state.savedAt, state.status]);

  return (
    <div className="bg-white rounded-2xl border border-grey-light shadow-sm p-6 md:p-8">
      <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em] mb-2">{copy.newEyebrow}</p>
      <h2 className="font-heading text-3xl font-light text-charcoal mb-2">{copy.newHeading}</h2>
      <p className="font-body text-base text-muted leading-relaxed whitespace-pre-line mb-6">
        {copy.newIntro}
      </p>

      {/* Prompt topics */}
      <div role="tablist" aria-label="Prompts about" className="flex flex-wrap gap-2 mb-4">
        {copy.topics.map((t, i) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={i === topicIndex}
            onClick={() => setTopicIndex(i)}
            className={`min-h-[44px] px-5 rounded-full font-body text-sm border transition-colors duration-200 ${
              i === topicIndex
                ? "bg-sage-dark text-cream border-sage-dark"
                : "bg-white text-charcoal border-grey-light hover:border-sage-light"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <p className="font-body text-sm text-muted mb-3">{topic.detail}</p>
      <ul className="grid gap-2 mb-6">
        {topic.prompts.map((p) => {
          const chosen = prompt?.text === p;
          return (
            <li key={p}>
              <button
                type="button"
                aria-pressed={chosen}
                onClick={() => {
                  setPrompt(chosen ? null : { topic: topic.id, text: p });
                  textRef.current?.focus();
                }}
                className={`w-full text-left min-h-[44px] px-4 py-3 rounded-xl border font-body text-sm leading-relaxed transition-colors duration-200 ${
                  chosen
                    ? "bg-sage-pale border-sage-light text-sage-dark"
                    : "bg-cream border-grey-light text-charcoal hover:border-sage-light"
                }`}
              >
                {p}
              </button>
            </li>
          );
        })}
      </ul>

      <form action={action} className="space-y-4">
        <input type="hidden" name="topic" value={prompt?.topic ?? "free"} />
        <input type="hidden" name="prompt" value={prompt?.text ?? ""} />
        {prompt && (
          <div className="flex items-start gap-3 bg-sage-pale border border-sage-light/50 rounded-xl px-4 py-3">
            <p className="flex-1 font-heading italic text-xl text-charcoal leading-snug">{prompt.text}</p>
            <button
              type="button"
              onClick={() => setPrompt(null)}
              aria-label="Write without this prompt"
              className="inline-flex items-center justify-center w-11 h-11 -m-2 rounded-full text-sage-dark hover:bg-white transition-colors duration-200 shrink-0"
            >
              <X size={18} />
            </button>
          </div>
        )}
        <label htmlFor="journey-text" className="sr-only">
          Your entry
        </label>
        <textarea
          ref={textRef}
          id="journey-text"
          name="text"
          rows={7}
          value={text}
          maxLength={JOURNEY_MAX_CHARS}
          onChange={(e) => setText(e.target.value)}
          placeholder={copy.placeholder}
          className="w-full font-body text-base text-charcoal bg-white border border-grey-light rounded-lg px-4 py-3 leading-relaxed focus:outline-none focus:border-sage transition-colors duration-200 resize-y placeholder:text-muted/70"
        />
        <FormError message={state.status === "error" ? state.message : undefined} />
        <FormSuccess message={state.status === "success" ? state.message : undefined} />
        <button
          type="submit"
          disabled={pending || text.trim() === ""}
          className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm bg-sage-dark text-cream px-6 py-3 rounded-full hover:bg-charcoal transition-colors duration-200 disabled:opacity-50"
        >
          <PenLine size={16} />
          {pending ? "Saving…" : copy.saveButton}
        </button>
      </form>
    </div>
  );
}
