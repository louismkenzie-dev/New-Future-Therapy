import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, MessageCircleHeart } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import Reveal from "@/components/motion/Reveal";
import JourneyComposer from "@/components/journey/JourneyComposer";
import JourneyEntryCard from "@/components/journey/JourneyEntryCard";
import JourneyAppInvite from "@/components/journey/JourneyAppInvite";
import { requireEntitlement } from "@/lib/dal/entitlement";
import { listEntries, listLessonJournals } from "@/lib/journey/dal";
import { listSessions } from "@/lib/reflections/dal";
import { JOURNEY_TOPIC_LABELS } from "@/lib/content/journey";
import { courses } from "@/lib/content/courses";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Our Journey",
  robots: { index: false },
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

/* Our Journey: the member's own journal. Entries about each other,
   themselves and the course, plus the journal answers they wrote inside
   lessons. Reflections on an entry is in the app (Apple's on-device model). */
export default async function JourneyPage({
  searchParams,
}: {
  searchParams: Promise<{ prompt?: string }>;
}) {
  const { user } = await requireEntitlement("/learn/journey");
  const { prompt } = await searchParams;
  const [journey, lessonJournals, sessions] = await Promise.all([
    listEntries(user.id),
    listLessonJournals(user.id),
    listSessions(user.id),
  ]);
  const startPrompt = typeof prompt === "string" ? prompt.trim().slice(0, 300) || null : null;
  const courseId = courses[0].id;

  return (
    <>
      <PageHeader
        eyebrow="Your Private Journal"
        title="Our Journey"
        lede="A place to write about how you are feeling about each other, yourself and the course. Your entries are private to you only. Your partner and the NewFuture Therapy team cannot read them."
      />

      <section className="py-16 px-6 bg-cream">
        <div className="max-w-3xl mx-auto space-y-14">
          <Reveal>
            <JourneyAppInvite />
          </Reveal>

          <Reveal>
            {journey.ok ? (
              <JourneyComposer startPrompt={startPrompt} />
            ) : (
              <div className="bg-white rounded-2xl border border-grey-light shadow-sm p-8">
                <h2 className="font-heading text-3xl font-light text-charcoal mb-2">Almost Ready</h2>
                <p className="font-body text-base text-muted leading-relaxed">
                  Our Journey is being set up. Please come back a little later to write your first entry.
                </p>
              </div>
            )}
          </Reveal>

          {journey.entries.length > 0 && (
            <div>
              <h2 className="font-heading text-3xl font-light text-charcoal mb-6">Your Entries</h2>
              <ul className="space-y-5">
                {journey.entries.map((entry) => (
                  <li key={entry.id}>
                    <JourneyEntryCard
                      entry={{
                        id: entry.id,
                        topicLabel: JOURNEY_TOPIC_LABELS[entry.topic],
                        prompt: entry.prompt,
                        text: entry.text,
                        date: formatDate(entry.createdAt),
                      }}
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {lessonJournals.length > 0 && (
            <div>
              <h2 className="font-heading text-3xl font-light text-charcoal mb-2">From Your Lessons</h2>
              <p className="font-body text-base text-muted leading-relaxed mb-6">
                The journal questions you have answered inside the course. Open the lesson to change them.
              </p>
              <ul className="space-y-5">
                {lessonJournals.map((j) => (
                  <li key={j.id} className="bg-white rounded-2xl border border-grey-light shadow-sm p-6 md:p-7">
                    <p className="font-body text-xs text-sage-dark uppercase tracking-[0.2em] mb-1">
                      {j.moduleLabel} · {j.lessonTitle}
                    </p>
                    <h3 className="font-body text-xl font-medium text-charcoal mb-4">{j.title}</h3>
                    <div className="space-y-4">
                      {j.answers.map((a, i) => (
                        <div key={i}>
                          {a.prompt && (
                            <p className="font-heading italic text-lg text-charcoal leading-snug mb-1">{a.prompt}</p>
                          )}
                          <p className="font-body text-base text-charcoal leading-relaxed whitespace-pre-wrap">{a.text}</p>
                        </div>
                      ))}
                    </div>
                    <Link
                      href={`/learn/${courseId}/${j.lessonId}`}
                      className="mt-5 inline-flex items-center gap-2 min-h-[44px] font-body text-sm text-sage-dark hover:text-charcoal transition-colors duration-200"
                    >
                      <BookOpen size={15} />
                      Open the Lesson
                      <ArrowRight size={15} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {sessions.length > 0 && (
            <div>
              <h2 className="font-heading text-2xl font-light text-charcoal mb-2">Earlier Conversations</h2>
              <p className="font-body text-sm text-muted leading-relaxed mb-4">
                Conversations you had with NewFuture Reflections on the website before it moved into the app. You
                can read or delete them.
              </p>
              <ul className="space-y-3">
                {sessions.map((s) => (
                  <li key={s.id}>
                    <Link
                      href={`/learn/reflections?session=${s.id}`}
                      className="flex items-center gap-4 bg-white rounded-xl border border-grey-light px-5 py-4 min-h-[44px] hover:border-sage-light transition-colors duration-200"
                    >
                      <MessageCircleHeart size={18} className="text-sage-dark shrink-0" strokeWidth={1.75} />
                      <span className="flex-1 min-w-0">
                        <span className="block font-body text-sm text-charcoal truncate">{s.title}</span>
                        <span className="block font-body text-xs text-muted mt-0.5">{formatDate(s.updatedAt)}</span>
                      </span>
                      <ArrowRight size={15} className="text-sage-dark" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
