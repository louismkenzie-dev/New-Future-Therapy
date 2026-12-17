"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { del } from "@vercel/blob";
import { isAdmin } from "@/lib/adminAuth";
import { getTeamMember } from "@/lib/teamAuth";
import { supabaseAdmin } from "@/lib/supabase";
import { siteUrl } from "@/lib/siteUrl";
import { sendEmailTo } from "@/lib/email";
import { featureDropEmail } from "@/lib/emails/templates";
import { listFeatureDrops, markRead } from "@/lib/featureDrops/data";
import {
  AREAS,
  IMAGE_FILE,
  LIMITS,
  UUID,
  VIDEO_FILE,
  folderFor,
  liveDate,
  londonToday,
  validateDrop,
  type DropInput,
} from "@/lib/featureDrops/model";

/* Feature Drop: post, edit and read updates in the team area. Every action
   checks isAdmin() first. Files are uploaded from the browser to Vercel
   Blob before the form is saved (see /admin/api/updates-upload); here we
   only accept paths inside the post's own folder. The team is emailed
   once, when a post is first published, never on edits. */

export interface SaveResult {
  ok: boolean;
  error?: string;
  id?: string;
  emailed?: number;
}

const text = (fd: FormData, key: string) =>
  String(fd.get(key) ?? "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .trim();
const orNull = (s: string) => (s ? s : null);

async function emailTeam(post: { id: string; title: string; summary: string; went_live_on: string }, authorId: string | null, authorName: string) {
  const { data } = await supabaseAdmin()
    .from("team_members")
    .select("user_id, email, display_name")
    .eq("status", "active");
  const site = siteUrl();
  const recipients = (data ?? []).filter((r) => r.user_id !== authorId);
  let sent = 0;
  for (const r of recipients) {
    const ok = await sendEmailTo(
      r.email as string,
      featureDropEmail({
        site,
        name: r.display_name as string,
        postedBy: authorName,
        title: post.title,
        summary: post.summary,
        liveOn: liveDate(post.went_live_on, "long"),
        url: `${site}/admin/updates/${post.id}`,
      })
    );
    if (ok) sent += 1;
  }
  return sent;
}

export async function saveFeatureDrop(fd: FormData): Promise<SaveResult> {
  if (!(await isAdmin())) redirect("/admin/login");
  const me = await getTeamMember();

  const id = text(fd, "id");
  if (!UUID.test(id)) return { ok: false, error: "Something went wrong. Please reload the page and try again." };
  const editing = text(fd, "mode") === "edit";

  const area = text(fd, "area");
  const input: DropInput = {
    title: text(fd, "title").slice(0, LIMITS.title + 1),
    summary: text(fd, "summary").replace(/\s*\n+\s*/g, " ").slice(0, LIMITS.summary + 1),
    body: orNull(text(fd, "body")),
    area: (AREAS as readonly string[]).includes(area) ? area : null,
    went_live_on: text(fd, "went_live_on"),
  };
  const problems = validateDrop(input, londonToday());
  if (problems.length) return { ok: false, error: problems.join(" ") };

  // Files: the ordered list the form ends up with, all inside this post's folder.
  const folder = folderFor(id);
  const images = fd
    .getAll("images")
    .map(String)
    .filter((p) => p.startsWith(folder) && !p.slice(folder.length).includes("/") && IMAGE_FILE.test(p))
    .filter((p, i, all) => all.indexOf(p) === i)
    .slice(0, LIMITS.images);
  const videoRaw = text(fd, "video_path");
  const video_path =
    videoRaw.startsWith(folder) && !videoRaw.slice(folder.length).includes("/") && VIDEO_FILE.test(videoRaw)
      ? videoRaw
      : null;

  const admin = supabaseAdmin();
  let emailed: number | undefined;

  if (editing) {
    const { data: before } = await admin.from("feature_drops").select("images, video_path").eq("id", id).maybeSingle();
    if (!before) return { ok: false, error: "That update no longer exists." };
    const { error } = await admin
      .from("feature_drops")
      .update({ ...input, images, video_path })
      .eq("id", id);
    if (error) return { ok: false, error: "We could not save the changes. Please try again." };
    // Tidy up files that were taken off the post.
    const gone = [...(before.images as string[]), ...(before.video_path ? [before.video_path as string] : [])].filter(
      (p) => !images.includes(p) && p !== video_path
    );
    if (gone.length) await del(gone).catch(() => undefined);
  } else {
    const author_name = me?.name ?? "The NewFuture Therapy team";
    const { error } = await admin.from("feature_drops").insert({
      id,
      ...input,
      author_name,
      images,
      video_path,
      created_by: me?.id ?? null,
    });
    if (error) return { ok: false, error: "We could not publish the update. Please try again." };
    if (me) await markRead(me.id, [id]); // the author has read their own post
    if (fd.get("notify") === "on") {
      emailed = await emailTeam({ id, ...input }, me?.id ?? null, author_name);
      if (emailed) await admin.from("feature_drops").update({ emailed_at: new Date().toISOString() }).eq("id", id);
    }
  }

  revalidatePath("/admin", "layout");
  return { ok: true, id, emailed };
}

/** Mark every update read for the signed-in team member. */
export async function markAllFeatureDropsRead(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
  const me = await getTeamMember();
  if (!me) return;
  const posts = await listFeatureDrops();
  await markRead(
    me.id,
    posts.map((p) => p.id)
  );
  revalidatePath("/admin", "layout");
}

/** Delete a post (for one posted by mistake) and its files. */
export async function deleteFeatureDrop(fd: FormData): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
  const id = text(fd, "id");
  if (!UUID.test(id)) return;
  const admin = supabaseAdmin();
  const { data: post } = await admin.from("feature_drops").select("images, video_path").eq("id", id).maybeSingle();
  if (post) {
    await admin.from("feature_drops").delete().eq("id", id);
    const files = [...(post.images as string[]), ...(post.video_path ? [post.video_path as string] : [])];
    if (files.length) await del(files).catch(() => undefined);
  }
  revalidatePath("/admin", "layout");
  redirect("/admin/updates");
}
