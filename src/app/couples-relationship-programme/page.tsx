import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, Clock, PlayCircle } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import Accordion from "@/components/Accordion";
import FloatingLeaves from "@/components/FloatingLeaves";
import Reveal, { StaggerGroup, StaggerItem } from "@/components/motion/Reveal";
import ModuleEmblem from "@/components/course/ModuleEmblem";
import TrailerPlayer from "@/components/course/TrailerPlayer";
import BuyForm from "@/components/programme/BuyForm";
import ExplainFurther from "@/components/programme/ExplainFurther";
import { ModuleOverviewToggle } from "@/components/programme/ModuleOverview";
import { courses, countLessons, moduleLabel } from "@/lib/content/courses";
import { loadCourse } from "@/lib/content/courses/live";
import { formatMinutes, totalTime } from "@/lib/content/courses/timing";
import { PROGRAMME_ANSWERS, PROGRAMME_FAQS } from "@/lib/content/programmePage";
import {
  STANDALONE_CAVEAT,
  fullProgrammePrice,
  isSoldSeparately,
  modulePrice,
} from "@/lib/billing/programme";
import { formatPence } from "@/lib/billing/plans";
import { getPlaybackTokens } from "@/lib/mux";

export const metadata: Metadata = {
  title: "The Couples Relationship Programme",
  description:
    "An online programme for couples from NewFuture Therapy: video lessons, guided reflections and practices from Laura and Esther, BACP-registered couples therapists. Buy the full programme or start with one module.",
  alternates: { canonical: "/couples-relationship-programme" },
};

const COURSE_ID = courses[0].id;

/* Rebuilt hourly so the signed video tokens (valid 6 hours) never go stale,
   and so a new intro video uploaded in the course editor appears. */
export const revalidate = 3600;

