/* Questions for the private pricing questionnaire (/pricing-questions/<key>).
   Shared by the page and the server action: the server rebuilds the summary
   from these definitions, so only known options and fields are ever kept. */

export interface PricingQuestion {
  id: string;
  title: string;
  hint?: string;
  options?: string[];
  multi?: boolean;
  fields?: string[];
  /** Needed before the checkout can go live. */
  essential?: boolean;
}

export interface PricingSection {
  id: string;
  title: string;
  intro: string;
  questions: PricingQuestion[];
}

export const PRICING_SECTIONS: PricingSection[] = [
  {
    id: "price",
    title: "Course Price",
    intro: "What the programme is worth, and who is buying it.",
    questions: [
      {
        id: "core",
        title: "Core price for the programme",
        essential: true,
        options: ["Under £50", "£50 to £99", "£100 to £199", "£200 to £349", "£350 to £499", "£500 or more", "Not decided yet"],
        fields: ["Exact figure (£)"],
      },
      {
        id: "range",
        title: "Where would you feel uneasy going below or above?",
        fields: ["Lowest you would go (£)", "Highest you would go (£)"],
      },
      {
        id: "buyer",
        title: "Who is the main buyer?",
        multi: true,
        options: [
          "Couples and partners",
          "Individuals working on a relationship",
          "Existing or former clients",
          "Therapists referring clients",
          "Employers and organisations",
        ],
      },
      {
        id: "compare",
        title: "What do those buyers pay now for something similar?",
        options: [
          "One therapy session (about £50 to £90)",
          "A short online course (about £50 to £150)",
          "A block of sessions (about £300 to £600)",
          "Not sure",
        ],
      },
      {
        id: "model",
        title: "How should people pay?",
        options: [
          "One-off payment",
          "One-off, with an instalment option",
          "Instalments only",
          "Monthly subscription",
          "Sliding scale",
        ],
      },
      {
        id: "inst",
        title: "If instalments, how many?",
        hint: "Leave this if you only want a one-off payment.",
        options: ["2 monthly payments", "3 monthly payments", "6 monthly payments", "Not offering instalments"],
      },
    ],
  },
  {
    id: "launch",
    title: "Launch Offers",
    intro: "What happens on 1 January, and who receives a better deal.",
    questions: [
      {
        id: "offer",
        title: "Launch offer for 1 January",
        essential: true,
        options: ["Founding member price", "Early-bird discount", "Bonus instead of a discount", "No launch offer"],
      },
      {
        id: "off",
        title: "How big is the launch saving?",
        options: ["10%", "20%", "25%", "30%", "50%", "Fixed amount off"],
        fields: ["Or a figure (£ or %)"],
      },
      {
        id: "ends",
        title: "When does the launch offer end?",
        options: ["After 7 days", "After 14 days", "31 January", "After a set number of buyers", "Founding members keep it for good"],
        fields: ["Exact date or number of places"],
      },
      {
        id: "disc",
        title: "Who else receives a discount?",
        multi: true,
        options: ["Testers", "Existing or former clients", "Referrals", "Trainee therapists and students", "Low-income concession", "Nobody else"],
        fields: ["How much off"],
      },
      {
        id: "taster",
        title: "Is there a free taster?",
        options: ["First module free", "Short preview video", "Free live introduction session", "No free taster"],
      },
    ],
  },
  {
    id: "tiers",
    title: "Tiers and Extras",
    intro: "Whether there is more than one way to buy the programme.",
    questions: [
      { id: "count", title: "How many tiers?", options: ["One tier only", "Two: self-paced and premium", "Three tiers"] },
      {
        id: "prem",
        title: "What would premium include?",
        multi: true,
        options: [
          "Live group calls",
          "1:1 time with Laura or Esther",
          "Feedback on exercises",
          "Private community space",
          "Printed workbook",
          "Certificate of completion",
        ],
      },
      {
        id: "uplift",
        title: "How much more is premium?",
        options: ["About £50 more", "About £100 more", "About £200 more", "Roughly double", "Priced per 1:1 session"],
        fields: ["Premium price (£)"],
      },
      {
        id: "teams",
        title: "Team or bulk pricing for clinics or employers?",
        options: ["Yes, a discount per place", "Yes, a quote on request", "Not at launch"],
      },
    ],
  },
  {
    id: "policy",
    title: "Policies",
    intro: "What the checkout and the terms page need to say.",
    questions: [
      {
        id: "refund",
        title: "Refund window",
        essential: true,
        hint: "UK buyers have a 14-day right to cancel digital content, unless they agree to start straight away and accept losing that right. The checkout can ask for that agreement.",
        options: ["No refunds once access starts", "7 days", "14 days", "30 days", "Case by case"],
      },
      {
        id: "rcond",
        title: "Refund conditions",
        multi: true,
        options: ["No questions asked", "Only if under 2 modules watched", "Only if under a set share watched", "Must email us first"],
      },
      { id: "access", title: "How long does access last?", options: ["Lifetime", "12 months", "6 months", "While subscribed"] },
      {
        id: "vat",
        title: "VAT",
        hint: "The UK registration threshold is £90,000 of taxable turnover a year.",
        options: ["Registered, prices include VAT", "Registered, prices plus VAT", "Not VAT registered", "Not sure, will ask our accountant"],
      },
      { id: "cur", title: "Which currencies?", options: ["GBP only", "GBP plus USD and EUR", "Show GBP, charge in local currency"] },
    ],
  },
  {
    id: "together",
    title: "Working With Nullshift",
    intro: "How NewFuture Therapy and Nullshift work together after launch.",
    questions: [
      {
        id: "deal",
        title: "Shape of the arrangement",
        options: ["Revenue share", "Build fee plus monthly hosting", "Build fee plus revenue share", "Still to agree"],
      },
      {
        id: "pct",
        title: "Revenue split (NewFuture Therapy / Nullshift)",
        options: ["90 / 10", "80 / 20", "70 / 30", "60 / 40", "50 / 50"],
        fields: ["Other split"],
      },
      {
        id: "fee",
        title: "Ongoing fee for hosting and updates",
        options: ["None", "Monthly hosting only", "Monthly hosting and updates", "Bill per change"],
        fields: ["Amount per month (£)"],
      },
      { id: "ops", title: "Who handles payments, refunds and buyer emails?", options: ["NewFuture Therapy", "Nullshift", "Shared"] },
      { id: "next", title: "Anything else you would like us to know?", hint: "Questions, dates, or anything still to discuss." },
    ],
  },
];

