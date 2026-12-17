import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { isAdmin } from "@/lib/adminAuth";
import { IMAGE_FILE, UUID, VIDEO_FILE } from "@/lib/featureDrops/model";

/* Client-upload tokens for Feature Drop screenshots and walkthrough videos.
   Files go from the team member's browser straight to Vercel Blob under
   updates/<post id>/, bypassing serverless body limits. They are only ever
   shown through /admin/api/updates-file, which checks team sign-in, so the
   blob URLs never reach a page. Lives under /admin so the team session
   cookie reaches it. */

const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_VIDEO_BYTES = 500 * 1024 * 1024;

export async function POST(request: Request): Promise<NextResponse> {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const body = (await request.json()) as HandleUploadBody;
  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const [root, id, name, ...rest] = pathname.split("/");
        if (root !== "updates" || !UUID.test(id ?? "") || !name || rest.length) {
          throw new Error("Unexpected upload path");
        }
        const video = VIDEO_FILE.test(name);
        if (!video && !IMAGE_FILE.test(name)) throw new Error("Attach PNG, JPG, WebP or GIF screenshots, or an MP4 video.");
        return {
          allowedContentTypes: video
            ? ["video/mp4", "video/quicktime", "video/webm", "video/x-m4v"]
            : ["image/png", "image/jpeg", "image/webp", "image/gif"],
          addRandomSuffix: false,
          allowOverwrite: true,
          maximumSizeInBytes: video ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES,
        };
      },
      onUploadCompleted: async () => {
        /* The post's file list is saved by the Feature Drop form's server action. */
      },
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 400 }
    );
  }
}
