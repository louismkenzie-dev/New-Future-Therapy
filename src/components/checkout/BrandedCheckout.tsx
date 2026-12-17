"use client";

import { useMemo, useState } from "react";
import { loadStripe, type Appearance } from "@stripe/stripe-js";
import {
  CheckoutElementsProvider,
  ExpressCheckoutElement,
  PaymentElement,
  useCheckoutElements,
} from "@stripe/react-stripe-js/checkout";
import { ArrowRight } from "lucide-react";

/* Stripe's payment fields, styled to the NewFuture Therapy design system:
   white fields, grey-light borders turning sage on focus, 8px corners,
   DM Sans, uppercase tracked labels, sage-dark primary colour. */
const appearance: Appearance = {
  theme: "stripe",
  variables: {
    colorPrimary: "#3A5A40",
    colorBackground: "#FFFFFF",
    colorText: "#2D2926",
    colorTextSecondary: "#5C5651",
    colorTextPlaceholder: "#8C8680",
    colorDanger: "#DC2626",
    fontFamily: '"DM Sans", system-ui, sans-serif',
    fontSizeBase: "16px",
    borderRadius: "8px",
    spacingUnit: "4px",
  },
  rules: {
    ".Input": { border: "1px solid #E4E0DB", boxShadow: "none", padding: "14px" },
    ".Input:focus": { border: "1px solid #6B8C6F", boxShadow: "0 0 0 1px #6B8C6F" },
    ".Label": {
      fontSize: "12px",
      textTransform: "uppercase",
      letterSpacing: "0.12em",
      color: "#3A5A40",
      fontWeight: "500",
    },
    ".Tab": { border: "1px solid #E4E0DB", boxShadow: "none" },
    ".Tab--selected": { borderColor: "#6B8C6F", boxShadow: "0 0 0 1px #6B8C6F" },
    ".AccordionItem": { border: "1px solid #E4E0DB", boxShadow: "none" },
  },
};

const fonts = [{ cssSrc: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500&display=swap" }];

export default function BrandedCheckout({
  publishableKey,
  clientSecret,
  totalLabel,
}: {
  publishableKey: string;
  clientSecret: string;
  totalLabel: string;
}) {
  const stripePromise = useMemo(() => loadStripe(publishableKey), [publishableKey]);
  return (
    <CheckoutElementsProvider stripe={stripePromise} options={{ clientSecret, elementsOptions: { appearance, fonts } }}>
      <PaymentForm totalLabel={totalLabel} />
    </CheckoutElementsProvider>
  );
}

function PaymentForm({ totalLabel }: { totalLabel: string }) {
  const state = useCheckoutElements();
  const [paying, setPaying] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (state.type === "loading") {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-4 w-32 rounded-full bg-sage-pale" />
        <div className="h-12 rounded-lg bg-sage-pale" />
        <div className="h-12 rounded-lg bg-sage-pale" />
        <p className="font-body text-sm text-muted">Loading secure payment form</p>
      </div>
    );
  }
  if (state.type === "error") {
    return (
      <p role="alert" className="font-body text-base text-red-600">
        The payment form could not load. Please refresh the page, or contact us if this keeps happening.
      </p>
    );
  }
  const { checkout } = state;

  async function pay() {
    setPaying(true);
    setMessage(null);
    const result = await checkout.confirm();
    // On success the browser is sent to the return URL; we only get here
    // if something needs the buyer's attention.
    if (result.type === "error") setMessage(result.error.message);
    setPaying(false);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void pay();
      }}
      className="space-y-6"
    >
      <p className="font-body text-xs uppercase tracking-[0.2em] text-sage-dark">Payment</p>
      <ExpressCheckoutElement
        onConfirm={(event) => {
          void checkout.confirm({ expressCheckoutConfirmEvent: event }).then((r) => {
            if (r.type === "error") setMessage(r.error.message);
          });
        }}
      />
      <PaymentElement options={{ layout: "tabs" }} />
      {message && (
        <p role="alert" className="font-body text-sm text-red-600">
          {message}
        </p>
      )}
      <button
        type="submit"
        disabled={paying || !checkout.canConfirm}
        className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] font-body text-sm bg-sage-dark text-cream px-8 py-4 rounded-full hover:bg-charcoal transition-colors duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {paying ? "Processing your payment" : `Pay ${totalLabel}`}
        {!paying && <ArrowRight size={16} aria-hidden="true" />}
      </button>
    </form>
  );
}
