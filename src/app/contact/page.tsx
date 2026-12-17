"use client";

import { useActionState } from "react";
import { motion } from "motion/react";
import { submitContactForm, type ContactFormState } from "@/app/actions/contact";
import PageHeader from "@/components/PageHeader";
import Reveal from "@/components/motion/Reveal";
import { CheckCircle, AlertCircle, ArrowRight, ChevronDown } from "lucide-react";
import { REFERRAL_SOURCES } from "@/lib/referralSources";
import { Checkbox } from "@/components/ui/checkbox";

const initialState: ContactFormState = { status: "idle" };

export default function ContactPage() {
  const [state, formAction, isPending] = useActionState(submitContactForm, initialState);

  return (
    <>
      <PageHeader
        eyebrow="Reach Out"
        title="Get in Touch"
        lede="We offer a free 15-minute initial consultation so you can find out more about how we work and whether we might be a good fit for you. There is no pressure and no commitment."
      />

      {/* Form + info */}
      <section className="py-20 px-6 bg-cream">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-5 gap-16">
          {/* Info column */}
          <Reveal className="lg:col-span-2">
            <h2 className="font-heading text-3xl font-light text-charcoal mb-6">
              What to Expect
            </h2>
            <div className="space-y-6 font-body text-sm text-muted leading-relaxed">
              <div>
                <p className="font-semibold text-charcoal mb-1">Free initial consultation</p>
                <p>
                  A brief 15-minute call to hear a little about what brings you
                  to therapy and to give you the chance to ask any questions.
                </p>
              </div>
              <div>
                <p className="font-semibold text-charcoal mb-1">No pressure</p>
                <p>
                  There is absolutely no obligation to proceed after an initial
                  consultation. We simply want you to feel informed and at ease.
                </p>
              </div>
              <div>
                <p className="font-semibold text-charcoal mb-1">Confidential &amp; secure</p>
                <p>
                  Everything you share with us is confidential and handled in
                  line with GDPR and the BACP Ethical Framework.
                </p>
              </div>
              <div>
                <p className="font-semibold text-charcoal mb-1">Everyone is welcome</p>
                <p>
                  Our clients range from 18 to 70 and beyond, across all
                  identities, orientations and backgrounds. No concern is too
                  small to bring to us.
                </p>
              </div>
              <div>
                <p className="font-semibold text-charcoal mb-1">Response time</p>
                <p>
                  We aim to respond to all enquiries within two working days.
                </p>
              </div>
            </div>

            <div className="mt-10 p-6 bg-sage-pale rounded-xl border border-sage-light/50">
              <p className="font-body text-xs text-sage-dark uppercase tracking-widest mb-2">
                Based in
              </p>
              <p className="font-heading text-xl text-charcoal">
                Wakefield &amp; Online
              </p>
              <p className="font-body text-sm text-muted mt-2">
                We offer sessions in person and via secure video call, so
                geography is never a barrier to getting support.
              </p>
            </div>
          </Reveal>

          {/* Form column */}
          <Reveal delay={0.15} className="lg:col-span-3">
            {state.status === "success" ? (
              <motion.div
                className="flex flex-col items-start gap-4 p-10 bg-sage-pale rounded-2xl border border-sage-light"
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              >
                <CheckCircle size={40} className="text-sage" />
                <h3 className="font-heading text-3xl font-light text-charcoal">
                  Message received
                </h3>
                <p className="font-body text-base text-muted leading-relaxed">
                  {state.message}
                </p>
              </motion.div>
            ) : (
              <form action={formAction} className="space-y-6">
                {/* Spam trap: hidden from people and screen readers; bots fill it in. */}
                <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
                  <label htmlFor="website">Leave this field empty</label>
                  <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="name" className="block font-body text-xs text-muted uppercase tracking-widest mb-2">
                      Name <span className="text-sage">*</span>
                    </label>
                    <input
                      id="name"
                      name="name"
                      type="text"
                      required
                      className="w-full font-body text-sm text-charcoal bg-white border border-grey-light rounded-lg px-4 py-3 focus:outline-none focus:border-sage transition-colors duration-200"
                      placeholder="Your full name"
                    />
                  </div>
                  <div>
                    <label htmlFor="email" className="block font-body text-xs text-muted uppercase tracking-widest mb-2">
                      Email <span className="text-sage">*</span>
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      required
                      className="w-full font-body text-sm text-charcoal bg-white border border-grey-light rounded-lg px-4 py-3 focus:outline-none focus:border-sage transition-colors duration-200"
                      placeholder="your@email.com"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="phone" className="block font-body text-xs text-muted uppercase tracking-widest mb-2">
                      Phone <span className="text-grey-mid">(optional)</span>
                    </label>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      className="w-full font-body text-sm text-charcoal bg-white border border-grey-light rounded-lg px-4 py-3 focus:outline-none focus:border-sage transition-colors duration-200"
                      placeholder="+44 7700 000000"
                    />
                  </div>
                  <div>
                    <label htmlFor="pronouns" className="block font-body text-xs text-muted uppercase tracking-widest mb-2">
                      Pronouns <span className="text-grey-mid">(optional)</span>
                    </label>
                    <input
                      id="pronouns"
                      name="pronouns"
                      type="text"
                      className="w-full font-body text-sm text-charcoal bg-white border border-grey-light rounded-lg px-4 py-3 focus:outline-none focus:border-sage transition-colors duration-200"
                      placeholder="e.g. she/her, he/him, they/them"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="referral" className="block font-body text-xs text-muted uppercase tracking-widest mb-2">
                    How did you hear about us?
                  </label>
                  <div className="relative">
                    <select
                      id="referral"
                      name="referral"
                      className="peer w-full appearance-none font-body text-sm text-charcoal bg-white border border-grey-light rounded-lg pl-4 pr-11 py-3 cursor-pointer hover:border-sage-light focus:outline-none focus:border-sage transition-colors duration-300"
                    >
                      <option value="">Please select…</option>
                      {REFERRAL_SOURCES.map((source) => (
                        <option key={source.value} value={source.value}>
                          {source.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={18}
                      aria-hidden="true"
                      className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted peer-focus:text-sage-dark transition-colors duration-300"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="message" className="block font-body text-xs text-muted uppercase tracking-widest mb-2">
                    Message <span className="text-sage">*</span>
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    required
                    rows={5}
                    className="w-full font-body text-sm text-charcoal bg-white border border-grey-light rounded-lg px-4 py-3 focus:outline-none focus:border-sage transition-colors duration-200 resize-none"
                    placeholder="Tell us a little about what brings you to therapy, or any questions you have…"
                  />
                </div>

                {/* UK GDPR consent — the privacy policy promises an explicit
                    tick-box before any personal data is processed. */}
                <div className="flex items-start gap-3 p-4 bg-sage-pale/60 rounded-lg border border-sage-light/50">
                  <Checkbox id="consent" name="consent" required className="mt-0.5" />
                  <label
                    htmlFor="consent"
                    className="font-body text-sm text-muted leading-relaxed cursor-pointer"
                  >
                    I consent to NewFuture Therapy processing the information I
                    have provided in order to respond to my enquiry, as
                    described in the{" "}
                    <a
                      href="/privacy-policy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sage-dark underline underline-offset-2 hover:text-charcoal transition-colors duration-200"
                    >
                      Privacy &amp; Data Protection Policy
                    </a>
                    . <span className="text-sage">*</span>
                  </label>
                </div>

                {state.status === "error" && (
                  <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
                    <AlertCircle size={18} className="text-red-500 shrink-0" />
                    <p className="font-body text-sm text-red-600">{state.message}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-2 font-body text-sm bg-sage-dark text-cream px-8 py-4 rounded-full hover:bg-charcoal transition-colors duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isPending ? "Sending…" : "Send Message"}
                  {!isPending && <ArrowRight size={16} />}
                </button>

                <p className="font-body text-xs text-muted">
                  Your details are encrypted, stored securely and handled in
                  accordance with UK GDPR and the BACP Ethical Framework. You
                  can withdraw consent at any time — see our{" "}
                  <a
                    href="/privacy-policy"
                    className="text-sage-dark underline underline-offset-2 hover:text-charcoal transition-colors duration-200"
                  >
                    privacy policy
                  </a>
                  .
                </p>
              </form>
            )}
          </Reveal>
        </div>
      </section>
    </>
  );
}
