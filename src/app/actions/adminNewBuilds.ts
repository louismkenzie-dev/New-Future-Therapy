"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getTeamMember } from "@/lib/teamAuth";
import {
  placeBuildOrder,
  resumeBuildOrder,
  withdrawBuildOrder,
  type PaymentOption,
} from "@/lib/nullshift";
import { siteUrl } from "@/lib/siteUrl";

/* New Builds: buying a NullShift build from the admin. Only a signed-in team
   member (their own account, not the old shared password) can buy, so
   NullShift always knows who agreed. */

export type BuyState = {
  ok: boolean;
  error?: string;
  /* Kept for the client components; monthly options now redirect server-side. */
  goTo?: string;
  /* In full: the order was placed and the invoice sent. */
  orderId?: string;
};

const OPTIONS: PaymentOption[] = ["full", "monthly_4", "monthly_12"];

function returnUrls() {
  const base = `${siteUrl()}/admin/new-builds`;
  return { returnUrl: `${base}?dd=done`, exitUrl: `${base}?dd=exit` };
}

export async function buyBuild(_: BuyState, form: FormData): Promise<BuyState> {
  const member = await getTeamMember();
  if (!member) return { ok: false, error: "Please sign in with your own team account to buy a build." };
  const offerId = String(form.get("offerId") ?? "");
  const option = String(form.get("option") ?? "") as PaymentOption;
  const expectedTotal = Number(form.get("expectedTotal"));
  if (!offerId || !OPTIONS.includes(option) || !Number.isFinite(expectedTotal))
    return { ok: false, error: "Choose a build and how you would like to pay." };
  if (form.get("agree") !== "on")
    return { ok: false, error: "Please confirm you have read the proposal and agree to its terms." };

  const r = await placeBuildOrder({
    offerId,
    paymentOption: option,
    expectedTotal,
    placedBy: { name: member.name || member.email, email: member.email },
    ...returnUrls(),
  });
  if (!r.ok) return { ok: false, error: r.error };
  /* Monthly: straight to GoCardless (the page is refreshed when they come back). */
  if (r.data.authorisationUrl) redirect(r.data.authorisationUrl);
  revalidatePath("/admin/new-builds");
  return { ok: true, orderId: r.data.order.id };
}

export async function resumeDirectDebit(_: BuyState, form: FormData): Promise<BuyState> {
  if (!(await getTeamMember())) return { ok: false, error: "Please sign in with your own team account." };
  const id = String(form.get("orderId") ?? "");
  const r = await resumeBuildOrder(id, returnUrls());
  if (!r.ok) return { ok: false, error: r.error };
  if (r.data.authorisationUrl) redirect(r.data.authorisationUrl);
  return { ok: true };
}

export async function withdrawOrder(_: BuyState, form: FormData): Promise<BuyState> {
  if (!(await getTeamMember())) return { ok: false, error: "Please sign in with your own team account." };
  const id = String(form.get("orderId") ?? "");
  const r = await withdrawBuildOrder(id);
  if (!r.ok) return { ok: false, error: r.error };
  revalidatePath("/admin/new-builds");
  return { ok: true };
}
