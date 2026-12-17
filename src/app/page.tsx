import type { Metadata } from "next";
import Link from "next/link";
import PhotoPlaceholder from "@/components/PhotoPlaceholder";
import HomeHero from "@/components/home/HomeHero";
import EthosQuote from "@/components/home/EthosQuote";
import StatsBand from "@/components/home/StatsBand";
import Reveal, { StaggerGroup, StaggerItem } from "@/components/motion/Reveal";
import Parallax from "@/components/motion/Parallax";
import FloatingLeaves from "@/components/FloatingLeaves";
import StoryVideo from "@/components/therapists/StoryVideo";
import { therapistStories } from "@/lib/content/therapists";
import { helpAreas } from "@/lib/content/helpAreas";
import { areaIcons } from "@/lib/areaIcons";
import { ArrowRight, Quote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spotlight } from "@/components/ui/spotlight";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://newfuturetherapy.co.uk";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { url: "/" },
};

/* Structured data for local search — a counselling practice serving Wakefield
   and clients online. Helps Google understand who we are, what we treat, and
   where we work. */
const practiceSchema = {
  "@context": "https://schema.org",
  "@type": ["MedicalBusiness", "ProfessionalService"],
  "@id": `${SITE_URL}/#practice`,
  name: "NewFuture Therapy",
  description:
    "Compassionate, inclusive counselling and couples therapy for adults of all ages (18+). BACP-accredited, LGBTQIA+ affirming. Wakefield & Online.",
  url: SITE_URL,
  image: `${SITE_URL}/opengraph-image`,
  logo: `${SITE_URL}/icon.svg`,
  areaServed: [
    { "@type": "City", name: "Wakefield" },
    { "@type": "AdministrativeArea", name: "West Yorkshire" },
    "Online",
  ],
  address: {
    "@type": "PostalAddress",
    addressLocality: "Wakefield",
    addressRegion: "West Yorkshire",
    addressCountry: "GB",
  },
  availableLanguage: "English",
  priceRange: "££",
  knowsAbout: [
    "Relationship counselling",
    "Couples therapy",
    "Anxiety",
    "Trauma",
    "Self-esteem",
    "Depression",
    "Attachment",
    "Neurodiversity",
    "LGBTQIA+ affirming therapy",
  ],
  founder: [
    { "@type": "Person", name: "Esther", jobTitle: "Therapist & Co-founder" },
    { "@type": "Person", name: "Laura", jobTitle: "Therapist & Co-founder" },
  ],
  memberOf: {
    "@type": "Organization",
    name: "British Association for Counselling and Psychotherapy",
    alternateName: "BACP",
  },
  makesOffer: {
    "@type": "Offer",
    name: "Free 15-minute initial consultation",
    price: "0",
    priceCurrency: "GBP",
  },
};

