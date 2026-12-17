import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BuyForm from "@/components/programme/BuyForm";
import { requireUser } from "@/lib/auth/session";
import { isCheckoutTester } from "@/lib/billing/checkoutTest";
import { fullProgrammePrice, isSoldSeparately, modulePrice } from "@/lib/billing/programme";
import { getCourse } from "@/lib/content/courses";

/* Private page for a real test purchase before launch. Only the sign-in
   emails listed in CHECKOUT_TEST_EMAILS can see it; everyone else gets a
   404. Uses the same checkout as the public programme page. */

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout Test",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

const COURSE_ID = "growing-together";

export default async function CheckoutTestPage() {
  const user = await requireUser("/checkout-test");
  if (!isCheckoutTester(user.email)) notFound();

  const course = getCourse(COURSE_ID);
  if (!course) notFound();
  const modules = course.modules.filter((m) => isSoldSeparately(course.id, m));

  return (
    <main className="bg-cream min-h-screen">
      <section className="bg-sage-pale py-24 px-6 text-center">
        <p className="font-body text-xs uppercase tracking-[0.2em] text-sage-dark mb-4">Team Only</p>
        <h1 className="font-heading font-light text-5xl md:text-6xl text-charcoal mb-6">Checkout Test</h1>
        <p className="font-body text-lg text-muted max-w-2xl mx-auto leading-relaxed">
          This is a real payment on the live Stripe account. Pick the cheapest module, pay with your own card, check
          that the module unlocks, then refund it in Stripe with &ldquo;reverse transfer&rdquo; ticked.
        </p>
      </section>
      <section className="py-24 px-6">
        <div className="max-w-3xl mx-auto space-y-6">
          {modules.map((m) => (
            <div key={m.id} className="bg-white border border-grey-light rounded-2xl shadow-sm p-8">
              <h2 className="font-heading text-xl font-medium text-charcoal mb-4">
                Module {m.number}: {m.title}
              </h2>
              <BuyForm
                courseId={course.id}
                scope="module"
                moduleId={m.id}
                pricePence={modulePrice(course.id, m.id)}
                label="Buy This Module"
                variant="secondary"
                forceOpen
              />
            </div>
          ))}
          <div className="bg-white border border-grey-light rounded-2xl shadow-sm p-8">
            <h2 className="font-heading text-xl font-medium text-charcoal mb-4">The Full Programme</h2>
            <BuyForm
              courseId={course.id}
              scope="programme"
              pricePence={fullProgrammePrice(course.id)}
              label="Buy the Full Programme"
              variant="secondary"
              forceOpen
            />
          </div>
        </div>
      </section>
    </main>
  );
}
