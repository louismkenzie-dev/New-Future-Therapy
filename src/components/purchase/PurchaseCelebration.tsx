"use client";

import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  HeartHandshake,
  Link2,
  NotebookPen,
  PenLine,
  ShieldCheck,
  Smartphone,
  Users,
} from "lucide-react";
import { createPartnerInvite, type InviteFormState } from "@/app/actions/couples";
import type { CelebrationSummary } from "@/lib/billing/celebration";

/* The "upgrade moment": shown once, straight after Stripe has confirmed a
   payment (the page only renders this for a paid session that belongs to
   the member). Two acts:

   1. Celebration (deep sage band): a ring draws itself, a tick settles
      inside, soft light breathes outward and leaves drift upward. It holds
      for a few seconds so it is unmistakable that the payment went
      through, then lifts away like the site's intro curtain.
   2. Guided welcome (cream): what is now open, how the programme works,
      your partner, and the first step, ending on "Begin".

   Motion is the site's "slow exhale": no bounce, no spin, no zoom-in.
   Reduced motion: everything appears in place, and the pause still holds. */

const EXHALE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** How long the celebration holds before moving on by itself (ms). */
const HOLD_MS = 6500;
const HOLD_MS_REDUCED = 5000;
/** When the Continue button appears, for anyone ready sooner (ms). */
const CONTINUE_AT_MS = 3400;

const SEEN_PREFIX = "nft-purchase-celebrated:";

/* Leaves rising through the band: left %, size px, delay s, duration s, drift px. */
const LEAVES = [
  [6, 18, 2.0, 9.5, 30],
  [14, 12, 3.1, 8.0, -24],
  [23, 22, 2.4, 10.5, 18],
  [33, 14, 4.0, 8.5, -16],
  [42, 10, 2.8, 9.0, 22],
  [57, 16, 3.5, 10.0, -28],
  [66, 24, 2.2, 11.0, 20],
  [75, 12, 4.3, 8.5, -18],
  [84, 20, 2.6, 9.5, 26],
  [93, 14, 3.8, 10.0, -20],
] as const;

function LeafGlyph({ size, className }: { size: number; className?: string }) {
  return (
    <svg width={size} height={size * 1.22} viewBox="0 0 180 220" fill="none" aria-hidden="true" className={className}>
      <path d="M90 200 C20 150 10 80 90 20 C170 80 160 150 90 200Z" fill="currentColor" />
      <line x1="90" y1="200" x2="90" y2="20" stroke="#3A5A40" strokeWidth="6" strokeOpacity="0.5" />
    </svg>
  );
}

/* ---------------------------------------------------------------------- */
/* Act one: the celebration                                                */
/* ---------------------------------------------------------------------- */

