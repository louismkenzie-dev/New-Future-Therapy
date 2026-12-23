import type { ModuleSummary } from "@/lib/feedback/summary";

const score = (n: number | null) => (n === null ? "None yet" : n.toFixed(1));

/* What the forms add up to so far. */
export default function FeedbackSummary({
  testers,
  modules,
  topics,
}: {
  testers: number;
  modules: ModuleSummary[];
  topics: { topic: string; count: number }[];
}) {
  return (
    <>
      <h2 className="font-heading text-3xl font-light text-charcoal mb-3">At a glance</h2>
      <p className="font-body text-sm text-muted leading-relaxed mb-5 max-w-2xl">
        Ratings are averages out of 5. With so few people these figures show where to look, not proof, and
        they could identify someone, so please keep them within the team and do not pass answers between
        partners. “Finished” counts people with complimentary access ({testers}), not the team.
      </p>
      <div className="bg-white rounded-2xl border border-grey-light shadow-sm overflow-x-auto mb-8">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-grey-light">
              {["Module", "Check-ins", "Useful", "Clear", "Finished"].map((h) => (
                <th key={h} scope="col" className="font-body text-xs text-muted uppercase tracking-widest font-medium px-6 py-4">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-grey-light">
            {modules.map((m) => (
              <tr key={m.id}>
                <th scope="row" className="px-6 py-4 font-body text-sm font-normal text-charcoal min-w-[14rem]">{m.name}</th>
                <td className="px-6 py-4 font-body text-sm text-muted">{m.responses}</td>
                <td className="px-6 py-4 font-body text-sm text-muted whitespace-nowrap">{score(m.useful)}</td>
                <td className="px-6 py-4 font-body text-sm text-muted whitespace-nowrap">{score(m.clear)}</td>
                <td className="px-6 py-4 font-body text-sm text-muted">{m.finished}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {topics.length > 0 && (
        <div className="bg-white rounded-2xl border border-grey-light shadow-sm p-6 md:p-8 mb-8">
          <h3 className="font-body text-base font-medium text-charcoal mb-3">Website feedback by topic</h3>
          <ul className="space-y-2">
            {topics.map((t) => (
              <li key={t.topic} className="flex justify-between gap-4 font-body text-sm text-muted">
                <span>{t.topic}</span>
                <span className="text-charcoal">{t.count}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
