import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Image from "next/image";
import { ArrowRight, Check, Clock, Compass, PlayCircle, Route, Sprout } from "lucide-react";
import Accordion from "@/components/Accordion";
import FloatingLeaves from "@/components/FloatingLeaves";
import Reveal, { StaggerGroup, StaggerItem } from "@/components/motion/Reveal";
import ModuleEmblem from "@/components/course/ModuleEmblem";
import LessonDemo from "@/components/programme/LessonDemo";
import BuyForm from "@/components/programme/BuyForm";
import AnimatedCounter from "@/components/motion/AnimatedCounter";
import Parallax from "@/components/motion/Parallax";
import ProgrammeHero from "@/components/programme/ProgrammeHero";
import WorksheetDemos from "@/components/programme/WorksheetDemos";
import LessonMarquee from "@/components/programme/LessonMarquee";
import YourPathCard from "@/components/programme/YourPathCard";
import ModulePath from "@/components/programme/ModulePath";
import StickyStart from "@/components/programme/StickyStart";
import ModuleDetails from "@/components/programme/ModuleDetails";
import { courses, countLessons, moduleLabel } from "@/lib/content/courses";
import { loadCourse } from "@/lib/content/courses/live";
import { formatMinutes, totalTime } from "@/lib/content/courses/timing";
import { PROGRAMME_ANSWERS, PROGRAMME_FAQS } from "@/lib/content/programmePage";
import { STANDALONE_CAVEAT, fullProgrammePrice } from "@/lib/billing/programme";
import {
  BUNDLE_DISCOUNT_PERCENT,
  START_PATH,
  shownFullPrice,
  shownModulePrice,
} from "@/lib/billing/bundles";
import { formatPence } from "@/lib/billing/plans";
import { lessonThumbnailSrc } from "@/lib/content/courses/thumbnails";
import { getPlaybackTokens, getVideoStill } from "@/lib/mux";

export const metadata: Metadata = {
  title: "The Couples Relationship Programme",
  description:
    "An online programme for couples from NewFuture Therapy: video lessons, guided reflections and practices from Laura and Esther, BACP-registered couples therapists. Take the full programme, or a path of modules tailored to what brings you here.",
  alternates: { canonical: "/couples-relationship-programme" },
};

const COURSE_ID = courses[0].id;

/* Rebuilt hourly so the signed video tokens (valid 6 hours) never go stale,
   and so a new intro video uploaded in the course editor appears. */
export const revalidate = 3600;

/* Stills taken from Laura and Esther's own videos, for the hero and the
   "Guided by" collage. Each is one frame, this many seconds in. They need
   the video signing keys, so they appear on the live site only; anywhere
   else (and if a video is missing) the practice photographs are used.
   Set to false to always use the photographs. */
const VIDEO_STILLS = true;
/* The very first frame, chosen by Louis: both looking at the camera. */
const WELCOME_STILL_AT = 0;
const LESSON_STILL_AT = 40;

const PHOTOS = [
  { src: "/photos/therapist-green-session.jpg", alt: "Esther, smiling, in conversation during a session" },
  { src: "/photos/therapist-white-armchair.jpg", alt: "Laura, seated in an armchair, listening" },
  { src: "/photos/twins-laptop.jpg", alt: "Laura and Esther looking at a laptop together, laughing" },
];

const HOW_IT_WORKS = [
  {
    icon: Compass,
    title: "Tell Us What Brings You Here",
    body: "Three short questions, in your own time. Nothing you choose is shared with anyone.",
  },
  {
    icon: Route,
    title: "Receive Your Tailored Path",
    body: "We suggest the modules that fit, explain why, and show the saving for taking them together.",
  },
  {
    icon: Sprout,
    title: "Begin Together, Privately",
    body: "Two linked logins, each fully private. Watch, reflect and talk, at a pace that suits you both.",
  },
];

