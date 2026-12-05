import { Platform } from "react-native";
import { Directory, DownloadTask, File, Paths } from "expo-file-system";
import { getLesson, getOfflineLesson, saveProgress, type AppLesson } from "./api";
import { readPref, writePref } from "./prefs";

/* Lessons saved for offline: the lesson's words and a downloaded copy of
   each video and audio practice, inside the app's own storage. Nothing
   anyone wrote is saved with them (exercises open again once online).
   Everything is removed on sign-out, and a lesson is removed if the
   website says the member can no longer open it.

   On the phone:
     offline/<lessonId>/lesson.json   (written last: the lesson is complete)
     offline/<lessonId>/media-<n>.mp4 (or .m4a), n = the block's position */

export const offlineSupported = Platform.OS === "ios" || Platform.OS === "android";

function root(): Directory {
  const dir = new Directory(Paths.document, "offline");
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

function folder(lessonId: string): Directory {
  return new Directory(root(), lessonId.replace(/[^A-Za-z0-9_-]/g, "_"));
}

export interface SavedLesson {
  lessonId: string;
  title: string;
  moduleLabel: string;
  bytes: number;
}

export function isDownloaded(lessonId: string): boolean {
  if (!offlineSupported) return false;
  return new File(folder(lessonId), "lesson.json").exists;
}

/** The saved copy, ready to play from the phone. */
export async function savedLesson(lessonId: string): Promise<AppLesson | null> {
  if (!isDownloaded(lessonId)) return null;
  try {
    const lesson = JSON.parse(await new File(folder(lessonId), "lesson.json").text()) as AppLesson;
    return withSavedMedia(lesson);
  } catch {
    return null;
  }
}

/** Plays the downloaded copy of any video that has one. */
export function withSavedMedia(lesson: AppLesson): AppLesson {
  if (!isDownloaded(lesson.lesson.id)) return lesson;
  const dir = folder(lesson.lesson.id);
  const blocks = lesson.lesson.blocks.map((block, i) => {
    if (block.kind !== "video" && block.kind !== "audio") return block;
    const file = new File(dir, `media-${i}.${block.kind === "audio" ? "m4a" : "mp4"}`);
    return file.exists ? { ...block, streamUrl: file.uri } : block;
  });
  return { ...lesson, lesson: { ...lesson.lesson, blocks } };
}

export type DownloadOutcome = "saved" | "preparing" | "unavailable";

/** Downloads a lesson. "preparing" means the website is still making the
   downloadable copy: try again in a minute. */
export async function downloadLesson(
  lessonId: string,
  onProgress: (fraction: number) => void
): Promise<DownloadOutcome> {
  if (!offlineSupported) return "unavailable";
  const [lesson, offline] = await Promise.all([getLesson(lessonId), getOfflineLesson(lessonId)]);
  if (offline.videos.some((v) => v.status === "preparing")) return "preparing";
  const ready = offline.videos.filter((v) => v.status === "ready" && v.url);
  const hasMedia = lesson.lesson.blocks.some((b) => (b.kind === "video" || b.kind === "audio") && b.streamUrl);
  if (hasMedia && ready.length === 0) return "unavailable";

  const dir = folder(lessonId);
  if (dir.exists) dir.delete();
  dir.create({ intermediates: true });

  const total = ready.reduce((sum, v) => sum + (v.bytes ?? 0), 0);
  let before = 0;
  try {
    for (const video of ready) {
      const block = lesson.lesson.blocks[video.blockIndex];
      const ext = block?.kind === "audio" ? "m4a" : "mp4";
      const task = new DownloadTask(video.url!, new File(dir, `media-${video.blockIndex}.${ext}`));
      const subscription = task.addListener("progress", ({ bytesWritten, totalBytes }) => {
        const whole = total || (totalBytes > 0 ? totalBytes : 0);
        if (whole) onProgress(Math.min(0.99, (before + bytesWritten) / whole));
      });
      try {
        const file = await task.downloadAsync();
        if (!file) throw new Error("cancelled");
        before += video.bytes ?? file.size ?? 0;
      } finally {
        subscription.remove();
        task.release();
      }
    }
    // The words of the lesson, without anything the member wrote.
    const stored: AppLesson = { ...lesson, exercises: {}, videoPositionSeconds: null };
    new File(dir, "lesson.json").write(JSON.stringify(stored));
    await rememberLesson({
      lessonId,
      title: lesson.lesson.title,
      moduleLabel: lesson.module.label,
      bytes: sizeOf(dir),
    });
    onProgress(1);
    return "saved";
  } catch (error) {
    if (dir.exists) dir.delete();
    throw error;
  }
}

function sizeOf(dir: Directory): number {
  return dir.list().reduce((sum, entry) => sum + (entry instanceof File ? (entry.size ?? 0) : 0), 0);
}

const LIST = "nft.offline";

async function rememberLesson(entry: SavedLesson) {
  const { lessons } = await readPref<{ lessons: SavedLesson[] }>(LIST, { lessons: [] });
  await writePref(LIST, { lessons: [...lessons.filter((l) => l.lessonId !== entry.lessonId), entry] });
}

export async function listDownloads(): Promise<SavedLesson[]> {
  if (!offlineSupported) return [];
  const { lessons } = await readPref<{ lessons: SavedLesson[] }>(LIST, { lessons: [] });
  return lessons.filter((l) => isDownloaded(l.lessonId));
}

export async function removeDownload(lessonId: string): Promise<void> {
  if (!offlineSupported) return;
  const dir = folder(lessonId);
  if (dir.exists) dir.delete();
  const { lessons } = await readPref<{ lessons: SavedLesson[] }>(LIST, { lessons: [] });
  await writePref(LIST, { lessons: lessons.filter((l) => l.lessonId !== lessonId) });
}

/** On sign-out. */
export async function removeAllDownloads(): Promise<void> {
  if (!offlineSupported) return;
  const dir = new Directory(Paths.document, "offline");
  if (dir.exists) dir.delete();
  await writePref(LIST, { lessons: [] });
  await writePref(QUEUE, { items: [] });
}

/* Lessons finished while offline, sent once the phone is back online. */
const QUEUE = "nft.offline-complete";

export async function queueCompletion(courseId: string, lessonId: string): Promise<void> {
  const { items } = await readPref<{ items: { courseId: string; lessonId: string }[] }>(QUEUE, { items: [] });
  if (!items.some((i) => i.lessonId === lessonId)) items.push({ courseId, lessonId });
  await writePref(QUEUE, { items });
}

export async function sendQueuedCompletions(): Promise<number> {
  const { items } = await readPref<{ items: { courseId: string; lessonId: string }[] }>(QUEUE, { items: [] });
  if (items.length === 0) return 0;
  const left: typeof items = [];
  for (const item of items) {
    try {
      await saveProgress({ ...item, completed: true });
    } catch {
      left.push(item);
    }
  }
  await writePref(QUEUE, { items: left });
  return items.length - left.length;
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`;
  if (bytes >= 1e6) return `${Math.round(bytes / 1e6)} MB`;
  return `${Math.max(1, Math.round(bytes / 1e3))} KB`;
}