function Celebration({
  summary,
  reduced,
  onContinue,
}: {
  summary: CelebrationSummary;
  reduced: boolean;
  onContinue: () => void;
}) {
  const [showContinue, setShowContinue] = useState(reduced);
  const hold = reduced ? HOLD_MS_REDUCED : HOLD_MS;
  const t = (s: number) => (reduced ? 0 : s); // delays collapse when reduced
  const d = (s: number) => (reduced ? 0 : s); // durations too

  useEffect(() => {
    const show = setTimeout(() => setShowContinue(true), reduced ? 0 : CONTINUE_AT_MS);
    const go = setTimeout(onContinue, hold);
    return () => {
      clearTimeout(show);
      clearTimeout(go);
    };
  }, [hold, onContinue, reduced]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-sage-dark flex items-center justify-center px-6">
      {/* Soft light, breathing slowly behind everything */}
      <motion.div
        aria-hidden
        className="absolute -top-40 -left-32 w-[36rem] h-[36rem] rounded-full bg-sage/40 blur-3xl"
        initial={{ opacity: 0 }}
        animate={reduced ? { opacity: 0.8 } : { opacity: [0, 0.9, 0.6, 0.9] }}
        transition={{ duration: d(9), ease: "easeInOut", times: [0, 0.3, 0.65, 1] }}
      />
      <motion.div
        aria-hidden
        className="absolute -bottom-48 -right-24 w-[40rem] h-[40rem] rounded-full bg-sage-light/20 blur-3xl"
        initial={{ opacity: 0 }}
        animate={reduced ? { opacity: 0.8 } : { opacity: [0, 0.8, 0.5, 0.8] }}
        transition={{ duration: d(10), ease: "easeInOut", times: [0, 0.35, 0.7, 1], delay: t(0.4) }}
      />

      {/* Leaves drifting upward */}
      {!reduced &&
        LEAVES.map(([left, size, delay, duration, drift], i) => (
          <motion.div
            key={i}
            aria-hidden
            className="absolute bottom-0 text-sage-light"
            style={{ left: `${left}%` }}
            initial={{ y: 40, x: 0, opacity: 0, rotate: i % 2 ? -18 : 14 }}
            animate={{
              y: "-105vh",
              x: [0, drift, -drift / 2, drift / 3],
              opacity: [0, 0.35, 0.3, 0],
              rotate: i % 2 ? [-18, 6, -10] : [14, -8, 10],
            }}
            transition={{ duration, delay, ease: "linear", times: [0, 0.15, 0.75, 1] }}
          >
            <LeafGlyph size={size} />
          </motion.div>
        ))}

      <div className="relative z-10 flex flex-col items-center text-center max-w-xl">
        {/* The mark: ring draws, tick settles, light breathes outward */}
        <div className="relative w-36 h-36 md:w-40 md:h-40 mb-10" aria-hidden>
          {!reduced &&
            [0, 1].map((n) => (
              <motion.span
                key={n}
                className="absolute inset-0 rounded-full border border-sage-light/60"
                initial={{ opacity: 0, scale: 1 }}
                animate={{ opacity: [0, 0.55, 0], scale: [1, 1.7, 2.1] }}
                transition={{ duration: 2.8, delay: 2.0 + n * 1.3, ease: EXHALE }}
              />
            ))}
          <motion.span
            className="absolute inset-3 rounded-full bg-sage/35"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: d(1.2), delay: t(1.3), ease: EXHALE }}
          />
          <svg viewBox="0 0 160 160" className="absolute inset-0 w-full h-full -rotate-90">
            <motion.circle
              cx="80"
              cy="80"
              r="72"
              stroke="#C4D9C6"
              strokeWidth="2.5"
              fill="none"
              strokeLinecap="round"
              initial={{ pathLength: reduced ? 1 : 0, opacity: reduced ? 1 : 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ pathLength: { duration: d(1.5), delay: t(0.5), ease: [0.65, 0, 0.35, 1] }, opacity: { duration: d(0.3), delay: t(0.5) } }}
            />
          </svg>
          <svg viewBox="0 0 160 160" className="absolute inset-0 w-full h-full">
            <motion.path
              d="M52 82 L72 101 L110 60"
              stroke="#F5F3EF"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              initial={{ pathLength: reduced ? 1 : 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: d(0.7), delay: t(1.75), ease: EXHALE }}
            />
          </svg>
        </div>

        <motion.p
          className="font-body text-xs text-sage-light uppercase tracking-[0.3em] mb-5"
          initial={{ opacity: 0, y: reduced ? 0 : 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: d(0.9), delay: t(2.1), ease: EXHALE }}
        >
          Payment confirmed
        </motion.p>
        <motion.h2
          id="celebration-title"
          className="font-heading text-5xl md:text-6xl font-light text-cream leading-[1.05] mb-6"
          initial={{ opacity: 0, y: reduced ? 0 : 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: d(1.1), delay: t(2.35), ease: EXHALE }}
        >
          Welcome to your programme
        </motion.h2>
        <motion.p
          className="font-body text-base md:text-lg text-sage-pale leading-relaxed"
          initial={{ opacity: 0, y: reduced ? 0 : 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: d(0.9), delay: t(2.7), ease: EXHALE }}
        >
          {summary.purchaseLabel}
          {summary.amountLabel && <span className="text-sage-light"> · {summary.amountLabel} paid</span>}
        </motion.p>
        <motion.p
          className="font-body text-sm text-sage-light leading-relaxed mt-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: d(0.9), delay: t(3.0), ease: EXHALE }}
        >
          {summary.receiptEmail
            ? `Your receipt is on its way to ${summary.receiptEmail}.`
            : "Your receipt is on its way by email."}
        </motion.p>

        <div className="h-24 mt-10 flex flex-col items-center">
          <AnimatePresence>
            {showContinue && (
              <motion.div
                className="flex flex-col items-center gap-4"
                initial={{ opacity: 0, y: reduced ? 0 : 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: d(0.9), ease: EXHALE }}
              >
                <button
                  type="button"
                  onClick={onContinue}
                  className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm bg-cream text-sage-dark px-7 py-3 rounded-full hover:bg-sage-pale transition-colors duration-300"
                >
                  Let us show you around
                  <ArrowRight size={16} aria-hidden />
                </button>
                {/* A hairline that fills as the pause runs out */}
                <span className="block w-32 h-px bg-sage-light/25 overflow-hidden rounded-full" aria-hidden>
                  <motion.span
                    className="block h-full bg-sage-light origin-left"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: (hold - (reduced ? 0 : CONTINUE_AT_MS)) / 1000, ease: "linear" }}
                  />
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Act two: the guided welcome                                             */
/* ---------------------------------------------------------------------- */

