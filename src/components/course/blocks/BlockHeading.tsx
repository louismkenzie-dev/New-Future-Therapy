import { withBold } from "./RichText";

/* Serif heading + optional intro used above every engagement block. */
export default function BlockHeading({
  heading,
  intro,
  align = "left",
}: {
  heading?: string;
  intro?: string;
  align?: "left" | "center";
}) {
  if (!heading && !intro) return null;
  return (
    <div className={`mb-8 ${align === "center" ? "text-center" : ""}`}>
      {heading && (
        <>
          <span
            className={`block w-8 h-0.5 bg-sage mb-4 ${align === "center" ? "mx-auto" : ""}`}
            aria-hidden="true"
          />
          <h2 className="font-heading text-3xl md:text-4xl font-light text-charcoal leading-tight">
            {heading}
          </h2>
        </>
      )}
      {intro && (
        <div className={`mt-3 max-w-2xl space-y-3 ${align === "center" ? "mx-auto" : ""}`}>
          {/* Blank lines typed in the editor start a new paragraph. */}
          {intro
            .split(/\n\s*\n/)
            .filter((para) => para.trim())
            .map((para, i) => (
              <p key={i} className="font-body text-base text-muted leading-relaxed whitespace-pre-line">
                {withBold(para.trim())}
              </p>
            ))}
        </div>
      )}
    </div>
  );
}
