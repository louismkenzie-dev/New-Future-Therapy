"use server";

import { after } from "next/server";
import { saveSubmission } from "@/lib/submissions";
import { brandedEmail, escapeHtml, sendEmailTo, sendToOwners } from "@/lib/email";
import { LIMITS, TOO_MANY, rateLimitByIp } from "@/lib/rateLimit";
import { MAX, clean } from "@/lib/limits";
import { isValidPricingKey, pricingFormRecipients } from "@/lib/pricingForm";
import { EMAIL_PATTERN } from "@/lib/memberAccounts";
import {
  ALL_PRICING_QUESTIONS,
  emptyAnswer,
  pricingSummary,
  type CourseTime,
  type PricingAnswers,
} from "@/lib/pricingQuestions";

export interface PricingFormState {
  status: "idle" | "success" | "error";
  message?: string;
}

const NOTE_MAX = 1500;
const FIELD_MAX = 100;

const str = (value: unknown, max: number) => clean(typeof value === "string" ? value : "", max);

/* Rebuild the answers from the known questions only: unknown ids, options
   and fields are dropped, and every text is trimmed to a sensible length. */
function sanitise(raw: unknown): { answers: PricingAnswers; time: CourseTime } {
  const input = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const rawAnswers = (input.answers && typeof input.answers === "object" ? input.answers : {}) as Record<string, unknown>;
  const answers: PricingAnswers = {};
  for (const q of ALL_PRICING_QUESTIONS) {
    const a = rawAnswers[q.id] as { selected?: unknown; fields?: unknown; note?: unknown } | undefined;
    if (!a || typeof a !== "object") continue;
    const out = emptyAnswer();
    if (Array.isArray(a.selected) && q.options) {
      out.selected = q.options.filter((o) => (a.selected as unknown[]).includes(o));
      if (!q.multi) out.selected = out.selected.slice(0, 1);
    }
    if (a.fields && typeof a.fields === "object" && q.fields) {
      for (const f of q.fields) {
        const v = str((a.fields as Record<string, unknown>)[f], FIELD_MAX);
        if (v) out.fields[f] = v;
      }
    }
    out.note = str(a.note, NOTE_MAX);
    answers[q.id] = out;
  }
  const t = (input.time && typeof input.time === "object" ? input.time : {}) as Record<string, unknown>;
  return {
    answers,
    time: { hours: str(t.hours, 10), minutes: str(t.minutes, 10), lessons: str(t.lessons, 10) },
  };
}

export async function submitPricingAnswers(_prev: PricingFormState, formData: FormData): Promise<PricingFormState> {
  if (clean(formData.get("website"), MAX.shortText)) return { status: "success" };
  if (!(await isValidPricingKey(formData.get("key")?.toString() ?? ""))) {
    return { status: "error", message: "This link is no longer active. Please ask Louis for a new one." };
  }
  if (!(await rateLimitByIp(LIMITS.feedback))) return { status: "error", message: TOO_MANY };

  const name = clean(formData.get("name"), MAX.name);
  const email = clean(formData.get("email"), MAX.email).toLowerCase();
  if (!name) return { status: "error", message: "Please add your name so we know who these answers are from." };
  if (email && !EMAIL_PATTERN.test(email)) {
    return { status: "error", message: "Please check your email address, or leave it empty." };
  }

  let parsed: unknown = null;
  try {
    parsed = JSON.parse(formData.get("payload")?.toString().slice(0, 60_000) ?? "null");
  } catch {
    return { status: "error", message: "Something went wrong reading your answers. Please try again." };
  }
  const { answers, time } = sanitise(parsed);
  const summary = pricingSummary(answers, time);

  try {
    // Kept with the website enquiries (encrypted) so there is always a copy
    // in the team area, even if an email goes astray.
    await saveSubmission({
      name: `${name} (pricing questionnaire)`,
      email,
      phone: "",
      pronouns: "",
      referral: "",
      message: `Pricing questionnaire answers\n\n${summary}`,
    });
  } catch (error) {
    console.error("Pricing answers could not be stored:", error);
    return { status: "error", message: "Something went wrong sending your answers. Please try again in a moment." };
  }

  const subject = `Pricing answers from ${name}`;
  const html = brandedEmail({
    eyebrow: "Pricing Questionnaire",
    heading: "Pricing Answers Received",
    bodyHtml:
      `<p style="margin:0 0 14px;"><strong style="color:#3A5A40;">${escapeHtml(name)}</strong>${
        email ? ` (${escapeHtml(email)})` : ""
      } has sent their answers to the pricing questionnaire.</p>` +
      `<pre style="margin:0;white-space:pre-wrap;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#2D2926;">${escapeHtml(summary)}</pre>`,
  });
  const text = `${name}${email ? ` (${email})` : ""} has sent their answers to the pricing questionnaire.\n\n${summary}`;

  after(async () => {
    try {
      const to = await pricingFormRecipients();
      const message = { subject, html, text, ...(email ? { replyTo: email } : {}) };
      if (to.length) await Promise.all(to.map((address) => sendEmailTo(address, message)));
      else await sendToOwners(message);
    } catch (error) {
      console.error("Pricing answers email failed:", error);
    }
  });

  return {
    status: "success",
    message: "Thank you. Your answers have been sent to Louis, and a copy is saved in the team area.",
  };
}
