"use client";

import { useActionState, useEffect, useState } from "react";
import { ArrowRight, Landmark, CalendarClock, LoaderCircle } from "lucide-react";
import { buyBuild, type BuyState } from "@/app/actions/adminNewBuilds";
import type { BuildOffer, PaymentOption } from "@/lib/nullshift";

const gbp = (n: number) =>
  "£" + n.toLocaleString("en-GB", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

/* Pick a way to pay for one build and buy it. In full: NullShift emails the
   invoice and the page shows the bank details and reference. Monthly: the
   browser goes to GoCardless to set up the Direct Debit, then comes back. */
export default function BuyBuild({ offer, disabled }: { offer: BuildOffer; disabled?: boolean }) {
  const [option, setOption] = useState<PaymentOption>("full");
  const [state, action, pending] = useActionState<BuyState, FormData>(buyBuild, { ok: false });
  const chosen = offer.paymentOptions.find((p) => p.option === option) ?? offer.paymentOptions[0];

  useEffect(() => {
    if (state.goTo) window.location.assign(state.goTo);
  }, [state.goTo]);

  if (!chosen) return null;

  return (
    <form action={action} className="mt-6 border-t border-grey-light pt-6">
      <input type="hidden" name="offerId" value={offer.id} />
      <input type="hidden" name="option" value={chosen.option} />
      <input type="hidden" name="expectedTotal" value={chosen.total} />
      <fieldset>
        <legend className="font-body text-xs text-sage-dark uppercase tracking-[0.2em] mb-3">
          How Would You Like To Pay?
        </legend>
        <div className="flex flex-col gap-2">
          {offer.paymentOptions.map((p) => {
            const active = p.option === chosen.option;
            return (
              <label
                key={p.option}
                className={`flex items-start gap-3 min-h-[44px] rounded-lg border px-4 py-3 cursor-pointer transition-colors duration-300 ${
                  active ? "border-sage bg-sage-pale" : "border-grey-light bg-white hover:border-sage-light"
                }`}
              >
                <input
                  type="radio"
                  name={`opt-${offer.id}`}
                  checked={active}
                  onChange={() => setOption(p.option)}
                  className="mt-1 accent-[#3A5A40]"
                />
                <span className="flex-1">
                  <span className="flex items-center gap-2 font-body text-sm font-medium text-charcoal">
                    {p.rail === "bank_transfer" ? <Landmark size={15} className="text-sage-dark" /> : <CalendarClock size={15} className="text-sage-dark" />}
                    {p.option === "full" ? "Pay in Full" : `${p.count} Monthly Payments`}
                  </span>
                  <span className="block font-body text-sm text-muted mt-0.5">
                    {p.option === "full"
                      ? `${gbp(p.total)} by bank transfer. We send the invoice with your payment reference.`
                      : `${gbp(p.perPayment)} a month by Direct Debit${
                          p.lastPayment !== p.perPayment ? ` (last payment ${gbp(p.lastPayment)})` : ""
                        }. ${gbp(p.total)} in total, pay-monthly price.`}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <label className="flex items-start gap-3 mt-5 min-h-[44px] cursor-pointer">
        <input type="checkbox" name="agree" required className="mt-1 accent-[#3A5A40]" />
        <span className="font-body text-sm text-muted leading-relaxed">
          I have read the proposal and agree to its scope, price and timeline on behalf of
          NewFuture Therapy Ltd.{" "}
          {chosen.rail === "direct_debit"
            ? `GoCardless will collect ${chosen.count} payments and then stop.`
            : "Nothing is taken automatically; you pay the invoice by bank transfer."}
        </span>
      </label>

      {state.error && (
        <p role="alert" className="mt-4 font-body text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state.ok && !state.goTo && (
        <p role="status" className="mt-4 font-body text-sm text-sage-dark">
          Thank you. Your order is placed and the invoice is on its way by email. The bank
          details and your reference are shown above.
        </p>
      )}

      <button
        type="submit"
        disabled={disabled || pending || !!state.goTo}
        className="mt-5 inline-flex items-center gap-2 min-h-[44px] font-body text-sm bg-sage-dark text-cream px-7 py-3 rounded-full hover:bg-charcoal transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {pending || state.goTo ? <LoaderCircle size={16} className="animate-spin" /> : null}
        {chosen.rail === "direct_debit" ? "Set Up Direct Debit" : "Buy and Send Invoice"}
        <ArrowRight size={16} />
      </button>
      {chosen.rail === "direct_debit" && (
        <p className="mt-3 font-body text-xs text-muted">
          You will go to GoCardless to enter the bank details securely, then come straight back here.
        </p>
      )}
    </form>
  );
}
