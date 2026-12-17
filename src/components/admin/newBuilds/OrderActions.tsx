"use client";

import { useActionState, useEffect } from "react";
import { ArrowRight } from "lucide-react";
import { resumeDirectDebit, withdrawOrder, type BuyState } from "@/app/actions/adminNewBuilds";

/* An order whose Direct Debit was never finished: pick it up again, or
   withdraw it (for example, to pay in full instead). */
export default function OrderActions({ orderId }: { orderId: string }) {
  const [resume, resumeAction, resuming] = useActionState<BuyState, FormData>(resumeDirectDebit, { ok: false });
  const [withdrawn, withdrawAction, withdrawing] = useActionState<BuyState, FormData>(withdrawOrder, { ok: false });
  useEffect(() => {
    if (resume.goTo) window.location.assign(resume.goTo);
  }, [resume.goTo]);
  const error = resume.error ?? withdrawn.error;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <form action={resumeAction}>
        <input type="hidden" name="orderId" value={orderId} />
        <button
          type="submit"
          disabled={resuming || !!resume.goTo}
          className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm bg-sage-dark text-cream px-6 py-2.5 rounded-full hover:bg-charcoal transition-colors duration-300 disabled:opacity-50"
        >
          Finish Direct Debit Set Up
          <ArrowRight size={15} />
        </button>
      </form>
      <form action={withdrawAction}>
        <input type="hidden" name="orderId" value={orderId} />
        <button
          type="submit"
          disabled={withdrawing}
          className="inline-flex items-center min-h-[44px] font-body text-sm border border-grey-light text-muted px-6 py-2.5 rounded-full hover:border-sage-light hover:text-charcoal transition-colors duration-300 disabled:opacity-50"
        >
          Withdraw Order
        </button>
      </form>
      {error && <p role="alert" className="w-full font-body text-sm text-red-700">{error}</p>}
    </div>
  );
}
