import { History, RotateCcw } from "lucide-react";
import { restoreJourneyWording } from "@/app/actions/journeyCopy";
import { secondaryButton } from "@/components/admin/course/formStyles";
import type { JourneyCopyVersion } from "@/lib/journey/copy";

const when = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/London",
});

function PutBack({ replacedAt }: { replacedAt: string }) {
  return (
    <form action={restoreJourneyWording}>
      <input type="hidden" name="replacedAt" value={replacedAt} />
      <button type="submit" className={secondaryButton}>
        <RotateCcw size={15} aria-hidden />
        Put this wording back
      </button>
    </form>
  );
}

/** The wording before each change, so any edit can be undone with one button. */
export default function JourneyCopyHistory({ history }: { history: JourneyCopyVersion[] }) {
  return (
    <details>
      <summary className="flex items-center gap-2 cursor-pointer list-none min-h-[44px] font-body text-sm text-charcoal hover:text-sage-dark">
        <History size={16} aria-hidden />
        Earlier wording{history.length > 0 && ` · ${history.length}`}
      </summary>
      <div className="mt-4 space-y-3">
        <p className="font-body text-sm text-muted leading-relaxed">
          Each time you save, the wording before it is kept here (the last 20). Putting one back changes the
          whole journal page to how it was then, straight away, and keeps the current wording here too.
        </p>
        <ul className="divide-y divide-grey-light border border-grey-light rounded-xl bg-white">
          {history.map((v) => (
            <li key={v.replacedAt} className="p-4 flex flex-wrap items-center gap-4">
              <p className="flex-1 min-w-[200px] font-body text-sm text-charcoal">
                Before {v.replacedBy} made changes on {when.format(new Date(v.replacedAt))}
              </p>
              <PutBack replacedAt={v.replacedAt} />
            </li>
          ))}
          <li className="p-4 flex flex-wrap items-center gap-4">
            <p className="flex-1 min-w-[200px] font-body text-sm text-charcoal">The original wording</p>
            <PutBack replacedAt="original" />
          </li>
        </ul>
      </div>
    </details>
  );
}
