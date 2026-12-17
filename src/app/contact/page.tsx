"use client";

import { useActionState } from "react";
import { motion } from "motion/react";
import { submitContactForm, type ContactFormState } from "@/app/actions/contact";
import PageHeader from "@/components/PageHeader";
import Reveal from "@/components/motion/Reveal";
import { CheckCircle, AlertCircle, ArrowRight } from "lucide-react";
import { REFERRAL_SOURCES } from "@/lib/referralSources";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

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
                    <Label htmlFor="name">
                      Name <span className="text-sage">*</span>
                    </Label>
                    <Input
                      id="name"
                      name="name"
                      type="text"
                      required
                      placeholder="Your full name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">
                      Email <span className="text-sage">*</span>
                    </Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      required
                      placeholder="your@email.com"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <Label htmlFor="phone">
                      Phone <span className="text-grey-mid">(optional)</span>
                    </Label>
                    <Input
                      id="phone"
                      name="phone"
                      type="tel"
                      placeholder="+44 7700 000000"
                    />
                  </div>
                  <div>
                    <Label htmlFor="pronouns">
                      Pronouns <span className="text-grey-mid">(optional)</span>
                    </Label>
                    <Input
                      id="pronouns"
                      name="pronouns"
                      type="text"
                      placeholder="e.g. she/her, he/him, they/them"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="referral">
                    How did you hear about us?
                  </Label>
                  <Select name="referral">
                    <SelectTrigger id="referral">
                      <SelectValue placeholder="Please select…" />
                    </SelectTrigger>
                    <SelectContent>
                      {REFERRAL_SOURCES.map((source) => (
                        <SelectItem key={source.value} value={source.value}>
                          {source.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="message">
                    Message <span className="text-sage">*</span>
                  </Label>
                  <Textarea
                    id="message"
                    name="message"
                    required
                    rows={5}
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

                <Button type="submit" size="lg" disabled={isPending} className="min-w-44">
                  {isPending ? (
                    "Sending…"
                  ) : (
                    <>
                      Send Message
                      <ArrowRight size={16} aria-hidden="true" />
                    </>
                  )}
                </Button>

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
