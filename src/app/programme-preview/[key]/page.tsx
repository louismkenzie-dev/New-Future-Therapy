import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import Reveal, { StaggerGroup, StaggerItem } from "@/components/motion/Reveal";
import ClaimAccessForm from "@/components/testers/ClaimAccessForm";
import FeedbackForm from "@/components/testers/FeedbackForm";
import RegisterInterestForm from "@/components/testers/RegisterInterestForm";
import { isValidTesterKey, testerCap, testerPlacesUsed } from "@/lib/testers";
import { growingTogether } from "@/lib/content/courses/growing-together";

/* Private, unlisted invitation page for trusted testers. Reached only by
   the secret link Laura and Esther hand out (see the team area's Testers
   tab); any other key is a plain 404. Hidden from search engines and never
   sends its address to other sites. Copy follows Esther's "Working Together"
   invitation (30 Nov 2026). */

/* Founders' wording: people register their interest and Laura and Esther
   arrange complimentary access personally. Set to true to show the
   instant self-serve access form as well. */
const SELF_SERVE_ACCESS = false;

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "A Private Invitation: Working Together",
  description: "A private invitation from Laura and Esther to collaborate with NewFuture Therapy and experience our online relationship programme for couples.",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: "no-referrer",
};

const AREAS = [
  {
    title: "Introduction",
    body: "A welcome from Laura and Esther, an overview of what the programme is — and what it is not — and an opportunity for couples to agree on shared ground rules before beginning Module One.",
  },
  {
    title: "Relationship Journey",
    body: "Every relationship has a story — a beginning, a middle and where it is today. Before exploring anything else, we invite couples to reflect on theirs.",
  },
  {
    title: "Nervous System",
    body: "Understanding why they respond the way they do, how their nervous systems influence their relationship and what helps them find their way back to connection.",
  },
  {
    title: "Attachment",
    body: "Exploring how their early experiences influence their attachment strategies, the way they connect and what they each need to feel secure within their relationship.",
  },
  {
    title: "Communication and Conflict",
    body: "Developing healthier ways of listening, expressing their needs and having meaningful conversations that help both partners feel heard and understood. Recognising the patterns behind their disagreements, understanding their emotional responses and exploring healthier ways to navigate conflict and reconnect.",
  },
  {
    title: "Sex and Intimacy",
    body: "Exploring emotional and physical closeness, developing a greater understanding of sexual desire and building the confidence to communicate openly about their individual and shared needs.",
  },
  {
    title: "Boundaries, Privacy and Secrecy",
    body: "Understanding the importance of healthy boundaries and how to communicate them with clarity, confidence and respect. Exploring the differences between privacy and secrecy, the importance of individual autonomy and the value of shared relationship agreements.",
  },
  {
    title: "Bringing It All Together",
    body: "Reflecting on what they have learnt throughout the programme, reinforcing how each area interconnects and encouraging couples to integrate their new understanding, tools and skills into their everyday relationship.",
  },
];

const eyebrow = "font-body text-sm text-sage-dark uppercase tracking-[0.25em] mb-4";
const pillPrimary =
  "inline-flex items-center gap-2 min-h-[48px] font-body text-sm bg-sage-dark text-cream px-8 py-4 rounded-full hover:bg-charcoal transition-colors duration-200";
const pillSecondary =
  "inline-flex items-center gap-2 min-h-[48px] font-body text-sm border border-sage text-sage-dark px-8 py-4 rounded-full hover:bg-white transition-colors duration-200";

