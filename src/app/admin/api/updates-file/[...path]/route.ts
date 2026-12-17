import { head } from "@vercel/blob";
import { isAdmin } from "@/lib/adminAuth";
import { supabaseAdmin } from "@/lib/supabase";
import { UUID } from "@/lib/featureDrops/model";

/* Streams a Feature Drop screenshot or video to a signed-in team member.
   Only files a post actually lists are served, and the blob URL is never
   handed to the browser. Range requests are passed through so walkthrough
   videos can be scrubbed. */

export async function GET(
  request: Request,
  ctx: { params: Promise<{ path: string[] }> }
): Promise<Response> {
  if (!(await isAdmin())) return new Response("Not signed in", { status: 401 });

  const { path } = await ctx.params;
  const blobPath = path.map((p) => decodeURIComponent(p)).join("/");
  const [root, id] = blobPath.split("/");
  if (root !== "updates" || !UUID.test(id ?? "")) return new Response("Not found", { status: 404 });

  const { data: post } = await supabaseAdmin()
    .from("feature_drops")
    .select("images, video_path")
    .eq("id", id)
    .maybeSingle();
  const listed = post && ((post.images as string[]).includes(blobPath) || post.video_path === blobPath);
  if (!listed) return new Response("Not found", { status: 404 });

  try {
    const blob = await head(blobPath);
    const range = request.headers.get("range");
    const file = await fetch(blob.url, {
      headers: range ? { range } : undefined,
      signal: AbortSignal.timeout(60_000),
    });
    if (!file.ok || !file.body) throw new Error(`Blob fetch ${file.status}`);
    const headers = new Headers({
      "Content-Type": blob.contentType || "application/octet-stream",
      "Cache-Control": "private, max-age=3600",
      "Accept-Ranges": "bytes",
      "X-Content-Type-Options": "nosniff",
    });
    for (const h of ["content-length", "content-range"]) {
      const v = file.headers.get(h);
      if (v) headers.set(h, v);
    }
    return new Response(file.body, { status: file.status, headers });
  } catch (error) {
    console.error("Feature Drop file failed:", error);
    return new Response("Not available", { status: 502 });
  }
}
