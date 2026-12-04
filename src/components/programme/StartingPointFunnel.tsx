"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Compass,
  Fence,
  Heart,
  Leaf,
  Lock,
  MessagesSquare,
  Repeat,
  RotateCcw,
  ShieldCheck,
  Sprout,
  Sunrise,
  Unlink,
  UserRound,
  UsersRound,
  X,
  CircleHelp,
  Route,
  Layers,
  type LucideIcon,
} from "lucide-react";
import ModuleEmblem from "@/components/course/ModuleEmblem";
import BottomSheet from "@/components/ui/BottomSheet";
import { buyProgramme } from "@/app/actions/billing";
import {
  PATH_REASONS,
  PATH_STORAGE_KEY,
  bundleDiscountPercent,
  bundlePrice,
  discountedTotal,
  recommendPath,
  type PathAnswers,
  type PathPace,
  type PathReason,
  type PathWho,
  type ShownPrice,
} from "@/lib/billing/bundles";

/* "What brings you here today?": three short questions, then a tailored
   path of modules with the saving for buying them together, beside the
   full programme. Answers are kept in the visitor's own browser and are
   never sent anywhere. */

export interface FunnelModule {
  id: string;
  number: number;
  title: string;
  tagline: string;
  lessons: number;
  time: string;
  price: ShownPrice;
}

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const REASON_ICONS: Record<PathReason["icon"], LucideIcon> = {
  shield: ShieldCheck,
  repeat: Repeat,
  unlink: Unlink,
  heart: Heart,
  messages: MessagesSquare,
  sunrise: Sunrise,
  fence: Fence,
  sprout: Sprout,
  compass: Compass,
};

const WHO: { id: PathWho; icon: LucideIcon; title: string; body: string }[] = [
  {
    id: "together",
    icon: UsersRound,
    title: "Both of Us, Together",
    body: "You will each have your own private login, linked to each other.",
  },
  {
    id: "solo",
    icon: UserRound,
    title: "Me First",
    body: "Begin on your own. A partner can join later, if and when it feels right.",
  },
  {
    id: "unsure",
    icon: CircleHelp,
    title: "We Have Not Decided",
    body: "That is fine. One purchase covers you both, whenever you are ready.",
  },
];

const PACE: { id: PathPace; icon: LucideIcon; title: string; body: string }[] = [
  {
    id: "focused",
    icon: Route,
    title: "With What Matters Most Now",
    body: "A short path of the modules closest to what brought you here.",
  },
  {
    id: "whole",
    icon: Layers,
    title: "With the Whole Programme",
    body: "Every module, in the order Laura and Esther designed.",
  },
  {
    id: "decide",
    icon: Compass,
    title: "Help Us Decide",
    body: "Show us what you would recommend, and why.",
  },
];

function pounds(pence: number): string {
  const value = pence / 100;
  return Number.isInteger(value) ? `£${value}` : `£${value.toFixed(2)}`;
}