export default async function ProgrammePreviewPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!(await isValidTesterKey(key))) notFound();

  const [cap, used] = await Promise.all([testerCap(), testerPlacesUsed()]);
  const placesLeft = Math.max(0, cap - used);
  // Referral rates are set per course; this page is about Growing Together.
  const terms = growingTogether.referral ?? { discountPercent: 10, commissionPercent: 10 };

  return (
    <>
      {/* Opening band */}
      <section className="relative bg-sage-pale pt-20 pb-20 md:pt-24 md:pb-24 px-6 overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-sage-light/40 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -left-24 w-[28rem] h-[28rem] rounded-full bg-sage-light/30 blur-3xl" />
        <div className="relative max-w-3xl mx-auto text-center">
          <p className={eyebrow}>A Private Invitation</p>
          <h1 className="font-heading text-5xl md:text-7xl font-light text-charcoal leading-tight">Working Together</h1>
          <p className="font-body text-lg text-muted leading-relaxed max-w-2xl mx-auto mt-6">
            An invitation to collaborate with NewFuture Therapy and explore how our new online
            relationship programme for couples could benefit your clients and wider professional
            network.
          </p>
          <div className="flex flex-wrap justify-center gap-3 mt-10">
            <a href="#register" className={pillPrimary}>
              Register Your Interest <ArrowRight size={16} />
            </a>
            <Link href="/about" className={pillSecondary}>
              About Us
            </Link>
          </div>
        </div>
      </section>

      {/* The letter */}
      <section className="bg-cream py-24 px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <Reveal>
            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden shadow-lg">
              <Image
                src="/photos/twins-laptop.jpg"
                alt="Laura and Esther smiling as they look at the programme on a laptop"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover object-top"
                priority
              />
            </div>
          </Reveal>
          <Reveal delay={0.15}>
            <p className={eyebrow}>From Laura &amp; Esther</p>
            <div className="font-body text-lg text-muted leading-[1.9] space-y-5">
              <p>Hello,</p>
              <p>
                Over the past six months, we have been busy developing an online relationship
                programme for couples.
              </p>
              <p>
                Our programme explores areas including the nervous system, attachment,
                communication, conflict, intimacy, boundaries and trust. It combines educational
                videos with practical activities, reflections and exercises that couples can work
                through at their own pace.
              </p>
              <p>
                As someone whose professional perspective we massively value, we would love to invite
                you to experience the programme free of charge and share your honest feedback.
              </p>
              <p>
                We would also love to explore how we could collaborate with you through a referral
                partnership, giving your clients and wider network the opportunity to benefit from
                NewFuture Therapy&rsquo;s relationship programme.
              </p>
            </div>
            <p className="font-heading italic text-2xl text-charcoal mt-8">Laura &amp; Esther</p>
          </Reveal>
        </div>
      </section>

      {/* What it explores */}
      <section className="bg-sage-pale py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <Reveal className="text-center max-w-3xl mx-auto mb-14">
            <p className={eyebrow}>Inside the Programme</p>
            <h2 className="font-heading text-4xl md:text-5xl font-light text-charcoal leading-tight">What Couples Explore Together</h2>
            <p className="font-body text-base text-muted leading-relaxed mt-5">
              Short educational videos, practical activities, private reflections and shared
              exercises designed to encourage deeper understanding and meaningful conversations.
              There is no set timetable or pressure — couples work through the programme at a pace
              that feels right for them.
            </p>
          </Reveal>
          <StaggerGroup className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {AREAS.map((area) => (
              <StaggerItem key={area.title}>
                <div className="h-full bg-white rounded-2xl border border-grey-light shadow-sm p-8 transition-all duration-500 hover:-translate-y-2 hover:shadow-xl hover:border-sage-light">
                  <span aria-hidden="true" className="block w-8 h-0.5 bg-sage mb-5" />
                  <h3 className="font-heading text-2xl font-normal text-charcoal leading-snug mb-3">{area.title}</h3>
                  <p className="font-body text-base text-muted leading-relaxed">{area.body}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </section>

      {/* Instant free access (off by default: the founders arrange access personally) */}
      {SELF_SERVE_ACCESS && (
      <section id="free-access" className="bg-cream py-24 px-6 scroll-mt-24">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-5 gap-12 lg:gap-16">
          <Reveal className="lg:col-span-2">
            <p className={eyebrow}>Your Free Access</p>
            <h2 className="font-heading text-4xl md:text-5xl font-light text-charcoal leading-tight mb-6">
              Experience It Together, With Our Compliments
            </h2>
            <p className="font-body text-base text-muted leading-relaxed mb-8">
              We are pleased to invite you and your partner to experience the programme completely
              free of charge. There is nothing to pay and no card details to give.
            </p>
            <ol className="space-y-5">
              {[
                "Tell us who you are, and add your partner if you would like to take part together.",
                "We will email each of you a private link to choose a password.",
                "Begin whenever you are ready, and share your thoughts with us as you go.",
              ].map((step, i) => (
                <li key={step} className="flex gap-4">
                  <span className="shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-full bg-sage-pale border border-sage-light font-body text-sm text-sage-dark">
                    {i + 1}
                  </span>
                  <span className="font-body text-base text-muted leading-relaxed pt-1">{step}</span>
                </li>
              ))}
            </ol>
          </Reveal>
          <Reveal delay={0.15} className="lg:col-span-3">
            <div className="bg-white rounded-2xl border border-grey-light shadow-sm p-6 md:p-10">
              {placesLeft > 0 ? (
                <ClaimAccessForm testerKey={key} />
              ) : (
                <div className="text-center py-8">
                  <h3 className="font-heading text-3xl font-light text-charcoal mb-3">All Free Places Have Been Taken</h3>
                  <p className="font-body text-base text-muted leading-relaxed">
                    Thank you so much for your interest. Please get in touch with Laura or Esther
                    directly and they will be glad to help.
                  </p>
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </section>
      )}

      {/* Referral partnership */}
      <section id="collaborate" className="relative bg-sage-dark py-24 px-6 overflow-hidden scroll-mt-24">
        <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[40rem] h-[40rem] rounded-full bg-sage/30 blur-3xl" />
        <div className="relative max-w-6xl mx-auto">
          <Reveal className="text-center max-w-3xl mx-auto mb-14">
            <p className="font-body text-sm text-sage-light uppercase tracking-[0.25em] mb-4">An Opportunity to Collaborate</p>
            <h2 className="font-heading text-4xl md:text-5xl font-light text-cream leading-tight">A Professional Referral Partnership</h2>
            <div className="font-body text-lg text-cream/85 leading-relaxed mt-5 space-y-4">
              <p>
                We really value your professional perspective, both before and during the early
                stages of making our programme available to the wider public. Your feedback will help
                us make any final refinements to the programme, and we hope you will find it
                interesting and informative, both personally and professionally.
              </p>
              <p>
                If, having experienced the programme, you feel it could be a valuable resource for
                your clients and wider network, and that it aligns with your professional values and
                the work you do, we would love to explore working together.
              </p>
            </div>
          </Reveal>
          <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {[
              {
                figure: `${terms.commissionPercent}%`,
                label: "Referral Recognition",
                body: `You will receive a ${terms.commissionPercent}% referral fee for every programme purchased using your unique referral code.`,
              },
              {
                figure: `${terms.discountPercent}%`,
                label: "Discount for Your Clients",
                body: `Your clients and contacts will receive a ${terms.discountPercent}% discount on the programme price when using your unique referral code.`,
              },
            ].map((card) => (
              <StaggerItem key={card.label}>
                <div className="h-full rounded-2xl border border-sage-light/30 bg-white/5 p-8 md:p-10 text-center">
                  <p className="font-heading text-7xl font-light text-cream leading-none">{card.figure}</p>
                  <p className="font-body text-sm text-sage-light uppercase tracking-[0.2em] mt-5 mb-3">{card.label}</p>
                  <p className="font-body text-base text-cream/85 leading-relaxed">{card.body}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerGroup>
          <Reveal className="text-center mt-12">
            <a
              href="#register"
              className="inline-flex items-center gap-2 min-h-[48px] font-body text-sm bg-cream text-sage-dark px-8 py-4 rounded-full hover:bg-white transition-colors duration-200"
            >
              Register Your Interest <ArrowRight size={16} />
            </a>
          </Reveal>
        </div>
      </section>

      {/* Register interest */}
      <section id="register" className="bg-cream py-24 px-6 scroll-mt-24">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-5 gap-12 lg:gap-16">
          <Reveal className="lg:col-span-2">
            <p className={eyebrow}>Your Honest Feedback</p>
            <h2 className="font-heading text-4xl md:text-5xl font-light text-charcoal leading-tight mb-6">
              Let Us Know Your Thoughts
            </h2>
            <p className="font-body text-base text-muted leading-relaxed mb-5">
              If you are interested in working with us, simply share your details here. We will be
              in touch to discuss the opportunity further, answer any questions and arrange your
              complimentary access to the programme.
            </p>
            <p className="font-heading italic text-2xl text-charcoal">We would love to hear from you.</p>
          </Reveal>
          <Reveal delay={0.15} className="lg:col-span-3">
            <div className="bg-white rounded-2xl border border-grey-light shadow-sm p-6 md:p-10">
              <RegisterInterestForm testerKey={key} />
            </div>
          </Reveal>
        </div>
      </section>

      {/* Feedback once they have access */}
      <section id="feedback" className="bg-sage-pale py-24 px-6 scroll-mt-24">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-5 gap-12 lg:gap-16">
          <Reveal className="lg:col-span-2">
            <p className={eyebrow}>Already Exploring the Programme?</p>
            <h2 className="font-heading text-4xl md:text-5xl font-light text-charcoal leading-tight mb-6">
              Share Your Feedback
            </h2>
            <p className="font-body text-base text-muted leading-relaxed">
              Your feedback will help us make any final refinements before the programme opens to
              everyone. Share as much or as little as you like, whenever you like. You can come back
              and send more at any point.
            </p>
          </Reveal>
          <Reveal delay={0.15} className="lg:col-span-3">
            <div className="bg-white rounded-2xl border border-grey-light shadow-sm p-6 md:p-10">
              <FeedbackForm testerKey={key} />
            </div>
          </Reveal>
        </div>
      </section>

      {/* Sign-off */}
      <section className="bg-cream py-24 px-6">
        <Reveal className="max-w-3xl mx-auto text-center">
          <p className="font-heading italic text-3xl md:text-4xl font-light text-charcoal leading-snug">
            &ldquo;We would love to hear from you.&rdquo;
          </p>
          <p className="font-body text-sm text-sage-dark uppercase tracking-[0.25em] mt-8">Laura &amp; Esther · NewFuture Therapy</p>
        </Reveal>
      </section>
    </>
  );
}
