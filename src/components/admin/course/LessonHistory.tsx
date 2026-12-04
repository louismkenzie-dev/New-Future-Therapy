import { History, RotateCcw } from "lucide-react";
import { restoreLesson } from "@/app/actions/courseEditor";
import type { LessonVersion } from "@/lib/dal/courseEditor";
import { secondaryButton } from "./formStyles";

const when = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/London",
});

/** Earlier copies of the lesson, so an accidental change (sections moved,
   removed or rewritten) can be put back with one button. */
export default function LessonHistory({
  lessonId,
  versions,
}: {
  lessonId: string;
  versions: LessonVersion[];
}) {
  return (
    <details className="group">
      <summary className="flex items-center gap-2 cursor-pointer list-none min-h-[44px] font-body text-sm text-charcoal hover:text-sage-dark">
        <History size={16} aria-hidden />
        Earlier Versions{versions.length > 0 && ` · ${versions.length}`}
      </summary>
      <div className="mt-4 space-y-3">
        <p className="font-body text-sm text-muted leading-relaxed">
          Each time this lesson is saved, the version before it is kept here. If something was moved or
          removed by mistake, put back the version from just before it happened. Putting one back keeps the
          current version here too, so nothing is lost.
        </p>
        {versions.length === 0 ? (
          <p className="font-body text-sm text-muted">
            No earlier versions yet. They start being kept from the next save.
          </p>
        ) : (
          <ul className="divide-y divide-grey-light border border-grey-light rounded-xl bg-white">
            {versions.map((v) => (
              <li key={v.id} className="p-4 flex flex-wrap items-center gap-4">
                <div className="flex-1 min-w-[200px]">
                  <p className="font-body text-sm text-charcoal">
                    Before the change on {when.format(new Date(v.savedAt))}
                  </p>
                  <p className="font-body text-xs text-muted mt-1">
                    {v.sectionCount} sections, starting: {v.firstSections.join(" · ")}
                  </p>
                </div>
                <form action={restoreLesson}>
                  <input type="hidden" name="lessonId" value={lessonId} />
                  <input type="hidden" name="versionId" value={v.id} />
                  <button type="submit" className={secondaryButton}>
                    <RotateCcw size={15} aria-hidden />
                    Put This Version Back
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
