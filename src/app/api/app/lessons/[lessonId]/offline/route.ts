import { courses } from "@/lib/content/courses";
import { getLessonLive } from "@/lib/content/courses/live";
import { canOpenModule } from "@/lib/dal/entitlement";
import { getOfflineFile } from "@/lib/mux";
import { getAppAccess, getAppMember, json, UNAUTHORISED } from "@/lib/app/auth";
import type { AppOfflineLesson } from "@/lib/app/types";

export const dynamic = "force-dynamic";

/* Downloadable copies of a lesson's videos and audio, for watching
   offline in the app. The same gates as the lesson itself. The addresses
   are signed and short-lived; the app saves the files inside its own
   storage, removes them on sign-out, and removes them if access ends. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ lessonId: string }> }
) {
  const member = await getAppMember(request);
  if (!member) return UNAUTHORISED();

  const { lessonId } = await params;
  const courseId = new URL(request.url).searchParams.get("course") ?? courses[0].id;
  const entry = await getLessonLive(courseId, lessonId);
  if (!entry) return json({ error: "not-found" }, 404);

  const { entitlement, needsAgreement } = await getAppAccess(member);
  if (!entitlement.active || needsAgreement) return json({ error: "no-access" }, 403);
  if (!canOpenModule(entitlement, entry.module)) return json({ error: "locked" }, 403);

  const videos: AppOfflineLesson["videos"] = [];
  await Promise.all(
    entry.lesson.blocks.map(async (block, blockIndex) => {
      if ((block.kind !== "video" && block.kind !== "audio") || !block.playbackId) return;
      const file = await getOfflineFile(block.playbackId, block.kind === "audio");
      videos.push({ blockIndex, ...file });
    })
  );
  videos.sort((a, b) => a.blockIndex - b.blockIndex);
  const body: AppOfflineLesson = { videos };
  return json(body);
}
