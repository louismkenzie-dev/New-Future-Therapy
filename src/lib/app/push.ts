import "server-only";
import { supabaseAdmin } from "@/lib/supabase";
import { moduleLabel } from "@/lib/content/courses";
import { findExerciseLive, getLessonLive } from "@/lib/content/courses/live";
import { sharedExerciseTitle } from "@/lib/content/courses/sharedAnswers";

/* Partner nudges: push notifications to the iOS app, through Expo's push
   service. Called after the response has gone (next/server's after()), so
   a slow or failing push never holds up the member who triggered it.

   Nothing anyone wrote ever goes into a notification: lock screens are
   seen by other people. A nudge says who and what kind, never the words. */

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

type NudgeKind = "share" | "milestone" | "response" | "pause";

const SETTING_FOR: Record<NudgeKind, string> = {
  share: "nudge_shares",
  milestone: "nudge_milestones",
  response: "nudge_responses",
  pause: "nudge_pauses",
};

interface Message {
  title: string;
  body: string;
  /** Where the app opens when the notification is tapped. */
  url: string;
}

/** The member's active partner, read with the service role. */
async function activePartnerOf(userId: string): Promise<{ id: string } | null> {
  const db = supabaseAdmin();
  const { data } = await db
    .from("couples")
    .select("owner_id, partner_id")
    .eq("status", "active")
    .or(`owner_id.eq.${userId},partner_id.eq.${userId}`)
    .maybeSingle();
  if (!data) return null;
  const id = data.owner_id === userId ? data.partner_id : data.owner_id;
  return id ? { id: id as string } : null;
}

async function firstName(userId: string): Promise<string> {
  const { data } = await supabaseAdmin().from("profiles").select("display_name").eq("id", userId).maybeSingle();
  const name = ((data?.display_name as string | undefined) ?? "").trim().split(/\s+/)[0];
  return name || "Your partner";
}

async function send(recipientId: string, kind: NudgeKind, message: Message): Promise<void> {
  const db = supabaseAdmin();
  const [{ data: settings }, { data: devices }] = await Promise.all([
    db.from("app_settings").select(SETTING_FOR[kind]).eq("user_id", recipientId).maybeSingle(),
    db.from("app_devices").select("push_token").eq("user_id", recipientId),
  ]);
  const wanted = settings ? (settings as unknown as Record<string, boolean>)[SETTING_FOR[kind]] !== false : true;
  if (!wanted || !devices?.length) return;

  const tokens = devices.map((d) => d.push_token as string);
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  if (process.env.EXPO_ACCESS_TOKEN) headers.Authorization = `Bearer ${process.env.EXPO_ACCESS_TOKEN}`;

  const response = await fetch(EXPO_PUSH_URL, {
    method: "POST",
    headers,
    body: JSON.stringify(
      tokens.map((to) => ({
        to,
        title: message.title,
        body: message.body,
        data: { url: message.url, kind },
        sound: "default",
        // Gentle: no badge counts to clear.
        interruptionLevel: "active",
      }))
    ),
  });
  if (!response.ok) {
    console.error("Expo push failed:", response.status, await response.text().catch(() => ""));
    return;
  }

  // Forget phones that no longer accept notifications (app removed).
  const result = (await response.json().catch(() => null)) as {
    data?: { status: string; details?: { error?: string } }[];
  } | null;
  const gone = (result?.data ?? [])
    .map((ticket, i) => (ticket.details?.error === "DeviceNotRegistered" ? tokens[i] : null))
    .filter((t): t is string => Boolean(t));
  if (gone.length) await db.from("app_devices").delete().in("push_token", gone);
}

async function record(senderId: string, recipientId: string, kind: NudgeKind, ref: string) {
  await supabaseAdmin().from("app_nudges_sent").insert({ sender_id: senderId, recipient_id: recipientId, kind, ref });
}

async function sentBefore(senderId: string, kind: NudgeKind, ref: string, withinMinutes?: number): Promise<boolean> {
  let query = supabaseAdmin()
    .from("app_nudges_sent")
    .select("id", { count: "exact", head: true })
    .eq("sender_id", senderId)
    .eq("kind", kind)
    .eq("ref", ref);
  if (withinMinutes) query = query.gte("created_at", new Date(Date.now() - withinMinutes * 60_000).toISOString());
  const { count } = await query;
  return (count ?? 0) > 0;
}

/** Never throws: a nudge is a nicety, not part of saving. */
async function safely(task: () => Promise<void>) {
  try {
    await task();
  } catch (error) {
    console.error("Partner nudge failed:", error);
  }
}

