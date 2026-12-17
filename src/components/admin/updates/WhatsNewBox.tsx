import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { unreadFeatureDrops } from "@/lib/featureDrops/data";
import { firstName, liveDate } from "@/lib/featureDrops/model";

/* On the team area's first page: the Feature Drop updates this person has
   not opened yet. Hidden when there are none. */
export default async function WhatsNewBox() {
  const { count, latest } = await unreadFeatureDrops();
  if (!count) return null;
  return (
    <section
      aria-labelledby="whats-new"
      className="mb-12 rounded-2xl border border-sage-light/50 bg-sage-pale p-6 md:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-full bg-white border border-sage-light flex items-center justify-center shrink-0">
            <Sparkles size={18} strokeWidth={1.5} className="text-sage-dark" aria-hidden="true" />
          </span>
          <div>
            <p className="font-body text-xs text-sage-dark uppercase tracking-widest">Feature Drop</p>
            <h2 id="whats-new" className="font-heading text-2xl font-light text-charcoal">
              {count === 1 ? "1 new update for you" : `${count} new updates for you`}
            </h2>
          </div>
        </div>
        <Link
          href="/admin/updates"
          className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm border border-sage text-sage-dark bg-white px-5 py-2.5 rounded-full hover:bg-cream transition-colors duration-200"
        >
          See All Updates
          <ArrowRight size={15} />
        </Link>
      </div>
      <div className="bg-white rounded-xl border border-grey-light divide-y divide-grey-light">
        {latest.map((p) => (
          <Link
            key={p.id}
            href={`/admin/updates/${p.id}`}
            className="group flex flex-wrap items-center justify-between gap-3 px-5 py-4 min-h-[56px] hover:bg-cream transition-colors duration-200 first:rounded-t-xl last:rounded-b-xl"
          >
            <span className="min-w-0">
              <span className="block font-body text-base text-charcoal font-medium">{p.title}</span>
              <span className="block font-body text-sm text-muted">{p.summary}</span>
            </span>
            <span className="font-body text-xs text-muted uppercase tracking-widest whitespace-nowrap">
              {liveDate(p.went_live_on)} · {firstName(p.author_name)}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
