import { ChevronDown, Lightbulb } from "lucide-react";

/* "Which box do I need?": the boxes Laura and Esther ask for, in their own
   words, and where each one is in the editor. Folded away until opened. */

const BOXES: { name: string; how: string }[] = [
  {
    name: "Hint box",
    how: "Open the reflection, find the question, and press “Add a hint box” under it. In paired reflections and worksheets, tick “Show the hint in its own Hint box” to put it in the green Hint box.",
  },
  {
    name: "Questions for you box",
    how: "In a journal, press “Add a Questions for you box”. The questions then sit in their own box under that heading. Paired reflections always have one.",
  },
  {
    name: "Questions together",
    how: "Paired reflections have it already. In a worksheet press “Add a together section”. In a journal, press “Add Questions together” at the bottom of the section.",
  },
  {
    name: "Final statement box",
    how: "At the bottom of a reflection, journal, check-in or worksheet, press “Add a final statement box”. For a statement on its own between sections, add a “Statement box” section.",
  },
  {
    name: "Statement under cards, steps or click-to-open sections",
    how: "Open the section and type into “Statement underneath the cards” (or “Text underneath the steps”).",
  },
  {
    name: "Quote box",
    how: "Add a “Quote” section and put the name in “Who said it”. For the quote at the end of a paired reflection, press “Add a closing quote”.",
  },
  {
    name: "Separate boxes for a list of points",
    how: "Add “Icon cards” (small boxes in a grid) or “Click-to-open sections” (titles that open), with one card or section per point.",
  },
  {
    name: "Clickable links back to earlier answers",
    how: "In a journal, press “Add a Button” under “Buttons back to earlier answers” and choose which earlier reflection it opens.",
  },
  {
    name: "Well done box",
    how: "Open “end of lesson screen”, under the list of sections.",
  },
];

export default function BoxGuide() {
  return (
    <details className="group rounded-2xl border border-sage-light/60 bg-sage-pale/50">
      <summary className="flex items-center gap-3 px-5 py-4 min-h-[44px] cursor-pointer list-none">
        <Lightbulb size={18} className="text-sage-dark shrink-0" aria-hidden="true" />
        <span className="flex-1 font-body text-sm font-medium text-charcoal">Which box do I need?</span>
        <ChevronDown size={16} className="text-muted transition-transform duration-300 group-open:rotate-180" aria-hidden="true" />
      </summary>
      <dl className="border-t border-sage-light/60 px-5 py-4 space-y-4">
        {BOXES.map((b) => (
          <div key={b.name}>
            <dt className="font-body text-sm font-medium text-sage-dark">{b.name}</dt>
            <dd className="font-body text-sm text-muted leading-relaxed mt-0.5">{b.how}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
