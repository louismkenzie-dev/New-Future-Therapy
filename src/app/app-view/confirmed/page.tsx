import type { Metadata } from "next";
import PageHeader from "@/components/PageHeader";

export const metadata: Metadata = { title: "Email Confirmed" };

/* Where the confirmation link from an account made in the iOS app lands.
   No menu and nothing to buy: it sends the person back to the app. */
export default function AppEmailConfirmed() {
  return (
    <>
      <PageHeader
        eyebrow="NewFuture Wellbeing"
        title="Your Email Is Confirmed"
        lede="Thank you. Please go back to the NewFuture Wellbeing app and sign in with your email address and password."
      />
      <section className="bg-cream py-16 px-6">
        <p className="max-w-3xl mx-auto text-center font-body text-base text-muted leading-[1.65]">
          You can close this page. There is no pressure to start straight away: your account will be waiting for you
          whenever you are ready.
        </p>
      </section>
    </>
  );
}
