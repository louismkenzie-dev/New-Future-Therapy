"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { Check, Download, Lock, MessagesSquare, NotebookPen, Share2, SlidersHorizontal, Sparkles, type LucideIcon } from "lucide-react";
import { StaggerGroup, StaggerItem } from "@/components/motion/Reveal";

/* Moving demos of what members do between the videos: a check-in, a private
   journal, sharing with a partner, a worksheet and a reflection prompt.

   DEMO ONLY. Every word in these cards is sample text written for this
   page; none of it is taken from the lessons, and the worksheet's own lines
   are drawn as blank bars. */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function DemoCard({
  icon: Icon,
  eyebrow,
  title,
  body,
  children,
  className = "",
}: {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  body: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <StaggerItem className={`snap-center shrink-0 w-[84%] md:w-auto ${className}`}>
      <article className="h-full flex flex-col bg-white rounded-2xl border border-grey-light shadow-sm overflow-hidden transition-all duration-500 hover:-translate-y-2 hover:shadow-xl hover:border-sage-light">
        <div className="relative bg-sage-pale border-b border-sage-light/50 p-6 min-h-[15rem] flex items-center justify-center overflow-hidden">
          <span className="pointer-events-none absolute -right-10 -top-12 w-40 h-40 rounded-full bg-sage-light/40 blur-2xl" aria-hidden />
          <span className="absolute right-4 top-4 font-body text-xs text-sage-dark bg-white/80 border border-sage-light/50 px-3 py-1 rounded-full">
            Demo
          </span>
          <div className="relative w-full" aria-hidden>
            {children}
          </div>
        </div>
        <div className="p-6 md:p-8">
          <p className="inline-flex items-center gap-2 font-body text-xs text-sage-dark uppercase tracking-[0.25em] mb-3">
            <Icon size={15} aria-hidden />
            {eyebrow}
          </p>
          <h3 className="font-body text-xl font-medium text-charcoal mb-2">{title}</h3>
          <p className="font-body text-base text-muted leading-relaxed">{body}</p>
        </div>
      </article>
    </StaggerItem>
  );
}

/* Runs a looping step counter while the element is on screen. With reduced
   motion it stays on the last step, so the finished state is shown. */
function useLoop(steps: number, everyMs: number) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-15% 0px -15% 0px" });
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (reduce || !inView) return;
    const timer = window.setInterval(() => setStep((s) => (s + 1) % steps), everyMs);
    return () => window.clearInterval(timer);
  }, [reduce, inView, steps, everyMs]);
  return { ref, step: reduce ? steps - 1 : step, reduce: Boolean(reduce) };
}

