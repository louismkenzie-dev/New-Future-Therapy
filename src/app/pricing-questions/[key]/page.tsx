import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PricingQuestionnaire from "@/components/pricing/PricingQuestionnaire";
import { isValidPricingKey } from "@/lib/pricingForm";

/* Private, unlisted pricing questionnaire for the founders. Reached only by
   the secret link (site_settings.pricing_form_key); any other key is a 404.
   Answers are emailed to site_settings.pricing_form_emails and kept, encrypted,
   with the website enquiries in the team area. */

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pricing Questions",
  description: "A private questionnaire about pricing the NewFuture Therapy programme.",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: "no-referrer",
};

export default async function PricingQuestionsPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!(await isValidPricingKey(key))) notFound();

  return (
    <>
      <section className="relative bg-sage-pale pt-20 pb-16 md:pt-24 md:pb-20 px-6 overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-sage-light/40 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -left-24 w-[28rem] h-[28rem] rounded-full bg-sage-light/30 blur-3xl" />
        <div className="relative max-w-3xl mx-auto text-center">
          <p className="font-body text-sm text-sage-dark uppercase tracking-[0.25em] mb-4">Private Questionnaire</p>
          <h1 className="font-heading text-5xl md:text-6xl font-light text-charcoal leading-tight">Pricing the Programme</h1>
          <p className="font-body text-lg text-muted leading-relaxed max-w-2xl mx-auto mt-6">
            Choose the answers closest to what you have in mind and add a note wherever it helps. There
            is no pressure to answer everything. Your answers are saved on this device as you go, and
            nothing is sent until you press Send on the last step.
          </p>
        </div>
      </section>
      <section className="bg-cream py-16 md:py-24 px-6">
        <PricingQuestionnaire formKey={key} />
      </section>
    </>
  );
}
