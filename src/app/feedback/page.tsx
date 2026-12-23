import type { Metadata } from "next";
import PageHeader from "@/components/PageHeader";
import SiteFeedbackForm from "@/components/feedback/SiteFeedbackForm";

export const metadata: Metadata = {
  title: "Share feedback",
  description: "Tell us how our website is working for you and what we could make better.",
  robots: { index: false },
};

export default function SiteFeedbackPage() {
  return (
    <>
      <PageHeader
        eyebrow="Your feedback"
        title="Help us improve our website"
        lede="Three short questions, about one minute. You do not need to give your name."
      />
      <section className="py-16 md:py-24 px-6 bg-cream">
        <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-grey-light shadow-sm p-6 md:p-10">
          <SiteFeedbackForm />
        </div>
      </section>
    </>
  );
}
