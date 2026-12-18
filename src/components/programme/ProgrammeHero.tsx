"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check, Lock, Sparkles } from "lucide-react";
import Parallax from "@/components/motion/Parallax";
import FloatingLeaves from "@/components/FloatingLeaves";
import { useAuthStatus } from "@/components/auth/useAuthStatus";
import { riseStyle } from "@/lib/rise";
import { START_PATH } from "@/lib/billing/bundles";
import HeroVideo from "./HeroVideo";
import type { PlaybackTokens } from "@/lib/mux";

/* The opening of the programme page: the centred sage-pale header band the
   rest of the site uses (eyebrow, serif title, lede), built around Laura and
   Esther's welcome video with a few cards drifting around it. On a phone
   the video comes straight after the title, nearly edge to edge, so it is
   on the first screen. The words use the CSS rise so they are there at
   first paint. */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const TITLE = ["Find", "Your", "Way", "Back", "to", "Each", "Other"];

const PROMISES = ["Registered with BACP", "One payment, no subscription", "One purchase covers you both"];

export default function ProgrammeHero({
  imageSrc,
  imageAlt,
  remoteImage,
  playbackId,
  tokens,
  videoTitle,
}: {
  imageSrc: string;
  imageAlt: string;
  remoteImage: boolean;
  playbackId?: string;
  tokens?: PlaybackTokens;
  videoTitle: string;
}) {
  const signedIn = useAuthStatus();
  const reduce = useReducedMotion();
  const drift = (seconds: number, distance: number) =>
    reduce
      ? {}
      : {
          animate: { y: [0, -distance, 0] },
          transition: { duration: seconds, repeat: Infinity, ease: "easeInOut" as const },
        };

  return (
    <section className="relative bg-sage-pale px-6 pt-10 md:pt-14 pb-16 md:pb-24 overflow-hidden">
      <FloatingLeaves />
      <span className="pointer-events-none absolute -left-40 top-10 w-[30rem] h-[30rem] rounded-full bg-sage-light/40 blur-3xl" aria-hidden />
      <span className="pointer-events-none absolute -right-32 bottom-0 w-[26rem] h-[26rem] rounded-full bg-cream blur-3xl" aria-hidden />

      <div className="relative flex flex-col">
        <div className="order-1 max-w-4xl mx-auto w-full text-center">
          <p className="nf-rise font-body text-xs md:text-sm text-sage-dark uppercase tracking-[0.25em] mb-4 md:mb-5" style={riseStyle(0, 16, 0.7)}>
            The Couples Relationship Programme
          </p>
          <h1 className="font-heading text-[2.75rem] sm:text-6xl md:text-7xl font-light text-charcoal leading-[1.05]">
            {TITLE.map((word, i) => (
              <span key={i} className="inline-block overflow-hidden align-bottom pb-[0.14em] -mb-[0.14em] mx-[0.11em]">
                <span className="nf-word inline-block" style={riseStyle(0.1 + i * 0.07, 0, 1)}>
                  {word}
                </span>
              </span>
            ))}
          </h1>
        </div>

        <p
          className="order-4 md:order-2 nf-rise font-body text-base md:text-lg text-muted leading-relaxed max-w-2xl mx-auto text-center mt-7"
          style={riseStyle(0.6, 16, 0.8)}
        >
          An online programme from Laura and Esther, couples therapists registered with BACP, for
          individuals and couples who want to understand themselves, each other and the patterns between
          them. Video lessons, private reflections and guided conversations, taken at your own pace.
        </p>

        <div className="order-3 max-w-4xl mx-auto w-full text-center">
          <div className="nf-rise flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center mt-6 md:mt-10" style={riseStyle(0.75, 16, 0.8)}>
            <Link
              href={START_PATH}
              className="inline-flex items-center justify-center gap-2 min-h-[52px] font-body text-sm bg-sage-dark text-cream px-8 py-4 rounded-full hover:bg-charcoal transition-colors duration-200"
            >
              Find your starting point
              <ArrowRight size={16} aria-hidden />
            </Link>
            <Link
              href={signedIn ? "/learn" : "/login?next=/learn"}
              className="inline-flex items-center justify-center gap-2 min-h-[52px] font-body text-sm bg-white/70 border border-grey-light text-charcoal px-8 py-4 rounded-full hover:border-sage-light hover:text-sage-dark transition-colors duration-200"
            >
              {signedIn ? "Continue your programme" : "Log in"}
            </Link>
          </div>
          <p className="nf-rise font-body text-sm text-muted mt-4 md:mt-5" style={riseStyle(0.85, 12, 0.8)}>
            Three short questions, about a minute, and no account needed.
          </p>
        </div>

        <ul
          className="order-5 md:order-4 nf-rise flex flex-col items-start sm:flex-row sm:flex-wrap sm:items-center sm:justify-center gap-x-7 gap-y-2.5 mt-7 md:mt-8 mx-auto"
          style={riseStyle(0.95, 12, 0.8)}
        >
          {PROMISES.map((p) => (
            <li key={p} className="inline-flex items-center gap-2 font-body text-sm text-charcoal">
              <Check size={16} className="text-sage-dark" aria-hidden />
              {p}
            </li>
          ))}
        </ul>

      {/* The welcome video, with cards drifting around it */}
      <div className="order-2 md:order-5 relative w-full max-w-6xl mx-auto mt-7 md:mt-14">
        <motion.div
          className="-mx-3 sm:mx-auto max-w-5xl"
          initial={reduce ? false : { opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.1, delay: 0.5, ease: EASE }}
        >
          <HeroVideo
            playbackId={playbackId}
            tokens={tokens}
            title={videoTitle}
            poster={imageSrc}
            posterAlt={imageAlt}
            remotePoster={remoteImage}
          />
        </motion.div>

        {/* Left: a check-in card */}
        <Parallax speed={-0.12} className="hidden 2xl:block absolute -left-52 top-28 z-10">
          <motion.div
            initial={reduce ? false : { opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.9, delay: 1.5, ease: EASE }}
          >
            <motion.div {...drift(9, 10)} className="w-48 bg-white rounded-2xl border border-grey-light shadow-sm p-5 text-left">
              <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em] mb-3">Relationship check-in</p>
              {[
                { label: "How am I?", to: 0.72 },
                { label: "How are we?", to: 0.58 },
              ].map((row, i) => (
                <div key={row.label} className="mb-3 last:mb-0">
                  <p className="font-body text-sm text-charcoal mb-1.5">{row.label}</p>
                  <span className="block h-1.5 rounded-full bg-sage-pale overflow-hidden">
                    <motion.span
                      className="block h-full rounded-full bg-sage origin-left"
                      initial={reduce ? false : { scaleX: 0.15 }}
                      animate={{ scaleX: row.to }}
                      transition={{ duration: 2.2, delay: 2 + i * 0.4, ease: EASE }}
                    />
                  </span>
                </div>
              ))}
            </motion.div>
          </motion.div>
        </Parallax>

        {/* Right: privacy, and the tailored path */}
        <Parallax speed={-0.2} className="hidden lg:block absolute right-10 -top-6 z-10">
          <motion.div
            initial={reduce ? false : { opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.9, delay: 1.7, ease: EASE }}
          >
            <motion.div {...drift(11, 12)} className="inline-flex items-center gap-2.5 bg-white rounded-full border border-grey-light shadow-sm pl-3 pr-5 py-2.5">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-sage-pale text-sage-dark">
                <Lock size={15} aria-hidden />
              </span>
              <span className="font-body text-sm text-charcoal">Private to you</span>
            </motion.div>
          </motion.div>
        </Parallax>
        <Parallax speed={-0.08} className="hidden 2xl:block absolute -right-52 bottom-24 z-10">
          <motion.div
            initial={reduce ? false : { opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.9, delay: 1.9, ease: EASE }}
          >
            <motion.div {...drift(10, 9)} className="w-48 bg-sage-dark rounded-2xl shadow-sm p-5 text-left">
              <p className="inline-flex items-center gap-2 font-body text-xs text-sage-light uppercase tracking-[0.25em] mb-2">
                <Sparkles size={14} aria-hidden />
                Tailored to you
              </p>
              <p className="font-heading text-xl font-light text-cream leading-snug">
                A path of modules chosen for where you are now
              </p>
            </motion.div>
          </motion.div>
        </Parallax>
      </div>
      </div>
    </section>
  );
}
