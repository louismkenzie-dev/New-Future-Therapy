"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowRight, X } from "lucide-react";
import { getStoredConsent } from "@/lib/consent";

/* Invites members who open the programme on an iPhone to use the app
   instead. It only exists once the app has an App Store address: set
   NEXT_PUBLIC_IOS_APP_URL to that address and it appears; leave it unset
   and nothing is rendered. Dismissing it hides it for a week. */

const APP_URL = process.env.NEXT_PUBLIC_IOS_APP_URL ?? "";
const STORAGE_KEY = "nft-app-prompt-dismissed";
const QUIET_FOR_MS = 7 * 24 * 60 * 60 * 1000;
const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

function isIPhone() {
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac with a touch screen.
  return /iPhone|iPod|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

export default function GetTheAppPrompt() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // One thing at a time: wait until the cookie choice has been made.
    if (!APP_URL || !isIPhone() || getStoredConsent() === null) return;
    let dismissedAt = 0;
    try {
      dismissedAt = Number(localStorage.getItem(STORAGE_KEY) ?? 0);
    } catch {
      // Private browsing: show it, and simply forget the dismissal.
    }
    if (Date.now() - dismissedAt > QUIET_FOR_MS) setVisible(true);
  }, []);

  const dismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(STORAGE_KEY, String(Date.now()));
    } catch {
      // Nothing to remember it with.
    }
  };

  if (!APP_URL) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          aria-label="Get the New Future Therapy app"
          className="fixed inset-x-4 z-[95] bottom-[calc(84px+env(safe-area-inset-bottom))] md:bottom-6 md:left-auto md:right-6 md:max-w-sm print:hidden"
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 32 }}
          transition={{ duration: 0.9, ease: EASE_OUT }}
        >
          <div className="relative bg-white rounded-2xl border border-grey-light shadow-sm p-5 pr-14">
            <span className="block w-8 h-0.5 bg-sage mb-3" aria-hidden="true" />
            <h2 className="font-heading text-2xl font-light text-charcoal leading-tight mb-1.5">
              Your Programme Feels Best in Our App
            </h2>
            <p className="font-body text-base text-muted leading-relaxed mb-4">
              Your lessons, your progress and your reflections, in one calm place on your iPhone.
              There is no pressure. You can carry on here whenever you prefer.
            </p>
            <a
              href={APP_URL}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] font-body text-sm bg-sage-dark text-cream px-6 py-3 rounded-full hover:bg-charcoal transition-colors duration-200"
            >
              Get the App
              <ArrowRight size={16} />
            </a>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Not now"
              className="absolute top-2 right-2 flex items-center justify-center w-11 h-11 rounded-full text-muted hover:text-charcoal hover:bg-sage-pale transition-colors duration-200"
            >
              <X size={18} />
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