function joinWords(parts: string[]): string {
  if (parts.length <= 1) return parts[0] ?? "";
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

type Step = "reasons" | "who" | "pace" | "shaping" | "result";
const QUESTION_STEPS: Step[] = ["reasons", "who", "pace"];

export default function StartingPointFunnel({
  courseId,
  modules,
  fullPrice,
  totalLessons,
  signupsOpen,
  consentNeeded,
}: {
  courseId: string;
  modules: FunnelModule[];
  fullPrice: ShownPrice;
  totalLessons: number;
  signupsOpen: boolean;
  consentNeeded: boolean;
}) {
  const reduce = useReducedMotion();
  const [step, setStep] = useState<Step>("reasons");
  const [reasons, setReasons] = useState<string[]>([]);
  const [who, setWho] = useState<PathWho | null>(null);
  const [pace, setPace] = useState<PathPace | null>(null);
  const top = useRef<HTMLDivElement>(null);

  // Someone who has answered before comes straight back to their path.
  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(PATH_STORAGE_KEY) ?? "null") as PathAnswers | null;
      if (saved && Array.isArray(saved.reasons) && saved.reasons.length && saved.who && saved.pace) {
        setReasons(saved.reasons.filter((id) => PATH_REASONS.some((r) => r.id === id)));
        setWho(saved.who);
        setPace(saved.pace);
        setStep("result");
      }
    } catch {
      /* Private browsing or a full disk: the questions simply start fresh. */
    }
  }, []);

  const go = (next: Step) => {
    setStep(next);
    top.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  const finish = (chosenPace: PathPace) => {
    setPace(chosenPace);
    try {
      window.localStorage.setItem(
        PATH_STORAGE_KEY,
        JSON.stringify({ reasons, who: who ?? "unsure", pace: chosenPace } satisfies PathAnswers)
      );
    } catch {
      /* The path still shows; it just will not be remembered. */
    }
    go("shaping");
  };

  useEffect(() => {
    if (step !== "shaping") return;
    const timer = window.setTimeout(() => setStep("result"), reduce ? 0 : 2400);
    return () => window.clearTimeout(timer);
  }, [step, reduce]);

  const startAgain = () => {
    try {
      window.localStorage.removeItem(PATH_STORAGE_KEY);
    } catch {
      /* Nothing to clear. */
    }
    setReasons([]);
    setWho(null);
    setPace(null);
    go("reasons");
  };

  const questionIndex = QUESTION_STEPS.indexOf(step);
  const slide = reduce
    ? {}
    : {
        initial: { opacity: 0, y: 32 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -16 },
        transition: { duration: 0.7, ease: EASE },
      };

  return (
    <section className="relative bg-sage-pale px-4 md:px-6 pt-0 md:pt-10 pb-40 md:pb-24 min-h-[100svh] md:min-h-[calc(100svh-5rem)] overflow-clip">
      <span className="pointer-events-none absolute -left-40 -top-20 w-[30rem] h-[30rem] rounded-full bg-sage-light/40 blur-3xl" aria-hidden />
      <span className="pointer-events-none absolute -right-40 bottom-0 w-[28rem] h-[28rem] rounded-full bg-cream blur-3xl" aria-hidden />
      <div ref={top} className="relative scroll-mt-28">
        {/* Phones: the questions fill the screen, with their own bar at the
            top (a way out, and how far along you are). */}
        {step !== "shaping" && (
          <div className="md:hidden sticky top-0 z-30 -mx-4 px-2 pt-[env(safe-area-inset-top,0px)] bg-sage-pale/95 backdrop-blur-sm mb-6">
            <div className="flex items-center gap-2 h-14">
              {questionIndex > 0 ? (
                <button
                  type="button"
                  onClick={() => go(QUESTION_STEPS[questionIndex - 1])}
                  aria-label="Back to the previous question"
                  className="shrink-0 inline-flex items-center justify-center w-11 h-11 rounded-full text-charcoal active:bg-white"
                >
                  <ArrowLeft size={20} aria-hidden />
                </button>
              ) : (
                <Link
                  href="/couples-relationship-programme"
                  aria-label="Close and return to the programme"
                  className="shrink-0 inline-flex items-center justify-center w-11 h-11 rounded-full text-charcoal active:bg-white"
                >
                  <X size={20} aria-hidden />
                </Link>
              )}
              {questionIndex >= 0 ? (
                <>
                  <div className="flex-1 flex gap-1.5" aria-hidden>
                    {QUESTION_STEPS.map((s, i) => (
                      <span key={s} className="h-2 flex-1 rounded-full bg-white overflow-hidden">
                        <motion.span
                          className="block h-full rounded-full bg-sage-dark origin-left"
                          initial={false}
                          animate={{ scaleX: i <= questionIndex ? 1 : 0 }}
                          transition={{ duration: reduce ? 0 : 0.9, ease: EASE }}
                        />
                      </span>
                    ))}
                  </div>
                  <p className="shrink-0 w-11 text-center font-body text-sm text-sage-dark" aria-live="polite">
                    <span className="sr-only">Question </span>
                    {questionIndex + 1}
                    <span aria-hidden> / </span>
                    <span className="sr-only"> of </span>
                    {QUESTION_STEPS.length}
                  </p>
                </>
              ) : (
                <p className="flex-1 pr-11 text-center font-body text-xs text-sage-dark uppercase tracking-[0.25em]">
                  Your Tailored Path
                </p>
              )}
            </div>
          </div>
        )}

        {/* Larger screens: progress */}
        {questionIndex >= 0 && (
          <div className="hidden md:block max-w-3xl mx-auto mb-10">
            <div className="flex items-center justify-between gap-4 mb-3">
              {questionIndex > 0 ? (
                <button
                  type="button"
                  onClick={() => go(QUESTION_STEPS[questionIndex - 1])}
                  className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm text-sage-dark hover:text-charcoal transition-colors duration-200"
                >
                  <ArrowLeft size={16} aria-hidden />
                  Back
                </button>
              ) : (
                <Link
                  href="/couples-relationship-programme"
                  className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm text-sage-dark hover:text-charcoal transition-colors duration-200"
                >
                  <ArrowLeft size={16} aria-hidden />
                  The Programme
                </Link>
              )}
              <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em]" aria-live="polite">
                Question {questionIndex + 1} of {QUESTION_STEPS.length}
              </p>
            </div>
            <div className="flex gap-2" aria-hidden>
              {QUESTION_STEPS.map((s, i) => (
                <span key={s} className="h-1 flex-1 rounded-full bg-white overflow-hidden">
                  <motion.span
                    className="block h-full bg-sage-dark origin-left"
                    animate={{ scaleX: i <= questionIndex ? 1 : 0 }}
                    transition={{ duration: reduce ? 0 : 0.9, ease: EASE }}
                  />
                </span>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence mode="wait" initial={false}>
          {step === "reasons" && (
            <motion.div key="reasons" {...slide} className="max-w-5xl mx-auto">
              <Question
                eyebrow="Your Starting Point"
                title="What Brings You Here Today?"
                lede="Choose as many as feel true. There are no wrong answers, and nothing you choose here is shared with anyone."
              />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4" role="group" aria-label="What brings you here today?">
                {PATH_REASONS.map((r) => {
                  const Icon = REASON_ICONS[r.icon];
                  const on = reasons.includes(r.id);
                  return (
                    <button
                      key={r.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setReasons((list) => (on ? list.filter((id) => id !== r.id) : [...list, r.id]))}
                      className={`group relative flex items-center gap-4 md:block text-left rounded-2xl border p-4 md:p-6 min-h-[44px] transition-all duration-500 md:hover:-translate-y-1 md:hover:shadow-xl ${
                        on ? "bg-white border-sage-dark shadow-sm" : "bg-white/70 border-grey-light md:hover:border-sage-light md:hover:bg-white"
                      }`}
                    >
                      <span
                        className={`order-3 shrink-0 md:absolute md:right-5 md:top-5 inline-flex items-center justify-center w-7 h-7 md:w-6 md:h-6 rounded-full border transition-colors duration-300 ${
                          on ? "bg-sage-dark border-sage-dark text-cream" : "border-grey-light text-transparent"
                        }`}
                        aria-hidden
                      >
                        <Check size={14} strokeWidth={3} />
                      </span>
                      <span
                        className={`shrink-0 inline-flex items-center justify-center w-11 h-11 rounded-full md:mb-4 transition-colors duration-300 ${
                          on ? "bg-sage-dark text-cream" : "bg-sage-pale text-sage-dark"
                        }`}
                      >
                        <Icon size={20} strokeWidth={1.75} aria-hidden />
                      </span>
                      <span className="flex-1 min-w-0 block">
                        <span className="block font-body text-base md:text-lg font-medium text-charcoal leading-snug md:pr-8 mb-1 md:mb-1.5">{r.title}</span>
                        <span className="block font-body text-base text-muted leading-snug md:leading-relaxed">{r.body}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-6 md:mt-10 flex flex-col items-center gap-4">
                <button
                  type="button"
                  disabled={!reasons.length}
                  onClick={() => go("who")}
                  className="hidden md:inline-flex items-center justify-center gap-2 min-h-[44px] font-body text-sm bg-sage-dark text-cream px-10 py-4 rounded-full hover:bg-charcoal transition-colors duration-200 disabled:bg-grey-light disabled:text-muted disabled:cursor-not-allowed"
                >
                  Continue
                  <ArrowRight size={16} aria-hidden />
                </button>
                <p className="font-body text-sm text-muted text-center max-w-xl leading-relaxed">
                  If you ever feel unsafe or afraid in your relationship, this programme is not the right support.
                  The National Domestic Abuse Helpline is free and open 24 hours a day on 0808 2000 247.
                </p>
              </div>
            </motion.div>
          )}

          {step === "who" && (
            <motion.div key="who" {...slide} className="max-w-3xl mx-auto">
              <Question
                eyebrow="Your Starting Point"
                title="Who Will Be Taking Part?"
                lede="The programme works whether you begin together or one of you goes first."
              />
              <Choices
                options={WHO}
                chosen={who}
                onChoose={(id) => {
                  setWho(id);
                  go("pace");
                }}
              />
            </motion.div>
          )}

          {step === "pace" && (
            <motion.div key="pace" {...slide} className="max-w-3xl mx-auto">
              <Question
                eyebrow="Your Starting Point"
                title="How Would You Like to Begin?"
                lede="Either way, you can add more later, and there is no timetable to keep to."
              />
              <Choices options={PACE} chosen={pace} onChoose={finish} />
            </motion.div>
          )}

          {step === "shaping" && (
            <motion.div key="shaping" {...slide} className="max-w-xl mx-auto text-center py-24" role="status">
              <svg viewBox="0 0 180 220" className="w-24 h-28 mx-auto mb-8" fill="none" aria-hidden>
                <motion.path
                  d="M90 200 C20 150 10 80 90 20 C170 80 160 150 90 200Z"
                  stroke="#3A5A40"
                  strokeWidth="3"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1.6, ease: EASE }}
                />
                {["M90 200 L90 20", "M90 120 L50 80", "M90 140 L130 100", "M90 160 L55 130", "M90 100 L125 70"].map((d, i) => (
                  <motion.path
                    key={d}
                    d={d}
                    stroke="#6B8C6F"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.8, delay: 0.5 + i * 0.22, ease: EASE }}
                  />
                ))}
              </svg>
              <p className="font-heading text-4xl font-light text-charcoal">Shaping Your Path</p>
              <p className="font-body text-base text-muted mt-3">Matching what you told us to the modules.</p>
            </motion.div>
          )}

          {step === "result" && (
            <motion.div key="result" {...slide}>
              <Result
                courseId={courseId}
                modules={modules}
                fullPrice={fullPrice}
                totalLessons={totalLessons}
                signupsOpen={signupsOpen}
                consentNeeded={consentNeeded}
                answers={{ reasons, who: who ?? "unsure", pace: pace ?? "decide" }}
                onStartAgain={startAgain}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Phones: the way forward stays under the thumb. */}
      {step === "reasons" && (
        <div className="md:hidden fixed inset-x-0 bottom-0 z-30 bg-cream/95 backdrop-blur-sm border-t border-grey-light px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
          <p className="font-body text-sm text-muted text-center mb-2" aria-live="polite">
            {reasons.length === 0 ? "Choose as many as feel true" : `${reasons.length} chosen`}
          </p>
          <button
            type="button"
            disabled={!reasons.length}
            onClick={() => go("who")}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[52px] font-body text-sm bg-sage-dark text-cream px-8 rounded-full transition-colors duration-300 disabled:bg-grey-light disabled:text-muted"
          >
            Continue
            <ArrowRight size={16} aria-hidden />
          </button>
        </div>
      )}
    </section>
  );
}

function Question({ eyebrow, title, lede }: { eyebrow: string; title: string; lede: string }) {
  return (
    <div className="text-center max-w-2xl mx-auto mb-7 md:mb-10">
      <p className="font-body text-xs md:text-sm text-sage-dark uppercase tracking-[0.25em] mb-3 md:mb-4">{eyebrow}</p>
      <h1 className="font-heading text-[2.1rem] sm:text-5xl md:text-6xl font-light text-charcoal leading-tight">{title}</h1>
      <p className="font-body text-base text-muted leading-relaxed mt-4 md:mt-5">{lede}</p>
    </div>
  );
}

function Choices<T extends string>({
  options,
  chosen,
  onChoose,
}: {
  options: { id: T; icon: LucideIcon; title: string; body: string }[];
  chosen: T | null;
  onChoose: (id: T) => void;
}) {
  return (
    <div className="grid gap-3 md:gap-4">
      {options.map((o) => {
        const on = chosen === o.id;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChoose(o.id)}
            className={`group flex items-center gap-4 md:gap-5 text-left rounded-2xl border p-4 md:p-6 transition-all duration-500 md:hover:-translate-y-1 md:hover:shadow-xl ${
              on ? "bg-white border-sage-dark shadow-sm" : "bg-white/70 border-grey-light md:hover:border-sage-light md:hover:bg-white"
            }`}
          >
            <span className="shrink-0 inline-flex items-center justify-center w-12 h-12 rounded-full bg-sage-pale text-sage-dark">
              <o.icon size={22} strokeWidth={1.75} aria-hidden />
            </span>
            <span className="flex-1">
              <span className="block font-body text-base md:text-lg font-medium text-charcoal leading-snug mb-1">{o.title}</span>
              <span className="block font-body text-base text-muted leading-snug md:leading-relaxed">{o.body}</span>
            </span>
            <ArrowRight size={18} className="shrink-0 text-sage-dark transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
          </button>
        );
      })}
    </div>
  );
}

/* ---- The tailored path ---- */

function Result({
  courseId,
  modules,
  fullPrice,
  totalLessons,
  signupsOpen,
  consentNeeded,
  answers,
  onStartAgain,
}: {
  courseId: string;
  modules: FunnelModule[];
  fullPrice: ShownPrice;
  totalLessons: number;
  signupsOpen: boolean;
  consentNeeded: boolean;
  answers: PathAnswers;
  onStartAgain: () => void;
}) {
  const reduce = useReducedMotion();
  const [sheet, setSheet] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    // Back from checkout with the box unticked: on a phone, reopen the sheet.
    if (consentNeeded && window.matchMedia("(max-width: 767px)").matches) setSheet(true);
  }, [consentNeeded]);
  const rec = useMemo(
    () =>
      recommendPath(
        answers,
        modules.map((m) => m.id)
      ),
    [answers, modules]
  );
  const byId = (id: string) => modules.find((m) => m.id === id);
  const path = rec.moduleIds.map(byId).filter((m): m is FunnelModule => Boolean(m));
  const next = rec.nextIds.map(byId).filter((m): m is FunnelModule => Boolean(m));
  const reasonById = (id: string) => PATH_REASONS.find((r) => r.id === id);
  const chosen = answers.reasons.map(reasonById).filter((r): r is PathReason => Boolean(r));

  const oneByOne = path.reduce((sum, m) => sum + m.price.pence, 0);
  const together = discountedTotal(path.map((m) => m.price.pence));
  const realBundle = bundlePrice(
    courseId,
    path.map((m) => m.id)
  );
  const bundleExample = realBundle === null;
  const bundleShown = realBundle ?? together;
  const percent = bundleDiscountPercent(path.length);
  const allOneByOne = modules.reduce((sum, m) => sum + m.price.pence, 0);
  // A path only makes sense while it costs less than everything.
  const bundleOffered = path.length >= 2 && bundleShown < fullPrice.pence;
  const lead = bundleOffered ? rec.lead : "full";
  const anyExample = bundleExample || fullPrice.example;

  const bundleCard = bundleOffered && (
    <PriceCard
      key="bundle"
      lead={lead === "bundle"}
      eyebrow={lead === "bundle" ? "Recommended for You" : "A Shorter Path"}
      title="Your Tailored Path"
      was={oneByOne}
      wasLabel="bought one by one"
      now={bundleShown}
      saving={`You save ${pounds(oneByOne - bundleShown)} (${percent}%) by taking them together`}
      example={bundleExample}
      features={[
        `${path.length} modules chosen for you, plus the Introduction`,
        "Two linked accounts, each fully private",
        "Add any other module later, whenever you wish",
      ]}
    >
      <PathBuyForm
        courseId={courseId}
        scope="bundle"
        moduleIds={path.map((m) => m.id)}
        pricePence={realBundle}
        label="Begin Your Tailored Path"
        signupsOpen={signupsOpen}
        primary={lead === "bundle"}
      />
    </PriceCard>
  );
  const fullCard = (
    <PriceCard
      key="full"
      lead={lead === "full"}
      eyebrow={lead === "full" ? "Recommended for You" : "Or Take Everything"}
      title="The Full Programme"
      was={allOneByOne > fullPrice.pence ? allOneByOne : undefined}
      wasLabel="bought one by one"
      now={fullPrice.pence}
      saving={
        allOneByOne > fullPrice.pence
          ? `You save ${pounds(allOneByOne - fullPrice.pence)} on every module bought separately`
          : undefined
      }
      example={fullPrice.example}
      features={[
        `All ${modules.length} modules and ${totalLessons} lessons, plus the Introduction`,
        "Two linked accounts, each fully private",
        "Keep your access and come back at any time",
      ]}
    >
      <PathBuyForm
        courseId={courseId}
        scope="programme"
        pricePence={fullPrice.example ? null : fullPrice.pence}
        label="Begin the Full Programme"
        signupsOpen={signupsOpen}
        primary={lead === "full"}
      />
    </PriceCard>
  );

  return (
    <div className="max-w-6xl mx-auto">
      <div className="text-center max-w-3xl mx-auto mb-8 md:mb-14">
        <p className="max-md:hidden font-body text-sm text-sage-dark uppercase tracking-[0.25em] mb-4">Your Tailored Path</p>
        <h1 className="font-heading text-[2.1rem] sm:text-5xl md:text-6xl font-light text-charcoal leading-tight">
          {lead === "full" ? "The Whole Journey, in Your Own Time" : "A Path Shaped Around You"}
        </h1>
        <p className="font-body text-base md:text-lg text-muted leading-relaxed mt-4 md:mt-6">
          {chosen.length ? `Because you told us that ${joinWords(chosen.map((r) => r.echo))}, ` : ""}
          {lead === "full"
            ? "we would suggest the full programme, beginning with the modules below."
            : "this is where we would suggest you begin."}
          {answers.who === "solo"
            ? " You can start on your own today, and your partner can join later with a private link, at no extra cost."
            : ""}
        </p>
        {consentNeeded && (
          <p className="font-body text-sm text-charcoal bg-white border border-sage-light rounded-xl px-5 py-3 mt-6 inline-block" role="alert">
            Please tick the box beside the button to confirm you would like access straight away.
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-10 items-start">
        {/* The path */}
        <div>
          <ol className="relative">
            <span className="absolute left-7 md:left-9 top-8 bottom-8 w-px bg-sage-light max-md:hidden" aria-hidden />
            <PathStop
              index={0}
              reduce={Boolean(reduce)}
              emblem={
                <span className="relative inline-flex items-center justify-center w-14 h-14 md:w-[72px] md:h-[72px] rounded-full bg-sage-dark text-cream">
                  <Leaf className="w-6 h-6 md:w-[30px] md:h-[30px]" strokeWidth={1.5} aria-hidden />
                </span>
              }
              label="Included With Every Purchase"
              title="The Introduction"
              body="A welcome from Laura and Esther, how the programme works, and your shared ground rules."
            />
            {path.map((m, i) => (
              <PathStop
                key={m.id}
                index={i + 1}
                reduce={Boolean(reduce)}
                emblem={<ModuleEmblem moduleId={m.id} />}
                label={`Module ${m.number}`}
                title={m.title}
                body={m.tagline}
                meta={`${m.lessons} ${m.lessons === 1 ? "lesson" : "lessons"} · about ${m.time}`}
                why={joinWords(
                  (rec.because[m.id] ?? [])
                    .map(reasonById)
                    .filter((r): r is PathReason => Boolean(r) && answers.reasons.includes(r!.id))
                    .map((r) => r.title)
                )}
                price={`On its own: ${pounds(m.price.pence)}${m.price.example ? " (example)" : ""}`}
              />
            ))}
          </ol>

          {next.length > 0 && (
            <div className="mt-8 rounded-2xl bg-white/70 border border-sage-light/50 p-6">
              <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em] mb-3">When You Are Ready</p>
              <p className="font-body text-base text-muted leading-relaxed mb-4">
                {lead === "full"
                  ? "The full programme then carries on through:"
                  : "These follow on well, and are all included in the full programme:"}
              </p>
              <ul className="flex flex-wrap gap-2">
                {next.map((m) => (
                  <li key={m.id} className="font-body text-sm text-charcoal bg-white border border-grey-light px-4 py-2 rounded-full">
                    Module {m.number}: {m.title}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Ways to begin */}
        <div className="hidden md:grid gap-6 lg:sticky lg:top-28">
          {lead === "bundle" ? [bundleCard, fullCard] : [fullCard, bundleCard]}
          {anyExample && (
            <p className="font-body text-sm text-muted leading-relaxed">
              Prices marked “Example price” are placeholders while Laura and Esther confirm the final figures.
            </p>
          )}
        </div>
      </div>

      {/* Phones: the price stays in reach, and the ways to begin open in a sheet. */}
      {mounted &&
        createPortal(
          <div className="md:hidden fixed inset-x-0 bottom-0 z-30 bg-cream/95 backdrop-blur-sm border-t border-grey-light px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
            <div className="flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <p className="font-body text-xs text-sage-dark uppercase tracking-[0.2em] truncate">
                  {lead === "bundle" ? "Your Tailored Path" : "The Full Programme"}
                  {(lead === "bundle" ? bundleExample : fullPrice.example) ? " · Example" : ""}
                </p>
                <p className="flex items-baseline gap-2">
                  <span className="font-heading text-3xl font-light text-charcoal leading-none">
                    {pounds(lead === "bundle" ? bundleShown : fullPrice.pence)}
                  </span>
                  {lead === "bundle" && (
                    <span className="font-body text-sm text-muted">
                      <span className="sr-only">instead of </span>
                      <s>{pounds(oneByOne)}</s>
                    </span>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSheet(true)}
                aria-haspopup="dialog"
                className="shrink-0 inline-flex items-center justify-center gap-2 min-h-[52px] font-body text-sm bg-sage-dark text-cream px-6 rounded-full"
              >
                Ways to Begin
                <ArrowRight size={16} aria-hidden />
              </button>
            </div>
          </div>,
          document.body
        )}
      <BottomSheet open={sheet} onClose={() => setSheet(false)} eyebrow="No Pressure, No Timetable" title="Ways to Begin">
        <div className="grid gap-4">
          {consentNeeded && (
            <p className="font-body text-sm text-charcoal bg-white border border-sage-light rounded-xl px-4 py-3" role="alert">
              Please tick the box above the button to confirm you would like access straight away.
            </p>
          )}
          {lead === "bundle" ? [bundleCard, fullCard] : [fullCard, bundleCard]}
          {anyExample && (
            <p className="font-body text-sm text-muted leading-relaxed">
              Prices marked “Example price” are placeholders while Laura and Esther confirm the final figures.
            </p>
          )}
        </div>
      </BottomSheet>

      <div className="mt-12 md:mt-16 pt-10 border-t border-sage-light/60 grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
        <FootNote icon={Lock} title="Your Answers Stay With You">
          What you chose here is kept on this device only. It is never sent to us or shared with anyone.
        </FootNote>
        <FootNote icon={Clock} title="No Pressure, No Timetable">
          Begin when you are ready and move at your own pace. Your progress is saved as you go.
        </FootNote>
        <FootNote icon={MessagesSquare} title="Rather Talk First?">
          We offer a free 15-minute initial consultation.{" "}
          <Link href="/contact" className="text-sage-dark underline underline-offset-4 hover:text-charcoal">
            Get in touch
          </Link>
          .
        </FootNote>
      </div>

      <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-x-8 gap-y-2">
        <button
          type="button"
          onClick={onStartAgain}
          className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm text-sage-dark hover:text-charcoal transition-colors duration-200"
        >
          <RotateCcw size={15} aria-hidden />
          Change My Answers
        </button>
        <Link
          href="/couples-relationship-programme#modules"
          className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm text-sage-dark hover:text-charcoal transition-colors duration-200"
        >
          See Every Module
          <ArrowRight size={15} aria-hidden />
        </Link>
        <Link
          href="/login?next=/learn"
          className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm text-sage-dark hover:text-charcoal transition-colors duration-200"
        >
          Already a Member? Log In
        </Link>
      </div>
    </div>
  );
}

function PathStop({
  index,
  reduce,
  emblem,
  label,
  title,
  body,
  meta,
  why,
  price,
}: {
  index: number;
  reduce: boolean;
  emblem: React.ReactNode;
  label: string;
  title: string;
  body: string;
  meta?: string;
  why?: string;
  price?: string;
}) {
  return (
    <motion.li
      className="relative flex gap-3 md:gap-6 pb-4 md:pb-6 last:pb-0"
      initial={reduce ? false : { opacity: 0, y: 32 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.9, delay: 0.25 + index * 0.18, ease: EASE }}
    >
      <span className="relative z-10 shrink-0 rounded-full bg-sage-pale max-md:absolute max-md:-top-3 max-md:right-4 max-md:scale-[0.8] max-md:origin-top-right">{emblem}</span>
      <div className="flex-1 min-w-0 bg-white rounded-2xl border border-grey-light shadow-sm p-5 md:p-6">
        <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em] mb-1.5 max-md:pr-16">{label}</p>
        <h2 className="font-body text-lg md:text-xl font-medium text-charcoal mb-2 max-md:pr-16">{title}</h2>
        <p className="font-body text-base text-muted leading-relaxed">{body}</p>
        {why && (
          <p className="font-body text-sm text-sage-dark bg-sage-pale border border-sage-light/50 rounded-xl px-4 py-2.5 mt-4">
            Chosen because: {why}
          </p>
        )}
        {(meta || price) && (
          <p className="flex flex-wrap gap-x-5 gap-y-1 font-body text-sm text-muted mt-4">
            {meta && (
              <span className="inline-flex items-center gap-1.5">
                <Clock size={15} aria-hidden />
                {meta}
              </span>
            )}
            {price && <span>{price}</span>}
          </p>
        )}
      </div>
    </motion.li>
  );
}

function PriceCard({
  lead,
  eyebrow,
  title,
  was,
  wasLabel,
  now,
  saving,
  example,
  features,
  children,
}: {
  lead: boolean;
  eyebrow: string;
  title: string;
  was?: number;
  wasLabel: string;
  now: number;
  saving?: string;
  example: boolean;
  features: string[];
  children: React.ReactNode;
}) {
  return (
    <div className={`rounded-2xl p-6 md:p-8 ${lead ? "bg-white border border-sage-dark shadow-sm" : "bg-white/70 border border-grey-light"}`}>
      <div className="flex items-center justify-between gap-3 mb-3">
        <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em]">{eyebrow}</p>
        {example && (
          <span className="shrink-0 font-body text-xs text-charcoal bg-sage-pale border border-sage-light px-3 py-1 rounded-full">
            Example price
          </span>
        )}
      </div>
      <h2 className="font-heading text-3xl font-light text-charcoal">{title}</h2>
      <p className="flex flex-wrap items-baseline gap-x-3 mt-4">
        <span className="font-heading text-5xl font-light text-sage-dark">{pounds(now)}</span>
        {was !== undefined && (
          <span className="font-body text-base text-muted">
            <span className="sr-only">instead of </span>
            <s>{pounds(was)}</s> {wasLabel}
          </span>
        )}
      </p>
      {saving && <p className="font-body text-sm text-sage-dark mt-2">{saving}</p>}
      <ul className="mt-6 space-y-3">
        {features.map((f) => (
          <li key={f} className="flex gap-3 font-body text-sm text-muted leading-relaxed">
            <Check size={18} className="text-sage-dark shrink-0" aria-hidden />
            {f}
          </li>
        ))}
      </ul>
      <div className="mt-7">{children}</div>
      <p className="font-body text-xs text-muted mt-4">One payment, no subscription. One purchase covers you and your partner.</p>
    </div>
  );
}

/* The buy button, sent to the site's existing checkout. Until the price is
   confirmed, or while checkout is closed, it shows a calm note instead. */
function PathBuyForm({
  courseId,
  scope,
  moduleIds,
  pricePence,
  label,
  signupsOpen,
  primary,
}: {
  courseId: string;
  scope: "programme" | "bundle";
  moduleIds?: string[];
  pricePence: number | null;
  label: string;
  signupsOpen: boolean;
  primary: boolean;
}) {
  const uid = useId();
  if (pricePence === null || !signupsOpen) {
    return (
      <p className="font-body text-sm text-sage-dark bg-sage-pale border border-sage-light/50 px-6 py-3 rounded-full text-center">
        {pricePence === null ? "Opening soon · price to be confirmed" : `Opening soon · ${pounds(pricePence)}`}
      </p>
    );
  }
  const id = `start-now-${scope}-${uid}`;
  return (
    <form action={buyProgramme} className="space-y-4">
      <input type="hidden" name="courseId" value={courseId} />
      <input type="hidden" name="scope" value={scope} />
      <input type="hidden" name="from" value="start" />
      {moduleIds && <input type="hidden" name="moduleIds" value={moduleIds.join(",")} />}
      <label htmlFor={id} className="flex items-start gap-3 font-body text-sm text-muted leading-relaxed cursor-pointer">
        <input id={id} name="startNow" type="checkbox" required className="mt-1 h-5 w-5 shrink-0 accent-sage-dark" />
        <span>
          I would like access straight away, and I understand that once I start, I can no longer cancel for a
          refund under the 14-day cooling-off period.
        </span>
      </label>
      <button
        type="submit"
        className={
          primary
            ? "w-full inline-flex items-center justify-center gap-2 min-h-[44px] font-body text-sm bg-sage-dark text-cream px-8 py-4 rounded-full hover:bg-charcoal transition-colors duration-200"
            : "w-full inline-flex items-center justify-center gap-2 min-h-[44px] font-body text-sm border border-sage-dark text-sage-dark px-8 py-4 rounded-full hover:bg-sage-pale transition-colors duration-200"
        }
      >
        {label} · {pounds(pricePence)}
        <ArrowRight size={16} aria-hidden />
      </button>
    </form>
  );
}

function FootNote({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <span className="shrink-0 inline-flex items-center justify-center w-11 h-11 rounded-full bg-white text-sage-dark border border-sage-light/50">
        <Icon size={18} aria-hidden />
      </span>
      <div>
        <h3 className="font-body text-base font-medium text-charcoal mb-1">{title}</h3>
        <p className="font-body text-sm text-muted leading-relaxed">{children}</p>
      </div>
    </div>
  );
}
