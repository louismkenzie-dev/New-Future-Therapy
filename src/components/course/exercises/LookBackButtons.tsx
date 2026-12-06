"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { History, X } from "lucide-react";

/* Buttons back to earlier answers. Each pill opens the member's own saved
   answers to an earlier reflection in a read-only pop-up, so they can look
   back without leaving the lesson they are in. */

export interface LookBackEntry {
  /** A worksheet's section heading, when the answer starts a new one. */
  section?: string;
  question: string;
  answer: string;
}

export interface LookBackItem {
  label: string;
  title: string;
  lessonTitle: string;
  lessonHref: string;
  /** null: nothing saved there yet (or a preview, with nobody signed in). */
  entries: LookBackEntry[] | null;
}

export default function LookBackButtons({
  items,
  preview = false,
}: {
  items: LookBackItem[];
  /** Nobody is signed in (the editor's preview, or a visitor): no answers to show. */
  preview?: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const item = openIndex === null ? null : items[openIndex];

  const open = (i: number) => {
    setOpenIndex(i);
    dialogRef.current?.showModal();
  };
  const close = () => dialogRef.current?.close();

  return (
    <>
      <div className="flex flex-wrap gap-2.5 mb-8 print:hidden">
        {items.map((it, i) => (
          <button
            key={`${i}-${it.label}`}
            type="button"
            onClick={() => open(i)}
            aria-haspopup="dialog"
            className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm text-sage-dark bg-sage-pale border border-sage-light/70 rounded-full px-5 py-2.5 hover:bg-white hover:border-sage transition-colors duration-200"
          >
            <History size={16} aria-hidden="true" />
            {it.label}
          </button>
        ))}
      </div>

      <dialog
        ref={dialogRef}
        onClose={() => setOpenIndex(null)}
        onClick={(e) => {
          // A tap on the dimmed backdrop (the dialog element itself) closes it.
          if (e.target === dialogRef.current) close();
        }}
        aria-labelledby="look-back-title"
        className="m-auto w-[calc(100%-2rem)] max-w-2xl max-h-[85vh] rounded-2xl border border-grey-light bg-cream p-0 shadow-xl backdrop:bg-charcoal/50"
      >
        {item && (
          <div className="flex flex-col max-h-[85vh]">
            <div className="flex items-start gap-4 bg-white border-b border-grey-light px-5 sm:px-8 py-5">
              <div className="flex-1 min-w-0">
                <p className="flex flex-wrap items-center gap-x-3 gap-y-2 font-body text-xs text-sage-dark uppercase tracking-[0.25em] mb-3">
                  Your Earlier Answers
                  <span className="inline-flex items-center rounded-full border border-sage-light bg-sage-pale px-3 py-1 text-[11px] tracking-[0.2em]">
                    Read Only
                  </span>
                </p>
                <h2 id="look-back-title" className="font-heading text-2xl font-light text-charcoal leading-tight">
                  {item.title}
                </h2>
                <p className="font-body text-sm text-muted mt-1">{item.lessonTitle}</p>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="inline-flex items-center justify-center w-11 h-11 shrink-0 rounded-full border border-grey-light text-muted hover:border-sage-light hover:text-sage-dark transition-colors duration-200"
              >
                <X size={18} />
              </button>
            </div>

            <div className="overflow-y-auto px-5 sm:px-8 py-6 whitespace-pre-line">
              {item.entries && item.entries.length > 0 ? (
                <div className="space-y-6">
                  {item.entries.map((entry, i) => (
                    <div key={i}>
                      {entry.section && (
                        <p className="font-heading text-xl font-medium text-sage-dark mb-3">{entry.section}</p>
                      )}
                      <p className="font-body text-sm font-medium text-charcoal leading-relaxed mb-2">
                        {entry.question}
                      </p>
                      <p className="font-body text-base text-charcoal leading-relaxed bg-white rounded-xl border border-grey-light px-4 py-3">
                        {entry.answer}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-grey-light p-5">
                  <p className="font-body text-base text-muted leading-relaxed">
                    {preview
                      ? "Once you are signed in, this shows your own saved answers to this reflection."
                      : "You have not saved any answers to this reflection yet. There is no pressure: you can go back to it whenever you feel ready."}
                  </p>
                  {!preview && (
                    <Link
                      href={item.lessonHref}
                      className="inline-flex items-center gap-2 min-h-[44px] mt-4 font-body text-sm text-sage-dark border border-sage-light rounded-full px-5 py-2.5 hover:bg-sage-pale transition-colors duration-200"
                    >
                      Go to {item.lessonTitle}
                    </Link>
                  )}
                </div>
              )}
            </div>

            <div className="bg-white border-t border-grey-light px-5 sm:px-8 py-4 flex justify-end">
              <button
                type="button"
                onClick={close}
                className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm bg-sage-dark text-cream px-6 py-2.5 rounded-full hover:bg-charcoal transition-colors duration-200"
              >
                Back to This Lesson
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
