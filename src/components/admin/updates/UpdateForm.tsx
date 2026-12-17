"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import { AlertCircle, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ImagePlus, Trash2, Video, X } from "lucide-react";
import { deleteFeatureDrop, saveFeatureDrop } from "@/app/actions/featureDrops";
import {
  AREAS,
  IMAGE_FILE,
  LIMITS,
  VIDEO_FILE,
  fileNameOf,
  fileUrl,
  folderFor,
  safeFileName,
  type FeatureDrop,
} from "@/lib/featureDrops/model";

/* Post or edit a Feature Drop update. Screenshots and the video upload
   from the browser straight to blob storage as soon as they are chosen
   (via /admin/api/updates-upload), then the form saves the text and the
   list of files. */

const inputClass =
  "w-full font-body text-base text-charcoal bg-white border border-grey-light rounded-lg px-4 py-3 focus:outline-none focus:border-sage placeholder:text-muted/70";
const labelClass = "block font-body text-xs text-charcoal uppercase tracking-widest mb-2";
const hintClass = "font-body text-sm text-muted mt-2";

interface Shot {
  path: string;
  preview: string;
}

export default function UpdateForm({ post, newId, today }: { post: FeatureDrop | null; newId: string; today: string }) {
  const router = useRouter();
  const id = post?.id ?? newId;
  const editing = Boolean(post);

  const [shots, setShots] = useState<Shot[]>(() => (post?.images ?? []).map((p) => ({ path: p, preview: fileUrl(p) })));
  const [video, setVideo] = useState<string | null>(post?.video_path ?? null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const busy = Boolean(uploading) || pending;

  async function send(file: File): Promise<string> {
    const name = safeFileName(file.name);
    const blob = await upload(`${folderFor(id)}${name}`, file, {
      access: "public",
      handleUploadUrl: "/admin/api/updates-upload",
      multipart: file.size > 20 * 1024 * 1024,
    });
    return blob.pathname;
  }

  async function addScreenshots(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const list = [...files];
    for (const [i, file] of list.entries()) {
      if (!IMAGE_FILE.test(file.name)) {
        setError(`${file.name} is not a PNG, JPG, WebP or GIF image.`);
        continue;
      }
      if (shots.length + i >= LIMITS.images) {
        setError(`You can add up to ${LIMITS.images} screenshots.`);
        break;
      }
      setUploading(`Uploading ${file.name} (${i + 1} of ${list.length})`);
      try {
        const path = await send(file);
        const preview = URL.createObjectURL(file);
        setShots((prev) => [...prev.filter((s) => s.path !== path), { path, preview }]);
      } catch {
        setError(`${file.name} did not upload. Please check your connection and try again.`);
      }
    }
    setUploading(null);
  }

  async function addVideo(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setError(null);
    if (!VIDEO_FILE.test(file.name)) {
      setError("Please choose an MP4, MOV or WebM video.");
      return;
    }
    setUploading(`Uploading ${file.name}. Videos can take a minute or two.`);
    try {
      setVideo(await send(file));
    } catch {
      setError("The video did not upload. Please check your connection and try again.");
    }
    setUploading(null);
  }

  function move(index: number, by: -1 | 1) {
    setShots((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(index + by, 0, item);
      return next;
    });
  }

  function placeInWriteUp(path: string) {
    const area = bodyRef.current;
    if (!area) return;
    const snippet = `\n\n![Describe what this shows](${fileNameOf(path)})\n\n`;
    const at = area.selectionStart ?? area.value.length;
    area.value = (area.value.slice(0, at) + snippet + area.value.slice(at)).replace(/^\n+/, "");
    area.focus();
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError(null);
    const data = new FormData(event.currentTarget);
    data.set("id", id);
    data.set("mode", editing ? "edit" : "new");
    data.delete("images");
    for (const s of shots) data.append("images", s.path);
    data.set("video_path", video ?? "");
    startTransition(async () => {
      const result = await saveFeatureDrop(data);
      if (!result.ok) {
        setError(result.error ?? "Something went wrong. Please try again.");
        return;
      }
      router.push(`/admin/updates/${id}`);
      router.refresh();
    });
  }

  return (
    <div>
      <Link
        href={editing ? `/admin/updates/${id}` : "/admin/updates"}
        className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm text-sage-dark hover:text-charcoal transition-colors duration-200 mb-6"
      >
        <ArrowLeft size={15} />
        {editing ? "Back to the Update" : "All Updates"}
      </Link>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-grey-light shadow-sm p-6 md:p-10 space-y-8">
        <div>
          <label htmlFor="title" className={labelClass}>
            Title <span className="text-sage">*</span>
          </label>
          <input
            id="title"
            name="title"
            required
            maxLength={LIMITS.title}
            defaultValue={post?.title}
            placeholder="Hint Boxes in the Course Editor"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="summary" className={labelClass}>
            One-Line Summary <span className="text-sage">*</span>
          </label>
          <textarea
            id="summary"
            name="summary"
            required
            rows={2}
            maxLength={LIMITS.summary}
            defaultValue={post?.summary}
            placeholder="You can now add hint boxes to any lesson yourself, straight from the course editor."
            className={inputClass}
          />
          <p className={hintClass}>This goes in the email to the team and on the card in the list.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <label htmlFor="area" className={labelClass}>
              Area
            </label>
            <select id="area" name="area" defaultValue={post?.area ?? ""} className={inputClass}>
              <option value="">Choose an area</option>
              {AREAS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="went_live_on" className={labelClass}>
              Went Live On <span className="text-sage">*</span>
            </label>
            <input
              id="went_live_on"
              name="went_live_on"
              type="date"
              required
              max={today}
              defaultValue={post?.went_live_on ?? today}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="body" className={labelClass}>
            Write-Up
          </label>
          <textarea
            id="body"
            name="body"
            ref={bodyRef}
            rows={14}
            maxLength={LIMITS.body}
            defaultValue={post?.body ?? ""}
            placeholder={
              "## What is new\nA sentence or two in plain English.\n\n## How to use it\n1. Open the course editor and choose a lesson.\n2. Press **Add a box** and pick **Hint**.\n\n- Use dashes for bullet points\n- **Bold** and _italic_ work too"
            }
            className={`${inputClass} font-mono text-sm leading-relaxed`}
          />
          <div className="mt-3 rounded-xl border border-sage-light/50 bg-sage-pale px-5 py-4 font-body text-sm text-muted leading-relaxed">
            <p className="font-body text-xs text-sage-dark uppercase tracking-widest mb-2">How to Format</p>
            <p>
              <code>## Heading</code> for a heading, <code>- item</code> for bullet points, <code>1. step</code> for
              numbered steps, <code>**bold**</code>, <code>_italic_</code>, <code>[link text](https://…)</code> and{" "}
              <code>&gt; a quote</code>. Screenshots go in their own place with <strong>Place in Write-Up</strong>{" "}
              below; any you do not place appear underneath.
            </p>
          </div>
        </div>

        {/* Walkthrough video */}
        <div>
          <p className={labelClass}>Walkthrough Video</p>
          {video ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-grey-light bg-cream px-5 py-4">
              <span className="inline-flex items-center gap-2 font-body text-base text-charcoal break-all">
                <Video size={18} className="text-sage-dark shrink-0" aria-hidden="true" />
                {fileNameOf(video)}
              </span>
              <button
                type="button"
                onClick={() => setVideo(null)}
                className="inline-flex items-center gap-1.5 min-h-[44px] font-body text-sm text-muted hover:text-charcoal px-3"
              >
                <X size={15} /> Remove
              </button>
            </div>
          ) : (
            <label className="flex items-center justify-center gap-3 min-h-[64px] rounded-xl border border-dashed border-sage-light bg-cream px-5 py-4 cursor-pointer hover:border-sage transition-colors duration-200 font-body text-base text-sage-dark">
              <Video size={18} aria-hidden="true" />
              Add a video (optional, MP4 up to 500 MB)
              <input
                type="file"
                accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm,.m4v"
                className="sr-only"
                disabled={busy}
                onChange={(e) => {
                  void addVideo(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          )}
          <p className={hintClass}>Shown at the top of the update, above the write-up.</p>
        </div>

        {/* Screenshots */}
        <div>
          <p className={labelClass}>Screenshots</p>
          {shots.length ? (
            <ul className="space-y-3 mb-4">
              {shots.map((s, i) => (
                <li key={s.path} className="flex flex-wrap items-center gap-4 rounded-xl border border-grey-light bg-cream p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local preview or team-only route */}
                  <img src={s.preview} alt="" className="w-24 h-16 object-cover object-top rounded-lg border border-grey-light bg-white" />
                  <span className="font-body text-sm text-charcoal break-all flex-1 min-w-[140px]">{fileNameOf(s.path)}</span>
                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() => placeInWriteUp(s.path)}
                      className="min-h-[44px] font-body text-sm text-sage-dark hover:text-charcoal px-3"
                    >
                      Place in Write-Up
                    </button>
                    <button
                      type="button"
                      onClick={() => move(i, -1)}
                      disabled={i === 0}
                      aria-label="Move up"
                      className="w-11 h-11 inline-flex items-center justify-center rounded-full text-muted hover:text-charcoal disabled:opacity-30"
                    >
                      <ArrowUp size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(i, 1)}
                      disabled={i === shots.length - 1}
                      aria-label="Move down"
                      className="w-11 h-11 inline-flex items-center justify-center rounded-full text-muted hover:text-charcoal disabled:opacity-30"
                    >
                      <ArrowDown size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShots((prev) => prev.filter((x) => x.path !== s.path))}
                      aria-label={`Remove ${fileNameOf(s.path)}`}
                      className="w-11 h-11 inline-flex items-center justify-center rounded-full text-muted hover:text-charcoal"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
          <label className="flex items-center justify-center gap-3 min-h-[64px] rounded-xl border border-dashed border-sage-light bg-cream px-5 py-4 cursor-pointer hover:border-sage transition-colors duration-200 font-body text-base text-sage-dark">
            <ImagePlus size={18} aria-hidden="true" />
            Add screenshots (PNG or JPG, choose several at once)
            <input
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="sr-only"
              disabled={busy}
              onChange={(e) => {
                void addScreenshots(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        </div>

        {!editing ? (
          <label className="flex items-start gap-3 rounded-xl border border-sage-light/50 bg-sage-pale px-5 py-4 cursor-pointer">
            <input type="checkbox" name="notify" defaultChecked className="mt-1 w-5 h-5 accent-sage-dark shrink-0" />
            <span className="font-body text-base text-muted">
              <span className="text-charcoal">Email the team about this update.</span> Everyone else with a team account
              gets an email with the summary and a link back here. Editing later never sends another email.
            </span>
          </label>
        ) : null}

        {uploading ? (
          <p role="status" className="font-body text-sm text-sage-dark">
            {uploading}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="flex items-start gap-2 font-body text-sm text-red-700">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm bg-sage-dark text-cream px-7 py-3 rounded-full hover:bg-charcoal transition-colors duration-200 disabled:opacity-60"
          >
            {pending ? "Saving" : editing ? "Save Changes" : "Publish Update"}
            <ArrowRight size={15} />
          </button>
        </div>
      </form>

      {editing ? (
        <form
          action={deleteFeatureDrop}
          onSubmit={(e) => {
            if (!window.confirm("Delete this update for everyone? This cannot be undone.")) e.preventDefault();
          }}
          className="mt-6 text-right"
        >
          <input type="hidden" name="id" value={id} />
          <button
            type="submit"
            className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm text-muted hover:text-charcoal px-3"
          >
            <Trash2 size={15} />
            Delete This Update
          </button>
        </form>
      ) : null}
    </div>
  );
}
