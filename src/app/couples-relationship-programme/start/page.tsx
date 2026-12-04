import type { Metadata } from "next";
import { notFound } from "next/navigation";
import StartingPointFunnel, { type FunnelModule } from "@/components/programme/StartingPointFunnel";
import { courses, countLessons } from "@/lib/content/courses";
import { loadCourse } from "@/lib/content/courses/live";
import { formatMinutes, totalTime } from "@/lib/content/courses/timing";
import { shownFullPrice, shownModulePrice } from "@/lib/billing/bundles";
import { SIGNUPS_OPEN } from "@/lib/launch";

/* "What brings you here today?": the way in for anyone new. Three short
   questions, then a tailored path of modules beside the full programme.
   The questions, the modules each answer points to and the example prices
   all live in src/lib/billing/bundles.ts. */

export const metadata: Metadata = {
  title: "Find Your Starting Point",
  description:
    "Three short questions to find the right place to begin the Couples Relationship Programme from NewFuture Therapy: a tailored path of modules, or the full programme.",
  alternates: { canonical: "/couples-relationship-programme/start" },
};

const COURSE_ID = courses[0].id;

export default async function StartPage({
  searchParams,
}: {
  searchParams: Promise<{ consent?: string }>;
}) {
  const [{ consent }, course] = await Promise.all([searchParams, loadCourse(COURSE_ID)]);
  if (!course) notFound();

  const modules: FunnelModule[] = course.modules
    .filter((m) => m.number !== 0)
    .map((m) => ({
      id: m.id,
      number: m.number,
      title: m.title,
      tagline: m.overview?.tagline ?? m.lede,
      lessons: m.lessons.length,
      time: formatMinutes(totalTime(m.lessons).totalMinutes),
      price: shownModulePrice(course.id, m.id),
    }));

  return (
    <StartingPointFunnel
      courseId={course.id}
      modules={modules}
      fullPrice={shownFullPrice(course.id)}
      totalLessons={countLessons(course)}
      signupsOpen={SIGNUPS_OPEN}
      consentNeeded={consent === "needed"}
    />
  );
}