const primaryButton =
  "inline-flex items-center justify-center gap-2 min-h-[44px] whitespace-nowrap font-body text-sm bg-sage-dark text-cream px-6 py-3 rounded-full hover:bg-charcoal transition-colors duration-300 disabled:opacity-60";
const quietButton =
  "inline-flex items-center justify-center gap-2 min-h-[44px] font-body text-sm border border-grey-light text-charcoal px-6 py-3 rounded-full hover:border-sage-light hover:text-sage-dark transition-colors duration-300";

function StepOpened({ summary }: { summary: CelebrationSummary }) {
  return (
    <>
      <p className="font-body text-base text-muted leading-relaxed mb-6">
        Everything below is open in your account now, on the website and in the app. Return to any lesson
        whenever you need it.
      </p>
      <ul className="space-y-3">
        {summary.opened.map((m, i) => (
          <motion.li
            key={m.id}
            className="flex items-center gap-4 bg-sage-pale border border-sage-light/50 rounded-xl px-5 py-3.5"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15 + Math.min(i, 6) * 0.08, ease: EXHALE }}
          >
            <CheckCircle2 size={20} className="text-sage-dark shrink-0" aria-hidden />
            <span className="font-body text-base text-charcoal flex-1">{m.label}</span>
            <span className="font-body text-sm text-muted shrink-0">
              {m.lessons} {m.lessons === 1 ? "lesson" : "lessons"}
            </span>
          </motion.li>
        ))}
      </ul>
    </>
  );
}

const HOW_IT_WORKS = [
  {
    icon: BookOpen,
    title: "Short lessons, at your pace",
    body: "Each module is a set of lessons with video and reading. Take one at a time, pause whenever you like, and pick up where you left off.",
  },
  {
    icon: PenLine,
    title: "Questions for you",
    body: "Private reflections for you alone. Nobody else sees what you write unless you choose to share it.",
  },
  {
    icon: Users,
    title: "Questions together",
    body: "Conversations to have with your partner. You each answer in your own space, then see your answers side by side.",
  },
  {
    icon: NotebookPen,
    title: "Our journey",
    body: "A journal for the moments that matter along the way, so you can look back on how far you have come.",
  },
];

function StepHowItWorks() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {HOW_IT_WORKS.map(({ icon: Icon, title, body }, i) => (
        <motion.li
          key={title}
          className="bg-white border border-grey-light rounded-xl p-5"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.15 + i * 0.08, ease: EXHALE }}
        >
          <span className="block w-8 h-0.5 bg-sage mb-4" aria-hidden />
          <Icon size={20} className="text-sage-dark mb-3" aria-hidden />
          <p className="font-body text-base font-medium text-charcoal mb-1.5">{title}</p>
          <p className="font-body text-sm text-muted leading-relaxed">{body}</p>
        </motion.li>
      ))}
    </ul>
  );
}

