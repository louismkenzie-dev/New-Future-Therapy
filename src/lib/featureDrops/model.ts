/* Feature Drop: the team area's log of what has changed on the site,
   course and app. Pure rules only (no I/O): the areas, input checks, month
   grouping, dates, file names and the small Markdown reader the write-ups
   use. Adapted from the Feature Drop on the Nullshift platform. */

/** The part of NewFuture Therapy a post is about (a label on the card). */
export const AREAS = [
  "Course",
  "Course editor",
  "App",
  "Website",
  "Members",
  "Team area",
  "Other",
] as const;

export interface FeatureDrop {
  id: string;
  title: string;
  summary: string;
  body: string | null;
  area: string | null;
  went_live_on: string;
  author_name: string;
  images: string[];
  video_path: string | null;
  emailed_at: string | null;
  created_at: string;
}

export interface DropInput {
  title: string;
  summary: string;
  body: string | null;
  area: string | null;
  went_live_on: string;
}

export const LIMITS = { title: 160, summary: 400, body: 20000, images: 20 } as const;

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const IMAGE_FILE = /\.(png|jpe?g|webp|gif)$/i;
export const VIDEO_FILE = /\.(mp4|mov|webm|m4v)$/i;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Problems with a post before it is saved; `today` is London's date (YYYY-MM-DD). */
export function validateDrop(input: DropInput, today: string): string[] {
  const problems: string[] = [];
  if (!input.title.trim()) problems.push("Give the update a title.");
  if (input.title.length > LIMITS.title) problems.push(`Keep the title under ${LIMITS.title} characters.`);
  if (!input.summary.trim()) problems.push("Add a one-line summary.");
  if (input.summary.length > LIMITS.summary)
    problems.push(`Keep the summary to one line (${LIMITS.summary} characters).`);
  if (!ISO_DATE.test(input.went_live_on) || Number.isNaN(Date.parse(input.went_live_on)))
    problems.push("Pick the date it went live.");
  else if (input.went_live_on > today)
    problems.push("The went-live date cannot be in the future. Post it once it is live.");
  if (input.area && !(AREAS as readonly string[]).includes(input.area)) problems.push("Pick an area from the list.");
  if ((input.body ?? "").length > LIMITS.body) problems.push("The write-up is too long (20,000 characters).");
  return problems;
}

/** Today's date in London, as YYYY-MM-DD. */
export function londonToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** A file name safe to use inside a post's folder. */
export function safeFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  const cleaned = base
    .normalize("NFKD")
    .replace(/[^\w.-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+/, "")
    .toLowerCase();
  return cleaned.slice(-100) || "file";
}

/** The blob folder for a post's files. */
export const folderFor = (id: string) => `updates/${id}/`;

/** The file name at the end of a blob pathname. */
export const fileNameOf = (path: string) => path.slice(path.lastIndexOf("/") + 1);

/** Where the team area streams a post's file from (never the blob URL). */
export const fileUrl = (path: string) => `/admin/api/updates-file/${path.split("/").map(encodeURIComponent).join("/")}`;

/** "2026-12" → "December 2026". */
export function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** "2026-12-17" → "17 Dec 2026" (short) or "17 December 2026" (long). */
export function liveDate(iso: string, style: "short" | "long" = "short"): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: style === "short" ? "short" : "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

export interface MonthGroup<T> {
  key: string;
  label: string;
  posts: T[];
  unread: number;
}

/** Posts by the month they went live, newest month and newest post first. */
export function groupByMonth<T extends Pick<FeatureDrop, "id" | "went_live_on" | "created_at">>(
  posts: T[],
  readIds: ReadonlySet<string> = new Set()
): MonthGroup<T>[] {
  const sorted = [...posts].sort(
    (a, b) => b.went_live_on.localeCompare(a.went_live_on) || b.created_at.localeCompare(a.created_at)
  );
  const groups: MonthGroup<T>[] = [];
  for (const post of sorted) {
    const key = post.went_live_on.slice(0, 7);
    let group = groups[groups.length - 1];
    if (!group || group.key !== key) {
      group = { key, label: monthLabel(key), posts: [], unread: 0 };
      groups.push(group);
    }
    group.posts.push(post);
    if (!readIds.has(post.id)) group.unread += 1;
  }
  return groups;
}

