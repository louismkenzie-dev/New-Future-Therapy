import { Clock } from "lucide-react";
import type { Lesson } from "@/lib/content/courses";
import { formatMinutes, lessonMinutes, lessonTime } from "@/lib/content/courses/timing";

/** "About 42 minutes", with what that time is made of underneath:
   watching, reading and reflecting. */
export default function LessonTimeSummary({
  lesson,
}: {
  lesson: Pick<Lesson, "blocks" | "estimatedMinutes">;
}) {
  const t = lessonTime(lesson);
  const parts = [
    t.watchMinutes > 0 && `${formatMinutes(t.watchMinutes)} video`,
    t.readingMinutes > 0 && `${formatMinutes(t.readingMinutes)} reading`,
    t.reflectionMinutes > 0 && `${formatMinutes(t.reflectionMinutes)} reflection`,
  ].filter(Boolean) as string[];
  const total = lessonMinutes(lesson);
  return (
    <div className="mt-5 flex flex-col items-start gap-1">
      <span className="inline-flex items-center gap-1.5 font-body text-sm text-muted">
        <Clock size={15} aria-hidden />
        About {formatMinutes(total).replace("min", "minutes")}
      </span>
      {parts.length > 1 && (
        <span className="font-body text-sm text-muted">{parts.join(" · ")}</span>
      )}
    </div>
  );
}