function CheckInDemo() {
  const { ref, step, reduce } = useLoop(3, 3200);
  const rows = [
    { label: "How am I?", low: "Struggling", high: "Flourishing", at: [0.35, 0.62, 0.78] },
    { label: "How are we?", low: "Distant", high: "Connected", at: [0.3, 0.48, 0.7] },
  ];
  return (
    <div ref={ref} className="max-w-sm mx-auto bg-white rounded-xl border border-grey-light shadow-sm p-5 space-y-5">
      {rows.map((row) => (
        <div key={row.label}>
          <p className="font-body text-sm text-charcoal mb-3">{row.label}</p>
          <div className="relative h-1.5 rounded-full bg-sage-pale">
            <motion.span
              className="absolute left-0 top-0 h-full rounded-full bg-sage"
              animate={{ width: `${row.at[step] * 100}%` }}
              transition={{ duration: reduce ? 0 : 1.6, ease: EASE }}
            />
            <motion.span
              className="absolute top-1/2 w-5 h-5 -mt-2.5 -ml-2.5 rounded-full bg-white border-2 border-sage-dark shadow-sm"
              animate={{ left: `${row.at[step] * 100}%` }}
              transition={{ duration: reduce ? 0 : 1.6, ease: EASE }}
            />
          </div>
          <div className="flex justify-between mt-2.5 font-body text-xs text-muted">
            <span>{row.low}</span>
            <span>{row.high}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

const JOURNAL_TEXT = "I had forgotten how much we used to laugh on the drive home.";

function JournalDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-15% 0px -15% 0px" });
  const reduce = useReducedMotion();
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (reduce || !inView) return;
    const timer = window.setInterval(() => {
      // Types the line, rests on it for a while, then begins again.
      setCount((c) => (c > JOURNAL_TEXT.length + 40 ? 0 : c + 1));
    }, 55);
    return () => window.clearInterval(timer);
  }, [reduce, inView]);
  const shown = reduce ? JOURNAL_TEXT : JOURNAL_TEXT.slice(0, count);
  const typing = !reduce && count <= JOURNAL_TEXT.length;
  return (
    <div ref={ref} className="max-w-sm mx-auto bg-white rounded-xl border border-grey-light shadow-sm p-5">
      <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em] mb-2">Sample Entry</p>
      <p className="font-heading text-2xl font-light italic text-charcoal leading-snug min-h-[6rem]">
        {shown}
        {typing && <span className="inline-block w-px h-6 bg-sage-dark align-middle ml-0.5 animate-pulse" />}
      </p>
      <p className="inline-flex items-center gap-2 font-body text-xs text-muted mt-3 pt-3 border-t border-grey-light w-full">
        <Lock size={13} className="text-sage-dark" />
        Encrypted, and only you can read it
      </p>
    </div>
  );
}

function ShareDemo() {
  const { ref, step, reduce } = useLoop(2, 3600);
  const shared = step === 1;
  return (
    <div ref={ref} className="max-w-xs mx-auto space-y-3">
      <div className="bg-white rounded-xl border border-grey-light shadow-sm p-4">
        <div className="flex items-center justify-between gap-3 mb-3">
          <span className="font-body text-sm text-charcoal">Your reflection</span>
          <span
            className={`relative inline-flex w-11 h-6 rounded-full transition-colors duration-500 ${shared ? "bg-sage-dark" : "bg-grey-light"}`}
          >
            <motion.span
              className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm"
              animate={{ x: shared ? 20 : 0 }}
              transition={{ duration: reduce ? 0 : 0.6, ease: EASE }}
            />
          </span>
        </div>
        <span className="block h-2 rounded-full bg-sage-light/70 w-full mb-2" />
        <span className="block h-2 rounded-full bg-sage-light/70 w-2/3" />
      </div>
      <motion.div
        className="bg-white rounded-xl border border-grey-light shadow-sm p-4"
        animate={{ opacity: shared ? 1 : 0.45 }}
        transition={{ duration: reduce ? 0 : 0.8, ease: EASE }}
      >
        <p className="inline-flex items-center gap-2 font-body text-sm text-charcoal mb-3">
          {shared ? <Check size={15} className="text-sage-dark" /> : <Lock size={14} className="text-muted" />}
          {shared ? "Shared with your partner" : "Not shared"}
        </p>
        <span className={`block h-2 rounded-full w-full mb-2 transition-colors duration-700 ${shared ? "bg-sage-light/70" : "bg-grey-light"}`} />
        <span className={`block h-2 rounded-full w-2/3 transition-colors duration-700 ${shared ? "bg-sage-light/70" : "bg-grey-light"}`} />
      </motion.div>
    </div>
  );
}

function WorksheetDemo() {
  const { ref, step, reduce } = useLoop(4, 1700);
  return (
    <div ref={ref} className="max-w-[15rem] mx-auto bg-white rounded-xl border border-grey-light shadow-sm p-5">
      <span className="block w-8 h-0.5 bg-sage mb-3" />
      <p className="font-heading text-xl font-light text-charcoal leading-tight mb-4">Our Reconnection Plan</p>
      <div className="space-y-3">
        {[0, 1, 2].map((i) => {
          const ticked = step > i;
          return (
            <div key={i} className="flex items-center gap-3">
              <span
                className={`inline-flex items-center justify-center w-5 h-5 rounded-full border transition-colors duration-500 ${
                  ticked ? "bg-sage-dark border-sage-dark text-cream" : "border-sage-light text-transparent"
                }`}
              >
                <Check size={12} strokeWidth={3} />
              </span>
              <span className="flex-1 h-2 rounded-full bg-sage-pale overflow-hidden">
                <motion.span
                  className="block h-full rounded-full bg-sage-light origin-left"
                  animate={{ scaleX: ticked ? 1 : 0 }}
                  transition={{ duration: reduce ? 0 : 0.9, ease: EASE }}
                />
              </span>
            </div>
          );
        })}
      </div>
      <p className="inline-flex items-center gap-2 font-body text-xs text-sage-dark mt-4 pt-3 border-t border-grey-light w-full">
        <Download size={13} />
        Yours to keep and print
      </p>
    </div>
  );
}

function ReflectionsDemo() {
  const { ref, step } = useLoop(3, 2600);
  return (
    <div ref={ref} className="max-w-xs mx-auto space-y-3">
      <div className="ml-8 bg-sage-dark text-cream rounded-2xl rounded-br-md px-4 py-3 font-body text-sm leading-relaxed">
        I felt unheard this week.
      </div>
      <div className="mr-8 bg-white border border-grey-light rounded-2xl rounded-bl-md px-4 py-3 font-body text-sm text-charcoal leading-relaxed min-h-[4.5rem] shadow-sm">
        {step === 0 ? (
          <span className="inline-flex gap-1.5 py-1.5">
            {[0, 1, 2].map((i) => (
              <span key={i} className="w-1.5 h-1.5 rounded-full bg-sage animate-pulse" style={{ animationDelay: `${i * 0.2}s` }} />
            ))}
          </span>
        ) : (
          <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.9, ease: EASE }} className="block">
            Thank you for noticing that. What would feeling heard look like for you?
          </motion.span>
        )}
      </div>
    </div>
  );
}