/** "4 updates, 3 new". */
export function monthCountLine(total: number, unread: number): string {
  const base = `${total} update${total === 1 ? "" : "s"}`;
  return unread ? `${base}, ${unread} new` : base;
}

/* ------------------------------------------------------------------ */
/* Markdown (the small subset write-ups use)                          */
/* ------------------------------------------------------------------ */

export type Inline =
  | { t: "text"; v: string }
  | { t: "strong"; v: string }
  | { t: "em"; v: string }
  | { t: "link"; v: string; href: string };

export type MdBlock =
  | { t: "h"; level: 2 | 3; inl: Inline[] }
  | { t: "p"; inl: Inline[] }
  | { t: "ul" | "ol"; items: Inline[][] }
  | { t: "img"; alt: string; src: string }
  | { t: "quote"; inl: Inline[] };

const INLINE = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|(?<![\w*])[*_]([^*_]+)[*_](?![\w*])/g;

/** Bold, italic and https / site-relative links; anything else is text. */
export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const m of text.matchAll(INLINE)) {
    const at = m.index ?? 0;
    if (at > last) out.push({ t: "text", v: text.slice(last, at) });
    if (m[1] !== undefined) out.push({ t: "strong", v: m[1] });
    else if (m[2] !== undefined) {
      const href = m[3];
      if (/^https:\/\//i.test(href) || /^\/(?!\/)/.test(href)) out.push({ t: "link", v: m[2], href });
      else out.push({ t: "text", v: m[2] });
    } else if (m[4] !== undefined) out.push({ t: "em", v: m[4] });
    last = at + m[0].length;
  }
  if (last < text.length) out.push({ t: "text", v: text.slice(last) });
  return out;
}

/** Headings, paragraphs, lists, quotes and screenshots on their own line. */
export function parseMarkdown(src: string): MdBlock[] {
  const blocks: MdBlock[] = [];
  let para: string[] = [];
  let list: { t: "ul" | "ol"; items: Inline[][] } | null = null;
  const flushPara = () => {
    if (para.length) blocks.push({ t: "p", inl: parseInline(para.join(" ")) });
    para = [];
  };
  const flushList = () => {
    if (list) blocks.push(list);
    list = null;
  };
  for (const raw of src.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line) {
      flushPara();
      flushList();
      continue;
    }
    const h = /^(#{1,3})\s+(.+)$/.exec(line);
    const img = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(line);
    const ul = /^[-*]\s+(.+)$/.exec(line);
    const ol = /^\d+[.)]\s+(.+)$/.exec(line);
    const q = /^>\s?(.*)$/.exec(line);
    if (h) {
      flushPara();
      flushList();
      blocks.push({ t: "h", level: h[1].length >= 3 ? 3 : 2, inl: parseInline(h[2]) });
    } else if (img) {
      flushPara();
      flushList();
      blocks.push({ t: "img", alt: img[1], src: img[2] });
    } else if (ul || ol) {
      flushPara();
      const kind = ul ? "ul" : "ol";
      if (list && list.t !== kind) flushList();
      list ??= { t: kind, items: [] };
      list.items.push(parseInline((ul ?? ol)![1]));
    } else if (q) {
      flushPara();
      flushList();
      blocks.push({ t: "quote", inl: parseInline(q[1]) });
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara();
  flushList();
  return blocks;
}

/** Screenshot file names the write-up shows in place (the rest go underneath). */
export function imagesInBody(body: string | null): Set<string> {
  const out = new Set<string>();
  for (const block of parseMarkdown(body ?? "")) if (block.t === "img") out.add(safeFileName(block.src));
  return out;
}
