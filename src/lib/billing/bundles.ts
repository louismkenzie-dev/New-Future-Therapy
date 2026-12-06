/* Tailored paths: the "What brings you here today?" questions, the modules
   each answer points to, and the price of buying those modules together.

   DRAFT FOR ESTHER AND LAURA. In the 2 Dec 2026 meeting, Esther agreed to
   map each common reason someone seeks help to a starting set of modules
   and useful follow-ons (an affair and self-confidence were examples, not
   settled packages). Until her map arrives, the map below is a first draft
   built only from her module overviews. Change `core` and `next` here and
   every screen follows.

   Safe to import on the client: no secrets, no server code. */

import { PROGRAMME_PRICES, fullProgrammePrice, modulePrice } from "./programme";

export interface PathReason {
  id: string;
  /** lucide icon name, resolved in the funnel. */
  icon: "shield" | "repeat" | "unlink" | "heart" | "messages" | "sunrise" | "fence" | "sprout" | "compass";
  title: string;
  /** One calm sentence under the title. Never assumes who did what. */
  body: string;
  /** Read back on the result: "Because you told us that …". */
  echo: string;
  /** Module ids that make up the tailored path for this reason. */
  core: string[];
  /** Module ids suggested afterwards. */
  next: string[];
  /** True when the honest answer is the whole programme. */
  preferFull?: boolean;
}

export const PATH_REASONS: PathReason[] = [
  {
    id: "trust",
    icon: "shield",
    title: "Trust Has Been Shaken",
    body: "An affair, a betrayal or something hidden has come to light, and we are working out what comes next.",
    echo: "trust has been shaken",
    core: ["nervous-system", "communication", "boundaries-privacy-and-secrecy"],
    next: ["attachment"],
  },
  {
    id: "conflict",
    icon: "repeat",
    title: "We Keep Having the Same Argument",
    body: "Disagreements escalate quickly, or end with one of us shutting down.",
    echo: "the same arguments keep returning",
    core: ["nervous-system", "communication"],
    next: ["attachment"],
  },
  {
    id: "distance",
    icon: "unlink",
    title: "We Have Grown Apart",
    body: "Life has become busy, and we feel more like housemates than partners.",
    echo: "you have grown apart",
    core: ["your-relationship-journey", "attachment"],
    next: ["communication"],
  },
  {
    id: "intimacy",
    icon: "heart",
    title: "Intimacy Feels Different",
    body: "Closeness, affection or desire has changed, and it is hard to talk about.",
    echo: "intimacy feels different",
    core: ["attachment", "sex-and-intimacy"],
    next: ["communication"],
  },
  {
    id: "talking",
    icon: "messages",
    title: "It Is Hard to Talk About What Matters",
    body: "We avoid the difficult conversations, or they do not go the way we hope.",
    echo: "it is hard to talk about what matters",
    core: ["nervous-system", "communication"],
    next: ["boundaries-privacy-and-secrecy"],
  },
  {
    id: "change",
    icon: "sunrise",
    title: "We Are Going Through a Big Change",
    body: "A new home, becoming parents, children leaving, illness, loss or retirement.",
    echo: "you are going through a big change",
    core: ["your-relationship-journey", "nervous-system"],
    next: ["communication"],
  },
  {
    id: "boundaries",
    icon: "fence",
    title: "We Need Clearer Boundaries",
    body: "Time, family, phones, privacy or independence keep causing tension.",
    echo: "you would like clearer boundaries",
    core: ["communication", "boundaries-privacy-and-secrecy"],
    next: ["attachment"],
  },
  {
    id: "growing",
    icon: "sprout",
    title: "Things Are Good, and We Want to Keep Growing",
    body: "Nothing is wrong. We would like to understand each other even better.",
    echo: "you want to keep growing together",
    core: ["your-relationship-journey", "attachment"],
    next: ["communication"],
    preferFull: true,
  },
  {
    id: "unsure",
    icon: "compass",
    title: "We Are Not Sure Yet",
    body: "Something feels off, and we cannot quite name it.",
    echo: "you are not sure yet where to begin",
    core: ["your-relationship-journey", "nervous-system"],
    next: ["attachment"],
    preferFull: true,
  },
];

export type PathWho = "together" | "solo" | "unsure";
export type PathPace = "focused" | "whole" | "decide";

export interface PathAnswers {
  reasons: string[];
  who: PathWho;
  pace: PathPace;
}

/** A tailored path is at most this many modules; beyond it, the full
   programme is the honest recommendation. */
export const MAX_BUNDLE_MODULES = 4;

/** Never sold in a tailored path: it draws every other module together. */
const FULL_PROGRAMME_ONLY = new Set(["bringing-it-all-together"]);

export interface PathRecommendation {
  /** Module ids in the tailored path, in programme order. */
  moduleIds: string[];
  /** Module ids suggested afterwards, in programme order. */
  nextIds: string[];
  /** Which option leads on the result screen. */
  lead: "bundle" | "full";
  /** For each module id, the reason ids that brought it in. */
  because: Record<string, string[]>;
}

/** Works out the tailored path. `order` is every module id in programme
   order (the Introduction left out). */
