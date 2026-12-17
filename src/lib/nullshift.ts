import "server-only";

/* NullShift client API (builds). The practice's server calls NullShift with
   an API key issued in NullShift's admin (Billing > Build orders). The key
   lives only in the server environment (NULLSHIFT_API_KEY), never in the
   browser. Nothing here moves money by itself: NullShift raises the invoice
   or starts the GoCardless Direct Debit when an order is placed.

   Env:
     NULLSHIFT_API_KEY  nsk_live_... (required; without it the page shows
                        "not connected" and nothing can be bought)
     NULLSHIFT_API_URL  defaults to https://nullshift.co.uk */

export const NULLSHIFT_SITE = "https://nullshift.co.uk";

export type PaymentOption = "full" | "monthly_4" | "monthly_12";

export type BuildOffer = {
  id: string;
  title: string;
  summary: string;
  price: number;
  standardPrice: number | null;
  priceNote: string | null;
  weeks: number | null;
  paymentOptions: {
    option: PaymentOption;
    label: string;
    rail: "bank_transfer" | "direct_debit";
    count: number;
    total: number;
    perPayment: number;
    lastPayment: number;
    surchargePercent: number;
  }[];
};

export type BuildOrder = {
  id: string;
  offerId: string;
  offerTitle: string;
  paymentOption: PaymentOption;
  total: number;
  instalmentCount: number;
  instalments: number[];
  status:
    | "pending"
    | "awaiting_transfer"
    | "awaiting_mandate"
    | "active"
    | "paid"
    | "cancelled"
    | "failed";
  placedBy: string | null;
  createdAt: string;
  paidAt: string | null;
  cancelledAt: string | null;
  bankTransfer: {
    reference: string;
    amount: number;
    dueAt: string | null;
    invoiceStatus: string | null;
    accountName: string;
    sortCode: string;
    accountNumber: string;
  } | null;
  directDebit: {
    mandateSetUp: boolean;
    scheduled: boolean;
    payments: { amount: number; status: string; chargeDate: string | null }[];
    collected: number;
    remaining: number;
  } | null;
};

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code: string; status: number };

export function nullshiftConfigured(): boolean {
  return !!process.env.NULLSHIFT_API_KEY;
}

function baseUrl(): string {
  return (process.env.NULLSHIFT_API_URL || NULLSHIFT_SITE).replace(/\/+$/, "");
}

async function call<T>(path: string, init?: { method?: string; body?: unknown }): Promise<ApiResult<T>> {
  const key = process.env.NULLSHIFT_API_KEY;
  if (!key) return { ok: false, error: "NullShift is not connected yet.", code: "not_connected", status: 503 };
  try {
    const res = await fetch(`${baseUrl()}/api/v1/builds${path}`, {
      method: init?.method ?? "GET",
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
      },
      body: init?.body ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    const json = (await res.json().catch(() => null)) as (T & { error?: string; code?: string }) | null;
    if (!res.ok || !json)
      return {
        ok: false,
        error: json?.error ?? `NullShift answered ${res.status}.`,
        code: json?.code ?? "failed",
        status: res.status,
      };
    return { ok: true, data: json };
  } catch {
    return { ok: false, error: "NullShift could not be reached. Please try again shortly.", code: "unreachable", status: 502 };
  }
}

export const getBuildOffers = () => call<{ offers: BuildOffer[] }>("/offers");
export const getBuildOrders = () => call<{ orders: BuildOrder[] }>("/orders");

export function placeBuildOrder(input: {
  offerId: string;
  paymentOption: PaymentOption;
  expectedTotal: number;
  placedBy: { name: string; email: string };
  returnUrl: string;
  exitUrl: string;
}) {
  return call<{ order: BuildOrder; authorisationUrl: string | null }>("/orders", {
    method: "POST",
    body: { ...input, termsAccepted: true },
  });
}

export function resumeBuildOrder(id: string, urls: { returnUrl: string; exitUrl: string }) {
  return call<{ order: BuildOrder; authorisationUrl: string | null }>(
    `/orders/${encodeURIComponent(id)}/resume`,
    { method: "POST", body: urls },
  );
}

export function withdrawBuildOrder(id: string) {
  return call<{ order: BuildOrder }>(`/orders/${encodeURIComponent(id)}/withdraw`, {
    method: "POST",
    body: {},
  });
}
