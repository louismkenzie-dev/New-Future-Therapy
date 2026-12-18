import { ArrowRight, NotebookPen } from "lucide-react";

/* Under a saved worksheet or paired activity: an invitation to keep
   writing in Our Journey, where NewFuture Reflections (in the app) can help
   the member say more. Until 7 Dec 2026 a website Reflections chat sat here. */
export default function JourneyNudge({ prompt }: { prompt: string }) {
  return (
    <div className="print:hidden flex flex-col sm:flex-row sm:items-center gap-4 bg-sage-pale border border-sage-light/50 rounded-2xl px-6 py-5">
      <NotebookPen size={20} className="text-sage-dark shrink-0" />
      <p className="flex-1 font-body text-sm text-sage-dark leading-relaxed">
        Want to think about this some more? Write about it in Our journey. In the NewFuture Wellbeing app,
        NewFuture Reflections can ask gentle questions to help you say more.
      </p>
      <a
        href={`/learn/journey?prompt=${encodeURIComponent(prompt)}`}
        className="inline-flex items-center justify-center gap-2 min-h-[44px] font-body text-sm bg-sage-dark text-cream px-5 py-2.5 rounded-full hover:bg-charcoal transition-colors duration-200 shrink-0"
      >
        Write in Our journey
        <ArrowRight size={15} />
      </a>
    </div>
  );
}
