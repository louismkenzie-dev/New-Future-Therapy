/* One-off purchases of the Couples Relationship Programme: the whole
   programme, or a single module. The Introduction comes with every
   purchase.

   PRICES ARE NOT SET YET. Esther and Laura are pricing each module by its
   size and depth, and confirming the full-programme price (the meeting
   notes record £495 for a single purchase and £295 as the lowest
   considered). Until a price below is filled in, that option shows
   "price to be confirmed" and cannot be bought.

   Prices are all-in: the customer pays exactly the figure shown, and the
   practice absorbs Stripe's fee (3% + 20p, as agreed) rather than adding
   it at checkout. stripeFeePence() and netPence() show what is kept. */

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
    fullProgrammePence: null,
    // The Introduction ("introduction") is never sold on its own.
    modulePence: {
      "your-relationship-journey": null,
      "nervous-system": null,
      attachment: null, // discussed as a possible higher-value standalone
      communication: null,
      "sex-and-intimacy": null,
      "boundaries-privacy-and-secrecy": null,
      "bringing-it-all-together": null,
    },
  },
};

/** The agreed Stripe fee for UK cards: 3% + 20p. */
export const STRIPE_FEE_PERCENT = 3;
export const STRIPE_FEE_FIXED_PENCE = 20;

export function stripeFeePence(amountPence: number): number {
  return Math.round((amountPence * STRIPE_FEE_PERCENT) / 100) + STRIPE_FEE_FIXED_PENCE;
}

/** What the practice keeps from a purchase after Stripe's fee. */
export function netPence(amountPence: number): number {
  return Math.max(0, amountPence - stripeFeePence(amountPence));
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
