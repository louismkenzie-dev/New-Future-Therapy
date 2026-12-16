import RichText from "@/components/course/blocks/RichText";

/* A final statement in its own box at the end of a reflection: the
   therapists' closing words, set apart from the questions above. */
export default function StatementBox({ text }: { text?: string }) {
  if (!text?.trim()) return null;
  return (
    <div className="mt-8 bg-sage-pale rounded-xl border border-sage-light/50 px-5 py-5 sm:px-7 sm:py-6">
      <RichText body={text.trim()} className="font-body text-base text-charcoal leading-relaxed" />
    </div>
  );
}