export const ALL_PRICING_QUESTIONS = PRICING_SECTIONS.flatMap((s) => s.questions);

export interface PricingAnswer {
  selected: string[];
  fields: Record<string, string>;
  note: string;
}

export interface CourseTime {
  hours: string;
  minutes: string;
  lessons: string;
}

export type PricingAnswers = Record<string, PricingAnswer>;

export const emptyAnswer = (): PricingAnswer => ({ selected: [], fields: {}, note: "" });

export function isAnswered(a: PricingAnswer | undefined): boolean {
  if (!a) return false;
  return a.selected.length > 0 || a.note.trim() !== "" || Object.values(a.fields).some((v) => v.trim() !== "");
}

const toNumber = (value: string | undefined) => {
  const n = parseFloat(String(value ?? "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? n : 0;
};

/** Total time, minutes per lesson and price per hour, from what was typed. */
export function courseTimeFigures(time: CourseTime, answers: PricingAnswers) {
  const minutes = toNumber(time.hours) * 60 + toNumber(time.minutes);
  const lessons = toNumber(time.lessons);
  const price = toNumber(answers.core?.fields["Exact figure (£)"]);
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return {
    minutes,
    total: minutes ? [h ? `${h} hr` : "", m ? `${m} min` : ""].filter(Boolean).join(" ") : "",
    perLesson: minutes && lessons ? `${Math.round(minutes / lessons)} min` : "",
    perHour: minutes && price ? `£${(price / (minutes / 60)).toFixed(2)}` : "",
    lessons,
  };
}

/** Plain-text summary used in the email and the team area. */
export function pricingSummary(answers: PricingAnswers, time: CourseTime): string {
  const parts: string[] = [];
  for (const section of PRICING_SECTIONS) {
    const rows = section.questions
      .filter((q) => isAnswered(answers[q.id]))
      .map((q) => {
        const a = answers[q.id];
        const fields = Object.entries(a.fields)
          .filter(([, v]) => v.trim())
          .map(([k, v]) => `${k}: ${v.trim()}`);
        const value = [...a.selected, ...fields].join("; ");
        return `- ${q.title}: ${value || "(see note)"}${a.note.trim() ? `\n  Note: ${a.note.trim()}` : ""}`;
      });
    parts.push(`${section.title.toUpperCase()}\n${rows.length ? rows.join("\n") : "- Not answered"}`);
  }
  const t = courseTimeFigures(time, answers);
  parts.push(
    `TOTAL COURSE TIME\n- ${
      t.total
        ? `${t.total}${t.lessons ? ` across ${t.lessons} lessons` : ""}${t.perLesson ? ` (${t.perLesson} per lesson)` : ""}${
            t.perHour ? `, ${t.perHour} per hour of content` : ""
          }`
        : "Not given"
    }`
  );
  const open = ALL_PRICING_QUESTIONS.filter((q) => q.essential && !isAnswered(answers[q.id]));
  if (open.length) parts.push(`STILL TO DECIDE\n${open.map((q) => `- ${q.title}`).join("\n")}`);
  return parts.join("\n\n");
}
