import { Fragment } from "react";
import {
  fileNameOf,
  fileUrl,
  imagesInBody,
  parseMarkdown,
  safeFileName,
  type FeatureDrop,
  type Inline,
} from "@/lib/featureDrops/model";

/* A Feature Drop write-up: the Markdown body with screenshots placed where
   it names them (![caption](file.png)), any others in a gallery
   underneath, and the walkthrough video first. Files are streamed through
   the team-only file route. */

function Inl({ parts }: { parts: Inline[] }) {
  return (
    <>
      {parts.map((p, i) =>
        p.t === "strong" ? (
          <strong key={i} className="font-medium text-charcoal">
            {p.v}
          </strong>
        ) : p.t === "em" ? (
          <em key={i}>{p.v}</em>
        ) : p.t === "link" ? (
          <a
            key={i}
            href={p.href}
            className="text-sage-dark underline underline-offset-2 hover:text-charcoal"
            {...(p.href.startsWith("/") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
          >
            {p.v}
          </a>
        ) : (
          <Fragment key={i}>{p.v}</Fragment>
        )
      )}
    </>
  );
}

function Shot({ path, caption }: { path: string; caption?: string }) {
  return (
    <figure className="my-8">
      <a href={fileUrl(path)} target="_blank" rel="noopener noreferrer" className="block">
        {/* eslint-disable-next-line @next/next/no-img-element -- streamed through a team-only route */}
        <img
          src={fileUrl(path)}
          alt={caption || "Screenshot"}
          loading="lazy"
          className="w-full rounded-xl border border-grey-light shadow-sm bg-white"
        />
      </a>
      {caption ? <figcaption className="font-body text-sm text-muted mt-3 text-center">{caption}</figcaption> : null}
    </figure>
  );
}

export default function UpdateBody({ post }: { post: Pick<FeatureDrop, "body" | "images" | "video_path" | "title"> }) {
  const byName = new Map(post.images.map((p) => [fileNameOf(p), p]));
  const placed = imagesInBody(post.body);
  const rest = post.images.filter((p) => !placed.has(fileNameOf(p)));
  const blocks = parseMarkdown(post.body ?? "");

  return (
    <div className="font-body text-lg text-muted leading-[1.9]">
      {post.video_path ? (
        <video
          controls
          preload="metadata"
          playsInline
          className="w-full rounded-xl border border-grey-light shadow-sm bg-charcoal mb-10"
          aria-label={`Walkthrough video: ${post.title}`}
        >
          <source src={fileUrl(post.video_path)} />
        </video>
      ) : null}

      {blocks.map((b, i) => {
        switch (b.t) {
          case "h":
            return b.level === 2 ? (
              <h2 key={i} className="font-heading text-3xl font-light text-charcoal mt-10 mb-4">
                <Inl parts={b.inl} />
              </h2>
            ) : (
              <h3 key={i} className="font-heading text-2xl font-normal text-charcoal mt-8 mb-3">
                <Inl parts={b.inl} />
              </h3>
            );
          case "p":
            return (
              <p key={i} className="mb-5">
                <Inl parts={b.inl} />
              </p>
            );
          case "ul":
          case "ol": {
            const List = b.t === "ul" ? "ul" : "ol";
            return (
              <List key={i} className={`mb-6 pl-6 space-y-2 ${b.t === "ul" ? "list-disc" : "list-decimal"} marker:text-sage`}>
                {b.items.map((item, j) => (
                  <li key={j}>
                    <Inl parts={item} />
                  </li>
                ))}
              </List>
            );
          }
          case "quote":
            return (
              <blockquote
                key={i}
                className="my-6 rounded-xl border border-sage-light/50 bg-sage-pale px-6 py-4 font-heading italic text-xl text-charcoal"
              >
                <Inl parts={b.inl} />
              </blockquote>
            );
          case "img": {
            const path = byName.get(safeFileName(b.src));
            return path ? <Shot key={i} path={path} caption={b.alt} /> : null;
          }
        }
      })}

      {rest.length ? (
        <div className={blocks.length ? "mt-10" : ""}>
          {rest.map((p) => (
            <Shot key={p} path={p} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
