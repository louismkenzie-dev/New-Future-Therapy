import BlockNote from "./BlockNote";
import BlockHeading from "./BlockHeading";
import { withSpeechMarks } from "./speechMarks";
import { courseIcon } from "./courseIcons";
import type { ContrastColumn as Column } from "@/lib/content/courses/types";
import { withBold } from "./RichText";

export default function Contrast({
  heading,
  intro,
  columns,
  note,
  speechMarks = true,
}: {
  heading?: string;
  intro?: string;
  columns: [Column, Column];
  note?: string;
  speechMarks?: boolean;
}) {
  return (
    <div>
      <BlockHeading heading={heading} intro={intro} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {columns.map((column) => {
          const Icon = courseIcon(column.icon);
          const sage = column.tone === "sage";
          return (
            <div
              key={column.label}
              className={`rounded-2xl p-5 sm:p-7 border ${
                sage
                  ? "bg-sage-pale border-sage-light/50"
                  : "bg-white border-grey-light shadow-sm"
              }`}
            >
              <p
                className={`inline-flex items-center gap-2 font-body text-xs uppercase tracking-[0.25em] mb-5 ${
                  sage ? "text-sage-dark" : "text-muted"
                }`}
              >
                <Icon size={15} />
                {column.label}
              </p>
              {column.description && (
                <p
                  className={`font-body text-base text-charcoal leading-relaxed whitespace-pre-line rounded-xl border px-4 py-3 -mt-2 mb-5 ${
                    sage ? "bg-white/70 border-sage-light/60" : "bg-cream border-grey-light"
                  }`}
                >
                  {withBold(column.description)}
                </p>
              )}
              <ul className="space-y-4">
                {column.items.map((item) => (
                  <li
                    key={item}
                    className={`font-heading text-xl md:text-2xl font-light leading-snug text-balance whitespace-pre-line ${
                      sage ? "text-charcoal" : "text-muted italic"
                    }`}
                  >
                    {withBold(withSpeechMarks(item, speechMarks))}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      <BlockNote note={note} />
    </div>
  );
}