export default async function CouplesProgrammePage() {
  const course = await loadCourse(COURSE_ID);
  if (!course) notFound();

  const all = totalTime(course.modules.flatMap((m) => m.lessons));
  const lessonCount = countLessons(course);
  const modules = course.modules.filter((m) => m.number !== 0);
  const intro = course.modules.find((m) => m.number === 0);
  const fullPrice = fullProgrammePrice(course.id);
  const singles = modules.filter((m) => isSoldSeparately(course.id, m));
  const previewLesson = course.modules.flatMap((m) => m.lessons).find((l) => l.preview);
  /* The video at the top is Laura and Esther's welcome from the
     Introduction (the first video in the free preview lesson). */
  const welcomeVideo = previewLesson?.blocks.find(
    (b): b is Extract<typeof b, { kind: "video" }> => b.kind === "video" && Boolean(b.playbackId)
  );
  const trailerId = welcomeVideo?.playbackId || course.trailerPlaybackId;
  const trailerTokens = trailerId ? await getPlaybackTokens(trailerId) : {};

  return (
    <>
      <PageHeader
        eyebrow="Online, at Your Own Pace"
        title="The Couples Relationship Programme"
        lede="Growth begins with understanding: of yourself, of each other, and of the patterns that shape how you love."
      />

      {/* Overview */}
      <section className="py-24 px-6 bg-cream relative overflow-hidden">
        <FloatingLeaves />
        <div className="max-w-6xl mx-auto relative z-10 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <Reveal>
            <p className="font-body text-sm text-sage-dark uppercase tracking-[0.25em] mb-3">The Programme</p>
            <h2 className="font-heading text-4xl md:text-5xl font-light text-charcoal mb-6">
              Guided by Laura and Esther, Wherever You Are
            </h2>
            <p className="font-body text-base text-muted leading-relaxed mb-4">
              Video lessons, guided reflections and practical exercises, created and recorded by Laura and
              Esther, BACP-registered couples therapists. Work through it together with linked accounts, at
              times that suit you, with everything you write kept private unless you choose to share it.
            </p>
            <p className="font-body text-base text-muted leading-relaxed">
              Take the full programme, or begin with the module that feels most relevant to you now. Every
              purchase includes the Introduction.
            </p>
            <div className="flex flex-wrap gap-8 mt-8">
              <Stat value={`${modules.length}`} label="Modules" />
              <Stat value={`${lessonCount}`} label="Lessons" />
              <Stat value={`${Math.floor(all.totalMinutes / 60)}+`} label="Hours of guided work" />
            </div>
            <div className="flex flex-col sm:flex-row gap-4 mt-10">
              <Link
                href="#options"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] font-body text-sm bg-sage-dark text-cream px-8 py-4 rounded-full hover:bg-charcoal transition-colors duration-200"
              >
                See Ways to Begin
                <ArrowRight size={16} aria-hidden />
              </Link>
              {previewLesson && (
                <Link
                  href={`/learn/${course.id}/${previewLesson.id}`}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] font-body text-sm border border-grey-light text-charcoal px-8 py-4 rounded-full hover:border-sage-light hover:text-sage-dark transition-colors duration-200"
                >
                  Try the Free Preview
                </Link>
              )}
            </div>
          </Reveal>
          <Reveal delay={0.15}>
            {trailerId ? (
              <TrailerPlayer
                playbackId={trailerId}
                tokens={trailerTokens}
                title={welcomeVideo?.title || "Welcome from Laura and Esther"}
              />
            ) : (
              <div className="rounded-2xl border border-grey-light shadow-sm bg-sage-pale aspect-video flex flex-col items-center justify-center gap-3 text-sage-dark">
                <PlayCircle size={48} strokeWidth={1.5} aria-hidden />
                <p className="font-body text-sm">Programme trailer coming soon</p>
              </div>
            )}
          </Reveal>
        </div>
      </section>

      {/* Esther's four answers */}
      <section className="py-24 px-6 bg-sage-pale">
        <div className="max-w-6xl mx-auto">
          <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {PROGRAMME_ANSWERS.map((a) => (
              <StaggerItem key={a.heading}>
                <div className="bg-white rounded-2xl border border-grey-light shadow-sm p-8 h-full">
                  <span className="block w-8 h-0.5 bg-sage mb-5" aria-hidden />
                  <h2 className="font-heading text-3xl font-light text-charcoal mb-5">{a.heading}</h2>
                  <ul className="space-y-3">
                    {a.points.map((p) => (
                      <li key={p} className="flex gap-3 font-body text-base text-muted leading-relaxed">
                        <Check size={18} className="text-sage-dark shrink-0 mt-1" aria-hidden />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </section>

      {/* The modules */}
      <section className="py-24 px-6 bg-cream">
        <div className="max-w-6xl mx-auto">
          <Reveal className="text-center mb-16">
            <p className="font-body text-sm text-sage-dark uppercase tracking-[0.25em] mb-3">What Each Module Offers</p>
            <h2 className="font-heading text-4xl md:text-5xl font-light text-charcoal mb-4">
              {modules.length} Modules, One Path
            </h2>
            <p className="font-body text-base text-muted max-w-2xl mx-auto">
              {intro
                ? `Everything begins with the Introduction (about ${formatMinutes(totalTime(intro.lessons).totalMinutes)}), which comes with every purchase. `
                : ""}
              Times include the videos, the reading and the reflections.
            </p>
          </Reveal>
          <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {modules.map((m) => {
              const t = totalTime(m.lessons);
              const price = modulePrice(course.id, m.id);
              return (
                <StaggerItem key={m.id}>
                  <article className="bg-white rounded-2xl border border-grey-light shadow-sm p-8 h-full flex flex-col transition-all duration-500 hover:-translate-y-2 hover:shadow-xl hover:border-sage-light">
                    <ModuleEmblem moduleId={m.id} />
                    <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em] mt-5 mb-1.5">
                      {moduleLabel(m)}
                    </p>
                    <h3 className="font-body text-xl font-medium text-charcoal mb-3">{m.title}</h3>
                    <p className="font-body text-base text-muted leading-relaxed flex-1">{m.overview?.tagline ?? m.lede}</p>
                    <p className="mt-5 inline-flex items-center gap-1.5 font-body text-sm text-muted">
                      <Clock size={15} aria-hidden />
                      {m.lessons.length} {m.lessons.length === 1 ? "lesson" : "lessons"} · about{" "}
                      {formatMinutes(t.totalMinutes)}
                    </p>
                    {price !== null && (
                      <p className="mt-2 font-body text-sm text-charcoal">On its own: {formatPence(price)}</p>
                    )}
                    {m.overview && <ModuleOverviewToggle overview={m.overview} />}
                  </article>
                </StaggerItem>
              );
            })}
          </StaggerGroup>
        </div>
      </section>

      {/* Ways to begin */}
      <section id="options" className="py-24 px-6 bg-sage-pale scroll-mt-24">
        <div className="max-w-6xl mx-auto">
          <Reveal className="text-center mb-12">
            <p className="font-body text-sm text-sage-dark uppercase tracking-[0.25em] mb-3">Ways to Begin</p>
            <h2 className="font-heading text-4xl md:text-5xl font-light text-charcoal mb-4">
              The Full Programme, or One Module
            </h2>
            <p className="font-body text-base text-muted max-w-xl mx-auto">
              One payment, no subscription, and one purchase covers you and your partner.
            </p>
          </Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            <div className="bg-white rounded-2xl border border-grey-light shadow-sm p-8 md:p-10">
              <h3 className="font-heading text-3xl font-light text-charcoal">The Full Programme</h3>
              <p className="font-heading text-5xl font-light text-sage-dark mt-4">
                {fullPrice === null ? "Price to be confirmed" : formatPence(fullPrice)}
              </p>
              <ul className="mt-6 space-y-3">
                {[
                  `The Introduction and all ${modules.length} modules`,
                  "Two linked accounts, each fully private",
                  "Every reflection, worksheet and practice",
                  "Keep your access and come back at any time",
                ].map((f) => (
                  <li key={f} className="flex gap-3 font-body text-sm text-muted leading-relaxed">
                    <Check size={18} className="text-sage-dark shrink-0" aria-hidden />
                    {f}
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                <BuyForm courseId={course.id} scope="programme" pricePence={fullPrice} label="Begin the Full Programme" />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-grey-light shadow-sm p-8 md:p-10">
              <h3 className="font-heading text-3xl font-light text-charcoal">Start With One Module</h3>
              <p className="font-body text-base text-muted leading-relaxed mt-4">{STANDALONE_CAVEAT}</p>
              {singles.length === 0 ? (
                <p className="mt-6 font-body text-sm text-sage-dark bg-sage-pale border border-sage-light/50 px-6 py-3 rounded-full text-center">
                  Module prices to be confirmed
                </p>
              ) : (
                <ul className="mt-6 divide-y divide-grey-light border-t border-grey-light">
                  {singles.map((m) => (
                    <li key={m.id} className="py-5 space-y-3">
                      <p className="font-body text-base font-medium text-charcoal">
                        {moduleLabel(m)}: {m.title}
                      </p>
                      <ExplainFurther moduleId={m.id} />
                      <BuyForm
                        courseId={course.id}
                        scope="module"
                        moduleId={m.id}
                        pricePence={modulePrice(course.id, m.id)}
                        label="Start With This Module"
                        variant="secondary"
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Everyone is welcome */}
      <section className="py-24 px-6 bg-sage-dark relative overflow-hidden">
        <div className="max-w-3xl mx-auto text-center relative z-10">
          <Reveal>
            <p className="font-body text-sm text-sage-light uppercase tracking-[0.25em] mb-6">Everyone Is Welcome Here</p>
            <p className="font-heading text-3xl md:text-4xl font-light italic text-cream leading-snug">
              Whatever shape your love takes, and whatever season of life you are in, this programme was written
              with you in mind.
            </p>
            <p className="font-body text-base text-sage-light leading-relaxed mt-8 max-w-2xl mx-auto">
              We affirm people of all sexual orientations and gender identities, and we treat monogamous,
              non-monogamous and polyamorous relationships with equal care throughout. The programme serves
              adults of all ages, from early adulthood to later life.
            </p>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-24 px-6 bg-cream">
        <div className="max-w-3xl mx-auto">
          <Reveal className="text-center mb-12">
            <p className="font-body text-sm text-sage-dark uppercase tracking-[0.25em] mb-3">Questions, Answered</p>
            <h2 className="font-heading text-4xl md:text-5xl font-light text-charcoal">Before You Begin</h2>
          </Reveal>
          <Accordion
            items={PROGRAMME_FAQS.map((faq, i) => ({
              id: `programme-faq-${i}`,
              title: faq.question,
              summary: "",
              body: faq.answer,
            }))}
          />
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-24 px-6 bg-charcoal">
        <div className="max-w-3xl mx-auto text-center">
          <Reveal>
            <h2 className="font-heading text-4xl md:text-5xl font-light text-cream mb-6">Growth Begins With Understanding</h2>
            <p className="font-body text-base text-sage-light leading-relaxed mb-10 max-w-xl mx-auto">
              Begin when you are ready, at your own pace, with no pressure. If you would rather talk first, we
              offer a free 15-minute initial consultation.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="#options"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] font-body text-sm bg-sage text-cream px-8 py-4 rounded-full hover:bg-sage-light hover:text-charcoal transition-colors duration-200"
              >
                See Ways to Begin
                <ArrowRight size={16} aria-hidden />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] font-body text-sm border border-sage-light text-sage-light px-8 py-4 rounded-full hover:bg-sage-dark transition-colors duration-200"
              >
                Book a Free Consultation
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="font-heading text-4xl font-light text-sage-dark">{value}</p>
      <p className="font-body text-xs text-muted uppercase tracking-widest mt-1">{label}</p>
    </div>
  );
}
