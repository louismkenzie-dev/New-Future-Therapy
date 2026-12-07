/* Two partners' shared answers, question by question: one card per
   question, the two answers next to each other on a computer and one above
   the other on a phone. Used by every exercise that can be shared. */

export interface SideBySideRow {
  key: string;
  /** The question as the viewer saw it. */
  label: string;
  mine: { scale?: number; text?: string };
  /** The question as the partner saw it, when it differs (paired "compare"). */
  theirLabel?: string;
  theirs: { scale?: number; text?: string };
}

function ScaleReadout({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-3 mb-2">
      <div className="flex-1 h-1.5 rounded-full bg-sage-pale overflow-hidden">
        <div className="h-full bg-sage rounded-full" style={{ width: `${value * 10}%` }} />
      </div>
      <span className="font-heading text-xl font-light text-sage-dark w-12 text-right">
        {value}
        <span className="font-body text-xs text-grey-mid"> /10</span>
      </span>
    </div>
  );
}

function Answer({ value }: { value: { scale?: number; text?: string } }) {
  return (
    <>
      {value.scale !== undefined && <ScaleReadout value={value.scale} />}
      <p className="font-body text-base text-charcoal leading-relaxed whitespace-pre-line">
        {value.text || <span className="text-grey-mid italic">No written answer</span>}
      </p>
    </>
  );
}

export default function SideBySide({
  rows,
  viewerFirst,
  partnerFirst,
  heading = "Side by Side",
}: {
  rows: SideBySideRow[];
  viewerFirst: string;
  partnerFirst: string;
  heading?: string;
}) {
  return (
    <div>
      <p className="font-heading text-2xl font-light text-charcoal mb-6">{heading}</p>
      <div className="space-y-6">
        {rows.map((row) => (
          <div
            key={row.key}
            className="bg-white rounded-2xl border border-sage-light/60 p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6 break-inside-avoid"
          >
            <div>
              <p className="font-body text-xs text-sage-dark uppercase tracking-widest mb-1">
                {viewerFirst}
              </p>
              <p className="font-body text-base font-medium text-charcoal mb-3 whitespace-pre-line">
                {row.label}
              </p>
              <Answer value={row.mine} />
            </div>
            <div className="border-t border-sage-light/60 pt-5 md:border-t-0 md:pt-0 md:border-l md:pl-6">
              <p className="font-body text-xs text-sage-dark uppercase tracking-widest mb-1">
                {partnerFirst}
              </p>
              <p className="font-body text-base font-medium text-charcoal mb-3 whitespace-pre-line">
                {row.theirLabel ?? row.label}
              </p>
              <Answer value={row.theirs} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