function StepPartner({ summary }: { summary: CelebrationSummary }) {
  const [state, formAction, pending] = useActionState<InviteFormState, FormData>(createPartnerInvite, {
    status: "idle",
  });
  const [copied, setCopied] = useState(false);
  const { partner } = summary;

  if (partner.status === "active") {
    return (
      <div className="flex items-start gap-4 bg-sage-pale border border-sage-light/50 rounded-xl p-5">
        <HeartHandshake size={22} className="text-sage-dark shrink-0 mt-0.5" aria-hidden />
        <p className="font-body text-base text-charcoal leading-relaxed">
          You are already linked with {partner.name ?? "your partner"}. Each of you keeps your own private space,
          and you choose, reflection by reflection, what to share.
        </p>
      </div>
    );
  }

  const copy = async () => {
    if (!state.inviteUrl) return;
    try {
      await navigator.clipboard.writeText(state.inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // The link stays selectable in the field below.
    }
  };

  return (
    <>
      <p className="font-body text-base text-muted leading-relaxed mb-6">
        The programme is designed to be taken side by side. Create a private link and send it to your partner
        however you prefer. When they join, you each keep your own private space, and you choose what to share.
        You can also do this later from My account.
      </p>
      {state.status === "success" && state.inviteUrl ? (
        <div className="space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={state.inviteUrl}
              onFocus={(e) => e.currentTarget.select()}
              aria-label="Partner invitation link"
              className="w-full min-h-[44px] bg-white border border-grey-light rounded-lg px-4 font-body text-sm text-charcoal focus:outline-none focus:border-sage"
            />
            <button type="button" onClick={copy} className={`${primaryButton} shrink-0`}>
              {copied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <p className="font-body text-sm text-sage-dark" role="status">
            {state.message ?? "Your invitation link is ready."}
          </p>
        </div>
      ) : (
        <form action={formAction}>
          {state.status === "error" && (
            <p className="font-body text-sm text-red-700 mb-4" role="alert">
              {state.message}
            </p>
          )}
          <button type="submit" disabled={pending} className={primaryButton}>
            <Link2 size={15} aria-hidden />
            {pending
              ? "Creating your link…"
              : partner.status === "pending"
                ? "Create a fresh invitation link"
                : "Create an invitation link"}
          </button>
        </form>
      )}
    </>
  );
}

function StepBegin({ summary }: { summary: CelebrationSummary }) {
  return (
    <>
      {summary.agreed ? (
        <p className="font-body text-base text-muted leading-relaxed mb-6">
          You are all set. There is no rush: many people find a regular, unhurried time each week works well, and
          you can stop after any lesson. When you are ready, your first lesson is waiting.
        </p>
      ) : (
        <>
          <p className="font-body text-base text-muted leading-relaxed mb-6">
            One last thing before your first lesson. Each partner reads and agrees to the Couples Participation
            Agreement in their own account. It explains that the programme is educational rather than counselling,
            what stays private, and how we look after each other.
          </p>
          <div className="flex items-start gap-4 bg-sage-pale border border-sage-light/50 rounded-xl p-5 mb-6">
            <ShieldCheck size={22} className="text-sage-dark shrink-0 mt-0.5" aria-hidden />
            <p className="font-body text-sm text-charcoal leading-relaxed">
              Once you agree, we take you straight into your first lesson.
            </p>
          </div>
        </>
      )}
      {summary.appUrl && (
        <a
          href={summary.appUrl}
          className="flex items-center gap-4 bg-white border border-grey-light rounded-xl p-5 hover:border-sage-light transition-colors duration-300"
        >
          <Smartphone size={22} className="text-sage-dark shrink-0" aria-hidden />
          <span className="font-body text-sm text-charcoal leading-relaxed">
            Prefer your phone? Sign in to the NewFuture Wellbeing app with the same account.
          </span>
        </a>
      )}
    </>
  );
}

/* ---------------------------------------------------------------------- */

export default function PurchaseCelebration({ summary }: { summary: CelebrationSummary }) {
  const router = useRouter();
  const reducedPref = useReducedMotion();
  const reduced = Boolean(reducedPref);
  const [phase, setPhase] = useState<"hidden" | "celebrate" | "welcome" | "done">("hidden");
  const [step, setStep] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Show once per payment, and take purchased=1 out of the address so a
  // refresh or a shared link does not replay it.
  useEffect(() => {
    const key = `${SEEN_PREFIX}${summary.sessionId}`;
    let seen = false;
    try {
      seen = localStorage.getItem(key) !== null;
      localStorage.setItem(key, String(Date.now()));
    } catch {
      // Private browsing: show it this once.
    }
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${window.location.hash}`);
    if (!seen) setPhase("celebrate");
  }, [summary.sessionId]);

  // Keep the page behind still while the moment is on screen.
  useEffect(() => {
    if (phase !== "celebrate" && phase !== "welcome") return;
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = before;
    };
  }, [phase]);

  const toWelcome = useCallback(() => setPhase((p) => (p === "celebrate" ? "welcome" : p)), []);

  const steps = [
    { eyebrow: "What is now open", title: "Your programme is ready", body: <StepOpened summary={summary} /> },
    { eyebrow: "How it works", title: "Growth begins with understanding", body: <StepHowItWorks /> },
    ...(summary.partner.canInvite || summary.partner.status === "active"
      ? [{ eyebrow: "Your partner", title: "Learn side by side", body: <StepPartner summary={summary} /> }]
      : []),
    {
      eyebrow: "Your first step",
      title: summary.agreed ? "Whenever you are ready" : "One last step",
      body: <StepBegin summary={summary} />,
    },
  ];
  const last = step === steps.length - 1;
  const agreementHref = `/learn/agreement?next=${encodeURIComponent(summary.beginHref)}`;
  const finishHref = summary.agreed ? summary.beginHref : agreementHref;

  // Move focus to each new step's heading, for keyboard and screen readers.
  useEffect(() => {
    if (phase === "welcome") headingRef.current?.focus();
  }, [phase, step]);

  const closeToProgramme = () => {
    if (summary.agreed) setPhase("done");
    else router.push(agreementHref);
  };

  return (
    <AnimatePresence>
      {(phase === "celebrate" || phase === "welcome") && (
        <motion.div
          key="upgrade-moment"
          role="dialog"
          aria-modal="true"
          aria-labelledby={phase === "celebrate" ? "celebration-title" : "welcome-title"}
          className="fixed inset-0 z-[120] bg-cream"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.6, ease: EXHALE }}
        >
          {/* Act two sits underneath; the celebration lifts off it */}
          {phase === "welcome" && (
            <div className="absolute inset-0 overflow-y-auto overscroll-contain">
              <div className="min-h-full flex flex-col items-center justify-center px-5 py-10 md:py-16">
                <div className="w-full max-w-2xl">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex gap-1.5" aria-hidden>
                      {steps.map((_, i) => (
                        <span
                          key={i}
                          className={`h-1 rounded-full transition-all duration-500 ${
                            i === step ? "w-10 bg-sage-dark" : i < step ? "w-6 bg-sage" : "w-6 bg-grey-light"
                          }`}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={closeToProgramme}
                      className="min-h-[44px] px-2 font-body text-sm text-muted hover:text-charcoal transition-colors duration-300"
                    >
                      {summary.agreed ? "Skip for now" : "Skip to the agreement"}
                    </button>
                  </div>

                  <div className="bg-white border border-grey-light rounded-2xl shadow-sm p-6 sm:p-8 md:p-10">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={step}
                        initial={{ opacity: 0, x: reduced ? 0 : 32 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: reduced ? 0 : -24 }}
                        transition={{ duration: reduced ? 0 : 0.6, ease: EXHALE }}
                      >
                        <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em] mb-3">
                          Step {step + 1} of {steps.length} · {steps[step].eyebrow}
                        </p>
                        <h2
                          id="welcome-title"
                          ref={headingRef}
                          tabIndex={-1}
                          className="font-heading text-4xl md:text-5xl font-light text-charcoal leading-tight mb-6 outline-none focus:outline-none focus-visible:outline-none"
                          style={{ outline: "none" }}
                        >
                          {steps[step].title}
                        </h2>
                        {steps[step].body}
                      </motion.div>
                    </AnimatePresence>

                    <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 mt-10 pt-6 border-t border-grey-light">
                      {step > 0 ? (
                        <button type="button" onClick={() => setStep((s) => s - 1)} className={quietButton}>
                          <ArrowLeft size={16} aria-hidden />
                          Back
                        </button>
                      ) : (
                        <span className="hidden sm:block" />
                      )}
                      {last ? (
                        <a href={finishHref} className={primaryButton}>
                          {summary.agreed ? summary.beginLabel : "Read the agreement"}
                          <ArrowRight size={16} aria-hidden />
                        </a>
                      ) : (
                        <button type="button" onClick={() => setStep((s) => s + 1)} className={primaryButton}>
                          Next
                          <ArrowRight size={16} aria-hidden />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <AnimatePresence>
            {phase === "celebrate" && (
              <motion.div
                key="celebrate"
                className="absolute inset-0 z-10"
                aria-live="polite"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { y: "-100%" }}
                transition={{ duration: reduced ? 0 : 1.1, ease: EXHALE }}
              >
                <Celebration summary={summary} reduced={reduced} onContinue={toWelcome} />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