export default function WorksheetDemos() {
  return (
    <StaggerGroup className="flex overflow-x-auto snap-x snap-mandatory gap-4 -mx-6 px-6 pb-4 [scrollbar-width:none] md:mx-0 md:px-0 md:pb-0 md:overflow-visible md:grid md:grid-cols-2 lg:grid-cols-6 md:gap-8">
      <DemoCard
        className="lg:col-span-3"
        icon={SlidersHorizontal}
        eyebrow="Check-Ins"
        title="A Simple Way to Start the Conversation"
        body="A short, regular check-in gives you both a calm place to begin, and shows how things shift over time."
      >
        <CheckInDemo />
      </DemoCard>
      <DemoCard
        className="lg:col-span-3"
        icon={NotebookPen}
        eyebrow="Your Personal Journal"
        title="Space to Think Before You Speak"
        body="Guided questions help you find your own words first. Everything you write is encrypted and private to you."
      >
        <JournalDemo />
      </DemoCard>
      <DemoCard
        className="lg:col-span-2"
        icon={Share2}
        eyebrow="Linked Accounts"
        title="Share Only What You Choose"
        body="You each have your own login. Nothing reaches your partner unless you decide to share it."
      >
        <ShareDemo />
      </DemoCard>
      <DemoCard
        className="lg:col-span-2"
        icon={MessagesSquare}
        eyebrow="Worksheets and Plans"
        title="Practical Tools You Keep"
        body="Worksheets and shared plans turn what you learn into something you can return to on a difficult day."
      >
        <WorksheetDemo />
      </DemoCard>
      <DemoCard
        className="md:col-span-2 lg:col-span-2"
        icon={Sparkles}
        eyebrow="AI-Supported Reflections"
        title="A Gentle Prompt When You Are Stuck"
        body="Optional reflection prompts help you notice themes in what you have written. They support your thinking and never replace therapy."
      >
        <ReflectionsDemo />
      </DemoCard>
    </StaggerGroup>
  );
}