export default async function CouplesProgrammePage() {
  const course = await loadCourse(COURSE_ID);
  if (!course) notFound();

  const all = totalTime(course.modules.flatMap((m) => m.lessons));
  const lessonCount = countLessons(course);
  const modules = course.modules.filter((m) => m.number !== 0);
  const intro = course.modules.find((m) => m.number === 0);
  const fullPrice = fullProgrammePrice(course.id);
  const fullShown = shownFullPrice(course.id);
  const oneByOne = modules.reduce((sum, m) => sum + shownModulePrice(course.id, m.id).pence, 0);
  const anyExample = fullShown.example || modules.some((m) => shownModulePrice(course.id, m.id).example);
  const topSaving = Math.max(...Object.values(BUNDLE_DISCOUNT_PERCENT));
  const previewLesson = course.modules.flatMap((m) => m.lessons).find((l) => l.preview);
  /* The video at the top is Laura and Esther's welcome from the
     Introduction (the first video in the free preview lesson). */
  const welcomeVideo = previewLesson?.blocks.find(
    (b): b is Extract<typeof b, { kind: "video" }> => b.kind === "video" && Boolean(b.playbackId)
  );
  const trailerId = welcomeVideo?.playbackId || course.trailerPlaybackId;
  const trailerTokens = trailerId ? await getPlaybackTokens(trailerId) : {};

  /* One frame from the welcome, and one from the first video of each of the
     first few modules. */
  const lessonVideoIds = modules
    .map(
      (m) =>
        m.lessons
          .flatMap((l) => l.blocks)
          .find((b): b is Extract<typeof b, { kind: "video" }> => b.kind === "video" && Boolean(b.playbackId))
          ?.playbackId
    )
    .filter((id): id is string => Boolean(id))
    .slice(0, 3);
  const [heroStill, ...lessonStills] = VIDEO_STILLS
    ? await Promise.all([
        trailerId ? getVideoStill(trailerId, WELCOME_STILL_AT, 1280) : null,
        ...lessonVideoIds.map((id) => getVideoStill(id, LESSON_STILL_AT)),
      ])
    : [null];
  const stills = lessonStills.filter((s): s is string => Boolean(s));
  const collage =
    stills.length === 3
      ? stills.map((src, i) => ({ src, alt: `A still from one of the programme videos (${i + 1} of 3)`, remote: true }))
      : PHOTOS.map((p) => ({ ...p, remote: false }));

  const marquee = course.modules
    .flatMap((m) => m.lessons)
    .map((l) => ({ src: lessonThumbnailSrc(l.id), title: l.title }))
    .filter((c): c is { src: string; title: string } => Boolean(c.src))
    .slice(0, 18);

  return (
    <>
      <ProgrammeHero
        imageSrc={heroStill ?? "/photos/twins-laptop.jpg"}
        imageAlt={
          heroStill
            ? "Laura and Esther in their welcome video"
            : "Laura and Esther looking at a laptop together, laughing"
        }
        remoteImage={Boolean(heroStill)}
        playbackId={trailerId}
        tokens={trailerTokens}
        videoTitle={welcomeVideo?.title || "Welcome from Laura and Esther"}
      />

      {/* What the programme is, with a working miniature of a lesson */}
      <section className="py-16 md:py-24 px-6 bg-cream relative overflow-hidden">
        <FloatingLeaves />
        <div className="max-w-6xl mx-auto relative z-10">
          <Reveal className="text-center max-w-3xl mx-auto mb-10 md:mb-14">
            <p className="font-body text-sm text-sage-dark uppercase tracking-[0.25em] mb-3">How It Feels</p>
            <h2 className="font-heading text-4xl md:text-5xl font-light text-charcoal mb-6">
              Guided by Laura and Esther, Wherever You Are
            </h2>
            <p className="font-body text-base text-muted leading-relaxed">
              Video lessons, guided reflections and practical exercises, created and recorded by Laura and
              Esther, BACP-registered couples therapists. Work through it together with linked accounts, at
              times that suit you, with everything you write kept private unless you choose to share it.
            </p>
            <div className="grid grid-cols-3 gap-4 md:flex md:justify-center md:gap-x-14 mt-8 text-left md:text-center">
              <Stat value={modules.length} label="Modules" />
              <Stat value={lessonCount} label="Lessons" />
              <Stat value={Math.floor(all.totalMinutes / 60)} suffix="+" label="Hours of guided work" />
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <LessonDemo
              imageSrc={collage[0].src}
              imageAlt={collage[0].alt}
              remote={collage[0].remote}
            />
          </Reveal>
          {previewLesson && (
            <Reveal className="text-center mt-8">
              <Link
                href={`/learn/${course.id}/${previewLesson.id}`}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] font-body text-sm border border-grey-light bg-white text-charcoal px-8 rounded-full hover:border-sage-light hover:text-sage-dark transition-colors duration-200"
              >
                Try the Free Preview
                <ArrowRight size={16} aria-hidden />
              </Link>
            </Reveal>
          )}
        </div>
      </section>

      {/* Inside the programme: moving demos */}
      <section className="py-16 md:py-24 px-6 bg-sage-pale">
        <div className="max-w-6xl mx-auto">
          <Reveal className="text-center mb-16">
            <p className="font-body text-sm text-sage-dark uppercase tracking-[0.25em] mb-3">Inside the Programme</p>
            <h2 className="font-heading text-4xl md:text-5xl font-light text-charcoal mb-4">
              More Than Watching: Reflecting, Talking, Practising
            </h2>
            <p className="font-body text-base text-muted max-w-2xl mx-auto">
              Between the videos, the programme gives you somewhere to think, and gentle ways to bring what
              you notice to each other. These are demonstrations, not the real exercises.
            </p>
          </Reveal>
          <WorksheetDemos />
        </div>
      </section>

      {/* Laura and Esther */}
      <section className="py-16 md:py-24 px-6 bg-cream overflow-hidden">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="relative h-[26rem] sm:h-[32rem]" aria-label={stills.length === 3 ? "Stills from the programme videos" : undefined}>
            <span className="pointer-events-none absolute left-6 top-10 w-72 h-72 rounded-full bg-sage-light/40 blur-3xl" aria-hidden />
            <Parallax speed={0.08} className="absolute left-0 top-0 w-[68%]">
              <Reveal>
                <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-grey-light shadow-lg">
                  <Image src={collage[0].src} alt={collage[0].alt} fill unoptimized={collage[0].remote} sizes="(min-width: 1024px) 380px, 68vw" className="object-cover object-[50%_25%]" />
                </div>
              </Reveal>
            </Parallax>
            <Parallax speed={-0.1} className="absolute right-0 top-[30%] w-[54%]">
              <Reveal delay={0.15}>
                <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-grey-light shadow-sm">
                  <Image src={collage[1].src} alt={collage[1].alt} fill unoptimized={collage[1].remote} sizes="(min-width: 1024px) 300px, 54vw" className="object-cover object-[50%_25%]" />
                </div>
              </Reveal>
            </Parallax>
            <Parallax speed={0.04} className="absolute left-[10%] bottom-0 w-[52%]">
              <Reveal delay={0.3}>
                <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-grey-light shadow-sm">
                  <Image src={collage[2].src} alt={collage[2].alt} fill unoptimized={collage[2].remote} sizes="(min-width: 1024px) 290px, 52vw" className="object-cover object-[50%_25%]" />
                </div>
              </Reveal>
            </Parallax>
          </div>
          <Reveal>
            <p className="font-body text-sm text-sage-dark uppercase tracking-[0.25em] mb-3">Your Guides</p>
            <h2 className="font-heading text-4xl md:text-5xl font-light text-charcoal mb-6">
              Two Therapists, in Every Lesson
            </h2>
            <p className="font-heading text-2xl font-light italic text-charcoal leading-snug mb-8">
              Growth begins with understanding, and we will be with you for each step of it.
            </p>
            <ul className="space-y-4">
              {(PROGRAMME_ANSWERS.find((a) => a.heading === "Why Laura and Esther")?.points ?? []).map((p) => (
                <li key={p} className="flex gap-3 font-body text-base text-muted leading-relaxed">
                  <Check size={18} className="text-sage-dark shrink-0 mt-1" aria-hidden />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/about"
              className="inline-flex items-center gap-2 min-h-[44px] mt-8 font-body text-sm text-sage-dark hover:text-charcoal transition-colors duration-200"
            >
              Meet Laura and Esther
              <ArrowRight size={15} aria-hidden />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* Lesson cards drifting past */}
      {marquee.length >= 4 && (
        <section className="py-16 md:py-24 bg-sage-dark overflow-hidden">
          <Reveal className="text-center mb-14 px-6">
            <p className="font-body text-sm text-sage-light uppercase tracking-[0.25em] mb-3">Every Lesson</p>
            <h2 className="font-heading text-4xl md:text-5xl font-light text-cream mb-4">
              {lessonCount} Lessons, Each With Its Own Moving Graphics
            </h2>
            <p className="font-body text-base text-sage-light max-w-2xl mx-auto">
              Animated illustrations play beside every video, in step with what Laura and Esther are saying,
              so the ideas are easier to see, remember and talk about.
            </p>
          </Reveal>
          <LessonMarquee cards={marquee} />
        </section>
      )}

      {/* Esther's answers: who it is for, what you practise, why choose it */}
      <section className="py-16 md:py-24 px-6 bg-sage-pale">
        <div className="max-w-6xl mx-auto">
          <StaggerGroup className="flex overflow-x-auto snap-x snap-mandatory gap-4 -mx-6 px-6 pb-4 [scrollbar-width:none] md:mx-0 md:px-0 md:pb-0 md:overflow-visible md:grid md:grid-cols-3 md:gap-8">
            {PROGRAMME_ANSWERS.filter((a) => a.heading !== "Why Laura and Esther").map((a) => (
              <StaggerItem key={a.heading} className="snap-center shrink-0 w-[84%] md:w-auto">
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
      <section id="modules" className="py-16 md:py-24 px-6 bg-cream scroll-mt-24">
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
          {/* Phones: one path to follow, each stop opening a sheet. */}
          <div className="md:hidden">
            <ModulePath
              modules={modules.map((m) => {
                const price = shownModulePrice(course.id, m.id);
                return {
                  id: m.id,
                  label: moduleLabel(m),
                  title: m.title,
                  tagline: m.overview?.tagline ?? m.lede,
                  meta: `${m.lessons.length} ${m.lessons.length === 1 ? "lesson" : "lessons"} · about ${formatMinutes(totalTime(m.lessons).totalMinutes)}`,
                  price: `On its own: ${formatPence(price.pence)}${price.example ? " (example price)" : ""}`,
                  overview: m.overview,
                };
              })}
            />
          </div>
          <StaggerGroup className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {modules.map((m) => {
              const t = totalTime(m.lessons);
              const price = shownModulePrice(course.id, m.id);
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
                    <p className="mt-2 font-body text-sm text-charcoal">
                      On its own: {formatPence(price.pence)}
                      {price.example ? " (example price)" : ""}
                    </p>
                    {m.overview && (
                      <ModuleDetails
                        label={moduleLabel(m)}
                        title={m.title}
                        tagline={m.overview.tagline ?? m.lede}
                        meta={`${m.lessons.length} ${m.lessons.length === 1 ? "lesson" : "lessons"} · about ${formatMinutes(t.totalMinutes)}`}
                        price={`On its own: ${formatPence(price.pence)}${price.example ? " (example price)" : ""}`}
                        overview={m.overview}
                      />
                    )}
                  </article>
                </StaggerItem>
              );
            })}
          </StaggerGroup>
        </div>
      </section>

      {/* How it works, and ways to begin */}
      <section id="options" className="py-16 md:py-24 px-6 bg-sage-pale scroll-mt-24">
        <div className="max-w-6xl mx-auto">
          <Reveal className="text-center mb-14">
            <p className="font-body text-sm text-sage-dark uppercase tracking-[0.25em] mb-3">Ways to Begin</p>
            <h2 className="font-heading text-4xl md:text-5xl font-light text-charcoal mb-4">
              A Path Tailored to You, or the Full Programme
            </h2>
            <p className="font-body text-base text-muted max-w-xl mx-auto">
              One payment, no subscription, and one purchase covers you and your partner.
            </p>
          </Reveal>

          <StaggerGroup className="relative grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
            <span className="hidden md:block absolute left-[16%] right-[16%] top-7 h-px bg-sage-light" aria-hidden />
            {HOW_IT_WORKS.map((step, i) => (
              <StaggerItem key={step.title} className="relative text-center">
                <span className="relative inline-flex items-center justify-center w-14 h-14 rounded-full bg-white border border-sage-light text-sage-dark mb-5">
                  <step.icon size={22} strokeWidth={1.75} aria-hidden />
                </span>
                <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em] mb-2">Step {i + 1}</p>
                <h3 className="font-body text-xl font-medium text-charcoal mb-2">{step.title}</h3>
                <p className="font-body text-base text-muted leading-relaxed max-w-xs mx-auto">{step.body}</p>
              </StaggerItem>
            ))}
          </StaggerGroup>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
            <Reveal>
              <YourPathCard saving={`at up to ${topSaving}% less than buying them one by one`} />
            </Reveal>

            <Reveal delay={0.15}>
              <div className="bg-white rounded-2xl border border-grey-light shadow-sm p-8 md:p-10 h-full">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em]">Everything, in Order</p>
                  {fullShown.example && (
                    <span className="shrink-0 font-body text-xs text-charcoal bg-sage-pale border border-sage-light px-3 py-1 rounded-full">
                      Example price
                    </span>
                  )}
                </div>
                <h3 className="font-heading text-3xl font-light text-charcoal">The Full Programme</h3>
                <p className="flex flex-wrap items-baseline gap-x-3 mt-4">
                  <span className="font-heading text-5xl font-light text-sage-dark">{formatPence(fullShown.pence)}</span>
                  {oneByOne > fullShown.pence && (
                    <span className="font-body text-base text-muted">
                      <span className="sr-only">instead of </span>
                      <s>{formatPence(oneByOne)}</s> bought one by one
                    </span>
                  )}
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
            </Reveal>
          </div>
          <p className="font-body text-sm text-muted leading-relaxed text-center max-w-2xl mx-auto mt-8">
            {STANDALONE_CAVEAT}
            {anyExample ? " Prices marked as examples are placeholders while Laura and Esther confirm the final figures." : ""}
          </p>
        </div>
      </section>

      {/* Everyone is welcome */}
      <section className="py-16 md:py-24 px-6 bg-sage-dark relative overflow-hidden">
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
      <section className="py-16 md:py-24 px-6 bg-cream">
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
      <section className="py-16 md:py-24 px-6 bg-charcoal">
        <div className="max-w-3xl mx-auto text-center">
          <Reveal>
            <h2 className="font-heading text-4xl md:text-5xl font-light text-cream mb-6">Growth Begins With Understanding</h2>
            <p className="font-body text-base text-sage-light leading-relaxed mb-10 max-w-xl mx-auto">
              Begin when you are ready, at your own pace, with no pressure. If you would rather talk first, we
              offer a free 15-minute initial consultation.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href={START_PATH}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] font-body text-sm bg-sage text-cream px-8 py-4 rounded-full hover:bg-sage-light hover:text-charcoal transition-colors duration-200"
              >
                Find Your Starting Point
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
      <StickyStart note="Three short questions to find where to begin." />
    </>
  );
}

function Stat({ value, suffix = "", label }: { value: number; suffix?: string; label: string }) {
  return (
    <div>
      <AnimatedCounter value={value} suffix={suffix} className="block font-heading text-4xl font-light text-sage-dark tabular-nums" />
      <p className="font-body text-xs text-muted uppercase tracking-widest mt-1">{label}</p>
    </div>
  );
}