const testimonials = [
  {
    quote:
      "Working with Esther gave me a safe space to finally understand patterns I had been repeating for years. I feel genuinely different — lighter, clearer.",
    author: "Individual client",
  },
  {
    quote:
      "We came as a couple feeling disconnected and honestly a bit hopeless. Laura helped us really hear each other for the first time in years.",
    author: "Couples client",
  },
  {
    quote:
      "I was nervous about starting therapy but the warmth and non-judgement I experienced from the very first session made all the difference.",
    author: "Individual client",
  },
];

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(practiceSchema).replace(/</g, "\\u003c") }}
      />

      <HomeHero />

      <EthosQuote />

      <StatsBand />

      {/* Meet the therapists */}
      <section className="py-24 px-6 bg-cream relative overflow-hidden">
        <FloatingLeaves />
        <div className="max-w-6xl mx-auto relative z-10">
          <Reveal className="text-center mb-16">
            <p className="font-body text-sm text-sage-dark uppercase tracking-[0.25em] mb-3">
              About Us
            </p>
            <h2 className="font-heading text-4xl md:text-5xl font-light text-charcoal">
              Meet Esther &amp; Laura
            </h2>
          </Reveal>

          <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-12">
            {(["Esther", "Laura"] as const).map((name) => {
              const story = therapistStories[name];
              return (
                <StaggerItem key={name}>
                  <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-grey-light transition-all duration-500 hover:shadow-xl hover:-translate-y-2 hover:border-sage-light group">
                    <div className="relative overflow-hidden">
                      <PhotoPlaceholder
                        className="w-full h-64 transition-transform duration-700 group-hover:scale-105"
                        src={
                          name === "Esther"
                            ? "/photos/therapist-green-portrait.jpg"
                            : "/photos/therapist-white-armchair.jpg"
                        }
                        alt={`Photo of ${name}`}
                        position={name === "Esther" ? "35% 25%" : "center 25%"}
                      />
                      {story && (
                        <div className="absolute inset-0 flex items-center justify-center bg-charcoal/15 transition-colors duration-300 group-hover:bg-charcoal/25">
                          <StoryVideo name={name} story={story} variant="overlay" />
                        </div>
                      )}
                    </div>
                    <div className="p-8">
                      <h3 className="font-heading text-3xl font-medium text-charcoal mb-1">
                        {name}
                      </h3>
                      <p className="font-body text-xs text-sage-dark uppercase tracking-widest mb-4">
                        Therapist &amp; Co-founder
                      </p>
                      <p className="font-body text-sm text-muted leading-relaxed">
                        {name === "Esther"
                          ? "Specialising in trauma, anxiety, self-esteem and relationships. Currently taking tennis lessons when not in session."
                          : "Specialising in couples therapy, depression, attachment and neurodiversity. Recently discovered an obsession with padel."}
                      </p>
                      {story && (
                        <div className="mt-5">
                          <StoryVideo name={name} story={story} variant="pill" />
                        </div>
                      )}
                    </div>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerGroup>

          <Reveal className="text-center">
            <Link
              href="/about"
              className="inline-flex items-center gap-2 font-body text-sm text-sage-dark border-b border-sage pb-0.5 hover:text-charcoal hover:border-charcoal transition-colors duration-200"
            >
              Read our full story
              <ArrowRight size={14} />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* Areas teaser */}
      <section className="py-24 px-6 bg-sage-pale relative overflow-hidden">
        <Parallax
          speed={0.3}
          className="absolute -top-20 -right-32 w-96 h-96 pointer-events-none"
        >
          <div className="w-full h-full rounded-full bg-sage-light/30 blur-3xl" aria-hidden="true" />
        </Parallax>

        <div className="max-w-6xl mx-auto relative z-10">
          <Reveal className="text-center mb-16">
            <p className="font-body text-sm text-sage-dark uppercase tracking-[0.25em] mb-3">
              What We Offer
            </p>
            <h2 className="font-heading text-4xl md:text-5xl font-light text-charcoal mb-4">
              Areas We Can Support You With
            </h2>
            <p className="font-body text-base text-muted max-w-xl mx-auto">
              You do not need a diagnosis or all the answers before reaching
              out. Sometimes simply recognising that something does not feel
              quite right is enough to begin.
            </p>
          </Reveal>

          <StaggerGroup className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-12">
            {helpAreas.slice(0, 4).map((area) => {
              const Icon = areaIcons[area.id];
              return (
                <StaggerItem key={area.id}>
                  <Link
                    href={`/how-we-can-help/${area.id}`}
                    className="group relative isolate overflow-hidden flex flex-col bg-white rounded-2xl p-6 md:p-7 border border-grey-light shadow-sm h-full transition-[transform,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-sage-light hover:shadow-xl hover:-translate-y-2"
                  >
                    <Spotlight />
                    <span className="relative w-14 h-14 rounded-full bg-sage-pale border border-sage-light flex items-center justify-center mb-5 transition-colors duration-500 group-hover:bg-sage-dark group-hover:border-sage-dark">
                      {Icon && (
                        <Icon
                          size={26}
                          strokeWidth={1.5}
                          className="text-sage-dark transition-colors duration-500 group-hover:text-cream"
                        />
                      )}
                    </span>
                    <h3 className="font-heading text-xl font-medium text-charcoal mb-2 leading-snug group-hover:text-sage-dark transition-colors duration-300">
                      {area.title}
                    </h3>
                    <p className="font-body text-xs text-muted leading-relaxed mb-4">
                      {area.keywords.slice(0, 3).join(" · ")}
                    </p>
                    <span className="mt-auto inline-flex items-center gap-1.5 font-body text-xs text-sage-dark uppercase tracking-[0.2em] opacity-0 translate-y-1 pointer-coarse:opacity-100 pointer-coarse:translate-y-0 transition-all duration-500 group-hover:opacity-100 group-hover:translate-y-0">
                      Explore
                      <ArrowRight size={12} />
                    </span>
                  </Link>
                </StaggerItem>
              );
            })}
          </StaggerGroup>

          <Reveal className="text-center">
            <Button asChild size="lg">
              <Link href="/how-we-can-help">
              See all areas we support
              <ArrowRight size={16} />
              </Link>
            </Button>
          </Reveal>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 px-6 bg-cream">
        <div className="max-w-6xl mx-auto">
          <Reveal className="text-center mb-16">
            <p className="font-body text-sm text-sage-dark uppercase tracking-[0.25em] mb-3">
              Client Experiences
            </p>
            <h2 className="font-heading text-4xl md:text-5xl font-light text-charcoal">
              What People Say
            </h2>
          </Reveal>

          <StaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((t, i) => (
              <StaggerItem key={i}>
                <div className="group relative isolate overflow-hidden bg-sage-pale rounded-2xl p-8 border border-sage-light/50 shadow-sm h-full transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:shadow-xl hover:-translate-y-2">
                  <Spotlight />
                  <Quote size={24} className="relative text-sage-dark mb-4 opacity-50" />
                  <blockquote className="relative font-heading text-xl font-light italic text-charcoal leading-relaxed mb-6">
                    &ldquo;{t.quote}&rdquo;
                  </blockquote>
                  <p className="font-body text-xs text-muted uppercase tracking-widest">
                    {t.author}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </section>

      {/* Everyone Is Welcome */}
      <section className="py-24 px-6 bg-sage-pale relative overflow-hidden">
        <FloatingLeaves className="opacity-50" />
        <div className="max-w-4xl mx-auto relative z-10">
          <Reveal className="text-center mb-12">
            <p className="font-body text-sm text-sage-dark uppercase tracking-[0.25em] mb-3">
              Our Promise
            </p>
            <h2 className="font-heading text-4xl md:text-5xl font-light text-charcoal mb-6">
              Everyone Is Welcome Here
            </h2>
            <p className="font-body text-base text-muted leading-relaxed max-w-2xl mx-auto">
              Therapy only works when you can bring your whole self into the
              room. Whoever you are, however you identify, and whatever stage
              of life you are at, you will find a space here that affirms you
              — without assumptions, without judgement, and without exception.
            </p>
          </Reveal>

          <StaggerGroup className="flex flex-wrap justify-center gap-4">
            {[
              "All sexual orientations",
              "All gender identities",
              "All relationship structures",
              "All ages — 18 to 70 and beyond",
              "All cultural backgrounds and faiths",
              "Neurodivergent-affirming",
            ].map((affirmation) => (
              <StaggerItem key={affirmation}>
                <span className="inline-flex items-center min-h-[44px] font-body text-sm md:text-base bg-white text-sage-dark px-6 py-3 rounded-full border border-sage-light shadow-sm">
                  {affirmation}
                </span>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="py-24 px-6 bg-sage-dark relative overflow-hidden">
        <Parallax speed={-0.2} className="absolute inset-x-0 -inset-y-32 pointer-events-none">
          <div className="w-full h-full opacity-10" aria-hidden="true">
            <svg viewBox="0 0 800 300" fill="none" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
              <ellipse cx="700" cy="150" rx="400" ry="300" fill="#F5F3EF" />
              <ellipse cx="100" cy="200" rx="200" ry="200" fill="#F5F3EF" />
            </svg>
          </div>
        </Parallax>
        <div className="relative z-10 max-w-3xl mx-auto text-center">
          <Reveal>
            <h2 className="font-heading text-4xl md:text-5xl font-light text-cream mb-6">
              Ready to take the first step?
            </h2>
            <p className="font-body text-base text-cream/80 leading-relaxed mb-10 max-w-lg mx-auto">
              We offer a free 15-minute initial consultation so you can find out
              more about how we work and whether we might be a good fit for you.
              There is no pressure and no commitment.
            </p>
            <Button asChild size="lg" variant="onDark">
              <Link href="/contact">
              Get in Touch
              <ArrowRight size={16} />
              </Link>
            </Button>
          </Reveal>
        </div>
      </section>
    </>
  );
}
