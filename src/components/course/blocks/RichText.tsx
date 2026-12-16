import type { ReactNode } from "react";

/* Shared paragraph / "- " list renderer for the prose-style bodies inside
   engagement blocks. Smaller type than the lesson prose. Words between
   double stars (**Remember:**) show in bold; words between single stars
   (*like this*) show in italics. */

export function withBold(text: string): ReactNode[] {
  return text.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g).map((part, i) =>
    part.length > 4 && part.startsWith("**") && part.endsWith("**") ? (
      <strong key={i} className="font-medium text-charcoal">
        {part.slice(2, -2)}
      </strong>
    ) : part.length > 2 && part.startsWith("*") && part.endsWith("*") ? (
      <em key={i} className="italic">
        {part.slice(1, -1)}
      </em>
    ) : (
      part
    ),
  );
}
export default function RichText({
  body,
  className = "font-body text-base text-muted leading-relaxed",
}: {
  body: string;
  className?: string;
}) {
  return (
    <>
      {body.split("\n\n").map((para, i) => {
        const lines = para.split("\n");
        if (lines.length > 0 && lines.every((l) => l.startsWith("- "))) {
          return (
            <ul key={i} className="space-y-2 mb-4 last:mb-0">
              {lines.map((line) => (
                <li key={line} className={`flex gap-3 ${className}`}>
                  <span className="mt-3 shrink-0 w-5 h-0.5 bg-sage" aria-hidden="true" />
                  {/* One span, so bold words stay in the line instead of
                      becoming a column of their own in the flex row. */}
                  <span>{withBold(line.slice(2))}</span>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className={`${className} mb-4 last:mb-0 whitespace-pre-line`}>
            {withBold(para)}
          </p>
        );
      })}
    </>
  );
}