/** A member shared a reflection or worksheet with their partner. */
export function nudgeShared(senderId: string, courseId: string, lessonId: string, exerciseId: string) {
  return safely(async () => {
    const partner = await activePartnerOf(senderId);
    if (!partner) return;
    // Sharing, unsharing and sharing again only nudges once an hour.
    const ref = `${courseId}/${lessonId}/${exerciseId}`;
    const block = await findExerciseLive(courseId, lessonId, exerciseId);
    const exerciseTitle = block ? sharedExerciseTitle(block, exerciseId) : "A reflection";
    if (await sentBefore(senderId, "share", ref, 60)) return;
    // Neither reads the other's answers first, so say which it is.
    const [name, { count }] = await Promise.all([
      firstName(senderId),
      supabaseAdmin()
        .from("exercise_responses")
        .select("id", { count: "exact", head: true })
        .eq("user_id", partner.id)
        .eq("course_id", courseId)
        .eq("lesson_id", lessonId)
        .eq("exercise_id", exerciseId)
        .eq("is_shared", true),
    ]);
    await send(
      partner.id,
      "share",
      count
        ? {
            title: `You and ${name} have both shared`,
            body: `“${exerciseTitle}”. Read each other’s answers when you have a quiet moment.`,
            url: "/together",
          }
        : {
            title: `${name} has shared their answers`,
            body: `“${exerciseTitle}”. You can read each other’s once you have shared yours too.`,
            url: "/together",
          }
    );
    await record(senderId, partner.id, "share", ref);
  });
}

/** A member finished a lesson: tell their partner if that finished a module. */
export function nudgeIfModuleFinished(senderId: string, courseId: string, lessonId: string) {
  return safely(async () => {
    const entry = await getLessonLive(courseId, lessonId);
    if (!entry || entry.module.lessons.length === 0) return;
    const db = supabaseAdmin();
    const { data: rows } = await db
      .from("lesson_progress")
      .select("lesson_id")
      .eq("user_id", senderId)
      .eq("course_id", courseId)
      .eq("status", "completed")
      .in("lesson_id", entry.module.lessons.map((l) => l.id));
    if ((rows?.length ?? 0) < entry.module.lessons.length) return;

    const { data: settings } = await db.from("app_settings").select("share_milestones").eq("user_id", senderId).maybeSingle();
    if (settings && settings.share_milestones === false) return;
    const partner = await activePartnerOf(senderId);
    if (!partner) return;
    if (await sentBefore(senderId, "milestone", entry.module.id)) return;

    const name = await firstName(senderId);
    await send(partner.id, "milestone", {
      title: `${name} finished ${moduleLabel(entry.module)}`,
      body: `${entry.module.title}. A gentle moment to notice how far you have both come.`,
      url: "/together",
    });
    await record(senderId, partner.id, "milestone", entry.module.id);
  });
}

const REACTION_WORDS: Record<string, string> = {
  i_hear_you: "I hear you",
  thank_you: "Thank you for sharing",
  this_moved_me: "This moved me",
  lets_talk: "I would love to talk about this",
};

/** A partner responded to something this member shared. */
export function nudgeResponded(reactorId: string, responseId: string, reactionType: string) {
  return safely(async () => {
    const db = supabaseAdmin();
    const { data: response } = await db
      .from("exercise_responses")
      .select("user_id")
      .eq("id", responseId)
      .maybeSingle();
    const ownerId = response?.user_id as string | undefined;
    if (!ownerId || ownerId === reactorId) return;
    const partner = await activePartnerOf(reactorId);
    if (partner?.id !== ownerId) return;
    if (await sentBefore(reactorId, "response", responseId, 60)) return;
    const name = await firstName(reactorId);
    await send(ownerId, "response", {
      title: `${name} responded to your reflection`,
      body: `“${REACTION_WORDS[reactionType] ?? "Thank you for sharing"}”`,
      url: "/together",
    });
    await record(reactorId, ownerId, "response", responseId);
  });
}

/** A member asked for a pause from the calm-down tool. */
export async function nudgePause(senderId: string): Promise<"sent" | "no-partner" | "too-soon"> {
  const partner = await activePartnerOf(senderId);
  if (!partner) return "no-partner";
  if (await sentBefore(senderId, "pause", "", 10)) return "too-soon";
  const name = await firstName(senderId);
  await record(senderId, partner.id, "pause", "");
  await safely(() =>
    send(partner.id, "pause", {
      title: `${name} is taking a pause`,
      body: "They need a little time to settle, and they will come back to the conversation.",
      url: "/calm",
    })
  );
  return "sent";
}
