import { head } from "@vercel/blob";
import { courses } from "@/lib/content/courses";
import { getAppAccess, getAppMember, json, UNAUTHORISED } from "@/lib/app/auth";

export const dynamic = "force-dynamic";

/* Worksheet downloads for the app. The same rules as /api/downloads on the
   website: only files named in the course content are served, only to a
   member with access, and the storage address never leaves the server. */

function knownDownload(path: string) {
  return courses.some((course) =>
    course.modules.some((module) =>
      module.lessons.some((lesson) =>
        lesson.blocks.some((block) => block.kind === "download" && block.blobPath === path)
      )
    )
  );
}

export async function GET(request: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const member = await getAppMember(request);
  if (!member) return UNAUTHORISED();

  const { path } = await ctx.params;
  const blobPath = path.join("/");
  if (!knownDownload(blobPath)) return json({ error: "not-found" }, 404);

  const { entitlement, needsAgreement } = await getAppAccess(member);
  if (!entitlement.active || needsAgreement) return json({ error: "no-access" }, 403);

  try {
    const blob = await head(blobPath);
    const file = await fetch(blob.url, { signal: AbortSignal.timeout(20_000) });
    if (!file.ok || !file.body) throw new Error(`Blob fetch ${file.status}`);
    const filename = blobPath.split("/").pop() ?? "download.pdf";
    return new Response(file.body, {
      headers: {
        "Content-Type": blob.contentType ?? "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return json({ error: "not-ready" }, 404);
  }
}