export function recommendPath(answers: PathAnswers, order: string[]): PathRecommendation {
  const reasons = PATH_REASONS.filter((r) => answers.reasons.includes(r.id));
  const chosen = reasons.length ? reasons : PATH_REASONS.filter((r) => r.id === "unsure");
  const because: Record<string, string[]> = {};
  for (const reason of chosen) {
    for (const id of reason.core) (because[id] ??= []).push(reason.id);
  }
  const sellable = (id: string) => order.includes(id) && !FULL_PROGRAMME_ONLY.has(id);
  const core = order.filter((id) => because[id] && sellable(id));
  const tooWide = core.length > MAX_BUNDLE_MODULES;
  const moduleIds = tooWide ? core.slice(0, MAX_BUNDLE_MODULES) : core;
  const nextIds = order.filter(
    (id) => !moduleIds.includes(id) && sellable(id) && (core.includes(id) || chosen.some((r) => r.next.includes(id)))
  );
  const lead =
    answers.pace === "whole" || tooWide || (answers.pace !== "focused" && chosen.every((r) => r.preferFull))
      ? "full"
      : "bundle";
  return { moduleIds, nextIds, lead, because };
}

/* ---- Prices ----

   PLACEHOLDERS. Nothing below is a confirmed price. Real prices live in
   programme.ts and are all still empty; while they are, the pages show the
   example figures here, each one marked "Example price", and nothing can
   be bought. The moment a real price is filled in, it replaces its example
   everywhere.

   The full-programme example is the £495 recorded in the meeting notes.
   The per-module example and the saving for buying modules together are
   invented for the layout and need Esther and Laura's decision. */

export const EXAMPLE_FULL_PROGRAMME_PENCE = 49500;
export const EXAMPLE_MODULE_PENCE = 9500;

/** Tailored paths cannot be bought until Esther and Laura confirm the
   savings below (Louis, 6 Dec 2026). While false, a path shows its example
   price and "price to be confirmed", and checkout refuses it. Single
   modules and the full programme are unaffected. */
export const BUNDLE_SAVINGS_CONFIRMED = false;

/** Saving for buying modules together, by how many are in the path. */
export const BUNDLE_DISCOUNT_PERCENT: Record<number, number> = { 2: 10, 3: 15, 4: 20 };

export function bundleDiscountPercent(count: number): number {
  if (count < 2) return 0;
  return BUNDLE_DISCOUNT_PERCENT[Math.min(count, MAX_BUNDLE_MODULES)] ?? 0;
}

/** Module prices added up, less the saving, rounded down to a whole pound. */
export function discountedTotal(pricesPence: number[]): number {
  const sum = pricesPence.reduce((a, b) => a + b, 0);
  const off = bundleDiscountPercent(pricesPence.length);
  return Math.floor((sum * (100 - off)) / 100 / 100) * 100;
}

/** The real price of buying these modules together, or null while any of
   them has no confirmed price. This is the only figure checkout uses. */
export function bundlePrice(courseId: string, moduleIds: string[]): number | null {
  if (!BUNDLE_SAVINGS_CONFIRMED) return null;
  const unique = [...new Set(moduleIds)];
  if (unique.length < 2 || unique.length > MAX_BUNDLE_MODULES) return null;
  const prices = unique.map((id) => modulePrice(courseId, id));
  if (prices.some((p) => p === null)) return null;
  return discountedTotal(prices as number[]);
}

export interface ShownPrice {
  pence: number;
  /** True when this is a placeholder, not a confirmed price. */
  example: boolean;
  /** True when the module is only sold as part of the full programme. */
  notSold?: boolean;
}

export function shownModulePrice(courseId: string, moduleId: string): ShownPrice {
  const real = modulePrice(courseId, moduleId);
  if (real !== null) return { pence: real, example: false };
  /* Once real module prices are set, a module without one is simply not
     sold on its own (Bringing It All Together): it adds nothing to "one by
     one" totals and is shown as part of the full programme. */
  const anyReal = Object.values(PROGRAMME_PRICES[courseId]?.modulePence ?? {}).some((p) => p !== null);
  return anyReal ? { pence: 0, example: false, notSold: true } : { pence: EXAMPLE_MODULE_PENCE, example: true };
}

/** "On its own: £52", or the full-programme note for a module not sold alone. */
export function onItsOwnLabel(price: ShownPrice, exampleWord = "example price"): string {
  if (price.notSold) return "Included with the full programme";
  return `On its own: £${(price.pence / 100).toLocaleString("en-GB", { maximumFractionDigits: 2 })}${price.example ? ` (${exampleWord})` : ""}`;
}

export function shownFullPrice(courseId: string): ShownPrice {
  const real = fullProgrammePrice(courseId);
  return real === null ? { pence: EXAMPLE_FULL_PROGRAMME_PENCE, example: true } : { pence: real, example: false };
}

/** Where a visitor's answers are kept: in their own browser only. They are
   never sent to us or to Stripe. */
export const PATH_STORAGE_KEY = "nft.programme-path.v1";

export const START_PATH = "/couples-relationship-programme/start";
