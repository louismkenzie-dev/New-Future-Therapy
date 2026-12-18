import type Stripe from "stripe";
import type { Course, CourseModule } from "@/lib/content/courses/types";

/* The "upgrade moment" after a confirmed purchase: a short celebration,
   then a guided welcome into the programme.

   Rollback: set NEXT_PUBLIC_PURCHASE_CELEBRATION=off (and redeploy) to go
   back to the plain thank-you note on the programme page. */
export const PURCHASE_CELEBRATION_ON = process.env.NEXT_PUBLIC_PURCHASE_CELEBRATION !== "off";

export interface CelebrationSummary {
  sessionId: string;
  courseId: string;
  courseTitle: string;
  /** e.g. "The full Couples Relationship Programme" or "Module 3: Attachment". */
  purchaseLabel: string;
  /** e.g. "£395.00". */
  amountLabel: string | null;
  receiptEmail: string | null;
  /** Everything this purchase opened, Introduction first. */
  opened: { id: string; label: string; lessons: number }[];
  /** Where "Begin" takes them: the first lesson to start with. */
  beginHref: string;
  beginLabel: string;
  agreed: boolean;
  partner: { status: "none" | "pending" | "active"; name: string | null; canInvite: boolean };
  /** Set only when the iOS app has an App Store address. */
  appUrl: string | null;
}

function moduleLabel(m: CourseModule): string {
  return m.number === 0 ? m.title : `Module ${m.number}: ${m.title}`;
}

function formatAmount(pence: number | null | undefined, currency: string | null | undefined): string | null {
  if (pence === null || pence === undefined) return null;
  try {
    return new Intl.NumberFormat("en-GB", { style: "currency", currency: (currency ?? "gbp").toUpperCase() }).format(
      pence / 100
    );
  } catch {
    return null;
  }
}

function listOf(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** Builds what the celebration and welcome show, from a Checkout Session
   that Stripe has confirmed as paid. */
export function celebrationSummary(
  session: Stripe.Checkout.Session,
  course: Course,
  opts: {
    agreed: boolean;
    introStarted: boolean;
    partner: CelebrationSummary["partner"];
  }
): CelebrationSummary {
  const meta = session.metadata ?? {};
  const scope = meta.purchase_scope;
  const intro = course.modules.find((m) => m.number === 0) ?? null;
  const bought: CourseModule[] =
    scope === "programme"
      ? course.modules.filter((m) => m.number !== 0)
      : (scope === "bundle" ? (meta.module_ids ?? "").split(",") : [meta.module_id ?? ""])
          .map((id) => course.modules.find((m) => m.id === id))
          .filter((m): m is CourseModule => Boolean(m && m.number !== 0));

  const purchaseLabel =
    scope === "programme"
      ? "The full Couples Relationship Programme"
      : bought.length === 1
        ? moduleLabel(bought[0])
        : `Modules ${listOf(bought.map((m) => String(m.number)))}`;

  const opened = [...(intro ? [intro] : []), ...bought].map((m) => ({
    id: m.id,
    label: moduleLabel(m),
    lessons: m.lessons.length,
  }));

  // New to the programme: start with the Introduction. Otherwise go
  // straight to the first module they have just opened.
  const start = (!opts.introStarted && intro) || bought[0] || intro;
  const firstLesson = start?.lessons[0];
  const beginHref = firstLesson ? `/learn/${course.id}/${firstLesson.id}` : `/learn/${course.id}`;

  return {
    sessionId: session.id,
    courseId: course.id,
    courseTitle: course.title,
    purchaseLabel,
    amountLabel: formatAmount(session.amount_total, session.currency),
    receiptEmail: session.customer_details?.email ?? null,
    opened,
    beginHref,
    beginLabel: start ? (start.number === 0 ? "Begin with the introduction" : `Begin Module ${start.number}`) : "Begin",
    agreed: opts.agreed,
    partner: opts.partner,
    appUrl: process.env.NEXT_PUBLIC_IOS_APP_URL || null,
  };
}
