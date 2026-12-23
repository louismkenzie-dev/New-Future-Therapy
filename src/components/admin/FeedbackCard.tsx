import { Star } from "lucide-react";
import { questionsFor } from "@/lib/feedback/questions";
import type { Feedback } from "@/lib/testers";

const dateFmt = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function Answer({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div>
      <p className="font-body text-sm text-sage-dark mb-1">{label}</p>
      <p className="font-body text-sm text-charcoal leading-relaxed whitespace-pre-wrap">{value}</p>
    </div>
  );
}

/* One piece of feedback on the team's Testers page, whichever form it came
   from. */
export default function FeedbackCard({ feedback: f, moduleName }: { feedback: Feedback; moduleName?: string }) {
  const badge = {
    professional: "Professional",
    general: "Website",
    module: moduleName ?? "Module check-in",
    final: "Final feedback",
  }[f.form];

  return (
    <article className="bg-white rounded-2xl border border-grey-light shadow-sm p-6 md:p-8">
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <span className="font-body text-xs bg-sage-pale text-sage-dark px-3 py-1 rounded-full border border-sage-light">
          {badge}
        </span>
        <p className="font-body text-sm font-medium text-charcoal">{f.name ?? "No name given"}</p>
        {f.email && (
          <a href={`mailto:${f.email}`} className="font-body text-sm text-sage-dark underline underline-offset-2 break-all">
            {f.email}
          </a>
        )}
        {f.rating && (
          <span className="inline-flex items-center gap-1 font-body text-xs bg-sage-pale text-sage-dark px-3 py-1 rounded-full border border-sage-light">
            <Star size={12} /> {f.rating} out of 5
          </span>
        )}
        {f.partnerInterest && (
          <span className="font-body text-xs bg-sage-dark text-cream px-3 py-1 rounded-full">Interested in referrals</span>
        )}
        <span className="font-body text-xs text-muted ml-auto">{dateFmt(f.createdAt)}</span>
      </div>
      <div className="space-y-4">
        {f.form === "professional" ? (
          <>
            <Answer label="How far they have got" value={f.progress} />
            <Answer label="What worked well" value={f.workedWell} />
            <Answer label="What could be better" value={f.couldImprove} />
            <Answer label="Professional perspective" value={f.professionalView} />
          </>
        ) : (
          questionsFor(f.form).map((q) => {
            const value = f.answers[q.id];
            return (
              <Answer
                key={q.id}
                label={q.label}
                value={value && q.type === "scale" ? `${value} out of 5 (1 = ${q.low}, 5 = ${q.high})` : value}
              />
            );
          })
        )}
      </div>
      {(f.form === "professional" || f.form === "final") && (
        <p className="font-body text-xs text-muted mt-5">
          {f.mayQuote ? "Happy to be quoted anonymously." : "Please do not quote."}
        </p>
      )}
    </article>
  );
}
