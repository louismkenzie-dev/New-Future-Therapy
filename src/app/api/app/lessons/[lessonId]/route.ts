import { courses, flattenLessons, moduleLabel } from "@/lib/content/courses";
import { getLessonLive } from "@/lib/content/courses/live";
import { finishWording } from "@/lib/content/courses/finish";
import { lessonThumbnailSrc } from "@/lib/content/courses/thumbnails";
import { canOpenModule } from "@/lib/dal/entitlement";
import { getPlaybackTokens, getTranscriptCues } from "@/lib/mux";
import { resolveSceneTimes, scenesForVideo } from "@/lib/content/courses/visuals";
import { runAsMember } from "@/lib/supabase/server";
import { getAppAccess, getAppMember, json, UNAUTHORISED } from "@/lib/app/auth";
import { loadExerciseStates } from "@/lib/app/exercises";
import type { AppBlock, AppLesson, AppLessonStatus, AppVisuals } from "@/lib/app/types";

export const dynamic = "force-dynamic";

/* One lesson for the app, with its videos signed and ready to play. The
   same gates as the website's lesson page: signed in, access, agreement
   accepted, and the module among those bought. */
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

  const origin = new URL(request.url).origin;
  const thumbnail = lessonThumbnailSrc(lessonId);

  const blocks: AppBlock[] = await Promise.all(
    entry.lesson.blocks.map(async (block): Promise<AppBlock> => {
      if (block.kind === "video" || block.kind === "audio") {
        let streamUrl: string | null = null;
        // The website's animated graphics for this video, timed to what is
        // said in it. APP_VIDEO_VISUALS_OFF=1 in Vercel switches them off
        // in the app without a new app release.
        const scenes =
          block.kind === "video" && process.env.APP_VIDEO_VISUALS_OFF !== "1"
            ? scenesForVideo(entry.lesson.blocks, block, entry.lesson.title)
            : null;
        const cuesPromise = scenes ? getTranscriptCues(block.playbackId) : Promise.resolve(null);
        if (block.playbackId) {
          const tokens = await getPlaybackTokens(block.playbackId);
          // Course videos use signed playback: without a token there is
          // nothing to play, so the app shows its "coming soon" state.
          if (tokens.playback) {
            streamUrl = `https://stream.mux.com/${block.playbackId}.m3u8?token=${tokens.playback}`;
          }
        }
        let visuals: AppVisuals | null = null;
        if (scenes && streamUrl) {
          const cues = await cuesPromise.catch(() => null);
          visuals = { scenes, times: resolveSceneTimes(scenes, cues, block.durationSeconds || 0) };
        }
        return {
          ...block,
          streamUrl,
          posterUrl: block.kind === "video" && thumbnail ? `${origin}${thumbnail}` : null,
          visuals,
        };
      }
      if (block.kind === "photo" && block.src.startsWith("/")) {
        return { ...block, src: `${origin}${block.src}` };
      }
      return block;
    })
  );

  const { data: row } = await member.supabase
    .from("lesson_progress")
    .select("status, video_position_seconds")
    .eq("course_id", courseId)
    .eq("lesson_id", lessonId)
    .maybeSingle();
  const status = ((row?.status as AppLessonStatus | undefined) ?? "not_started");

  // The next lesson the member can actually open (skips locked modules).
  const flat = flattenLessons(entry.course);
  const nextOpen = flat
    .slice(entry.index + 1)
    .find((f) => canOpenModule(entitlement, f.module));

  // What the member has already written here. A failure must not stop the
  // lesson opening: it opens with empty exercises instead.
  const saved = await runAsMember(member.supabase, () =>
    loadExerciseStates({ id: member.id, name: member.displayName }, courseId, lessonId, entry.lesson.blocks)
  ).catch((error) => {
    console.error("App exercise load failed:", error);
    return { partnerName: null, exercises: {} };
  });

  const body: AppLesson = {
    courseId,
    lesson: {
      id: entry.lesson.id,
      title: entry.lesson.title,
      summary: entry.lesson.summary,
      minutes: entry.lesson.estimatedMinutes,
      blocks,
    },
    module: {
      id: entry.module.id,
      number: entry.module.number,
      label: moduleLabel(entry.module),
      title: entry.module.title,
    },
    status,
    videoPositionSeconds: (row?.video_position_seconds as number | null) ?? null,
    nextLessonId: nextOpen?.lesson.id ?? null,
    finish: finishWording(
      { module: entry.module, next: entry.next, completed: status === "completed" },
      entry.lesson.finish
    ),
    webUrl: `${origin}/learn/${courseId}/${lessonId}`,
    partnerName: saved.partnerName,
    exercises: saved.exercises,
  };
  return json(body);
}
