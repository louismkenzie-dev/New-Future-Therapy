import RichText from "./RichText";

/** A closing statement beneath a set of cards, steps or columns. It reads
   as ordinary text, so the therapists can add a final thought without
   making it look like one more card. */
export default function BlockNote({ note }: { note?: string }) {
  if (!note) return null;
  return (
    <div className="mt-6 max-w-2xl">
      <RichText body={note} className="font-body text-base text-muted leading-relaxed" />
    </div>
  );
}
