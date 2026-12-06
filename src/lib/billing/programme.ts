/* One-off purchases of the Couples Relationship Programme: the whole
   programme, or a single module. The Introduction comes with every
   purchase.

   Prices confirmed by Laura (Slack, 5 Dec 2026): the whole programme is a
   one-off £395; the six modules bought separately come to £495. "Bringing
   It All Together" is not sold on its own (null). An option with a null
   price shows "price to be confirmed" and cannot be bought. Buying also
   stays closed until NEXT_PUBLIC_SIGNUPS_OPEN is true (see launch.ts).

   Prices are all-in: the customer pays exactly the figure shown, and no
   fee is added at checkout. Fees are taken from the sale (see below). */

/** The programme's own page: what it is, the modules, and how to buy. */
export const PROGRAMME_PATH = "/couples-relationship-programme";

export interface ProgrammePrices {
  /** The whole programme, every module, in pence. null = not confirmed. */
  fullProgrammePence: number | null;
  /** Per module id, in pence. Missing or null = not sold on its own yet. */
  modulePence: Record<string, number | null>;
}

export const PROGRAMME_PRICES: Record<string, ProgrammePrices> = {
  "growing-together": {
    fullProgrammePence: 39500,
    // The Introduction ("introduction") is never sold on its own.
    // Together these six come to £495.
    modulePence: {
      "your-relationship-journey": 5200,
      "nervous-system": 4200,
      attachment: 10400,
      communication: 16000,
      "sex-and-intimacy": 9500,
      "boundaries-privacy-and-secrecy": 4200,
      // Not in Laura's list, so not sold on its own.
      "bringing-it-all-together": null,
    },
  },
};

/* ---- Fees on each sale (agreed 3 Dec 2026) ----

   Everything taken from a sale comes to 3% + 40p in total, and that
   INCLUDES Stripe's own processing fee. Payments are taken by the
   Nullshift platform account as destination charges: Stripe charges its
   fee to the platform, the practice's connected account receives the sale
   minus 3% + 40p, and Nullshift keeps whatever is left of the 3% + 40p
   after Stripe's fee.

   If Stripe's fee is ever more than 3% + 40p (some international and
   business cards), the practice covers the difference (Louis, 3 Dec 2026):
   the webhook takes it back from that payment's transfer, so Nullshift's
   cut is never below zero. */

export const PLATFORM_FEE_PERCENT = 3;
export const PLATFORM_FEE_FIXED_PENCE = 40;

/** All fees on a sale, Stripe's included: 3% + 40p. Sent to Stripe as the
   application fee, so it is exactly what the practice does not receive. */
export function totalFeePence(amountPence: number): number {
  if (amountPence <= 0) return 0;
  return Math.min(
    amountPence,
    Math.round((amountPence * PLATFORM_FEE_PERCENT) / 100) + PLATFORM_FEE_FIXED_PENCE
  );
}

/** What the practice receives from a sale, given Stripe's actual fee. */
export function practicePence(amountPence: number, stripeFeeActualPence = 0): number {
  return amountPence - Math.max(totalFeePence(amountPence), stripeFeeActualPence);
}

/** Nullshift's cut once Stripe's actual fee for the payment is known
   (from the balance transaction). Never below zero. */
export function nullshiftPence(amountPence: number, stripeFeeActualPence: number): number {
  return Math.max(0, totalFeePence(amountPence) - stripeFeeActualPence);
}

/** The practice's Stripe connected account (acct_...), set in Vercel as
   STRIPE_CONNECTED_ACCOUNT_ID. Read on the server only. */
export function connectedAccountId(): string | null {
  const id = process.env.STRIPE_CONNECTED_ACCOUNT_ID?.trim();
  return id && id.startsWith("acct_") ? id : null;
}

export function fullProgrammePrice(courseId: string): number | null {
  return PROGRAMME_PRICES[courseId]?.fullProgrammePence ?? null;
}

export function modulePrice(courseId: string, moduleId: string): number | null {
  return PROGRAMME_PRICES[courseId]?.modulePence[moduleId] ?? null;
}

/** Whether a module is sold on its own. The Introduction never is: it
   comes with every purchase. */
export function isSoldSeparately(courseId: string, module: { id: string; number: number }): boolean {
  return module.number !== 0 && modulePrice(courseId, module.id) !== null;
}

/** Referral codes are not offered on one-off purchases until Esther, Laura
   and Chris agree the wording and eligibility. Switch on once they have. */
export const REFERRALS_ON_PURCHASES = false;

/* ---- Standalone modules: what each one builds on ----

   DRAFT FOR ESTHER. Esther is flagging the places where a module assumes
   something taught in another (for example polyvagal ideas from the
   nervous-system module). Each entry here shows under "Explain Further"
   on that module, for anyone who has bought it on its own. Empty until
   she has sent them. */

export interface ModuleCrossReference {
  /** The module the idea comes from. */
  fromModuleId: string;
  /** The idea, in a few words, e.g. "The polyvagal ladder". */
  idea: string;
  /** A short explanation for someone who has not done that module. */
  explanation: string;
}

export const MODULE_CROSS_REFERENCES: Record<string, ModuleCrossReference[]> = {};

/** DRAFT wording, waiting for Esther's version. Shown wherever a single
   module is offered. */
export const STANDALONE_CAVEAT =
  "Each module is part of the wider Couples Relationship Programme. You can start with the one that feels most relevant, and where it draws on an idea from another module, we explain it briefly so you can follow along.";
