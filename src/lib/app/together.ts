import "server-only";
import { supabaseAdmin } from "@/lib/supabase";
import { courses, moduleLabel } from "@/lib/content/courses";
import { findExerciseLive, getLessonLive, loadCourse } from "@/lib/content/courses/live";
import { flattenSharedAnswers, sharedExerciseTitle } from "@/lib/content/courses/sharedAnswers";
import { getCoupleState } from "@/lib/dal/couples";
import { getEntitlement } from "@/lib/dal/entitlement";
import { getPartnerSharesWaiting, getSharedFromPartner } from "@/lib/dal/responses";
import { getReactionsForResponses } from "@/lib/dal/reactions";
import { runAsMember } from "@/lib/supabase/server";
import type { AppMember } from "./auth";
import type {
  AppCheckin,
  AppMilestone,
  AppReactionType,
  AppSettings,
  AppSharedItem,
  AppTogether,
  AppWaitingShare,
} from "./types";

/* The Together tab: what a partner has shared, weeks of practice, calm
   milestones and check-ins over time.

   Gentle by design. Practice is counted in weeks, not days; a week counts
   when either partner finished a lesson, saved an exercise or checked in;
   nothing resets and nothing is ever "missed". A partner's milestones and
   activity are included only while they allow it (share_milestones), and
   only as dates: nothing they wrote is read here except what they shared. */

export const DEFAULT_SETTINGS: AppSettings = {
  nudgeShares: true,
  nudgeMilestones: true,
  nudgeResponses: true,
  nudgePauses: true,
  shareMilestones: true,
  shareCheckins: false,
};

interface SettingsRow {
  nudge_shares: boolean;
  nudge_milestones: boolean;
  nudge_responses: boolean;
  nudge_pauses: boolean;
  share_milestones: boolean;
  share_checkins: boolean;
}

export function settingsFromRow(row: SettingsRow | null | undefined): AppSettings {
  if (!row) return { ...DEFAULT_SETTINGS };
  return {
    nudgeShares: row.nudge_shares,
    nudgeMilestones: row.nudge_milestones,
    nudgeResponses: row.nudge_responses,
    nudgePauses: row.nudge_pauses,
    shareMilestones: row.share_milestones,
    shareCheckins: row.share_checkins,
  };
}

export function settingsToRow(settings: AppSettings): SettingsRow {
  return {
    nudge_shares: settings.nudgeShares,
    nudge_milestones: settings.nudgeMilestones,
    nudge_responses: settings.nudgeResponses,
    nudge_pauses: settings.nudgePauses,
    share_milestones: settings.shareMilestones,
    share_checkins: settings.shareCheckins,
  };
}

const SETTINGS_COLUMNS =
  "nudge_shares, nudge_milestones, nudge_responses, nudge_pauses, share_milestones, share_checkins";

export async function loadSettings(member: AppMember): Promise<AppSettings> {
  const { data } = await member.supabase
    .from("app_settings")
    .select(SETTINGS_COLUMNS)
    .eq("user_id", member.id)
    .maybeSingle();
  return settingsFromRow(data as SettingsRow | null);
}

/** "2026-12-05" in UK time. */
function ukDay(iso: string | Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date(iso));
}

/** The Monday of a "YYYY-MM-DD" day's week. */
export function mondayOf(day: string): string {
  const date = new Date(`${day}T12:00:00Z`);
  const offset = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - offset);
  return date.toISOString().slice(0, 10);
}

interface Activity {
  /** Lesson id -> when it was completed. */
  completed: Map<string, string>;
  /** Every moment of practice. */
  moments: string[];
  firstCheckin: string | null;
}

async function activityFor(userId: string, courseId: string): Promise<Activity> {
  // Dates only. Service role, because a partner's rows are not visible to
  // the member; nothing but timestamps is selected.
  const db = supabaseAdmin();
  const [progress, responses, checkins] = await Promise.all([
    db
      .from("lesson_progress")
      .select("lesson_id, completed_at")
      .eq("user_id", userId)
      .eq("course_id", courseId)
      .eq("status", "completed"),
    db.from("exercise_responses").select("updated_at").eq("user_id", userId).eq("course_id", courseId),
    db.from("connection_checkins").select("created_at").eq("user_id", userId).order("created_at"),
  ]);
  const completed = new Map<string, string>();
  for (const row of progress.data ?? []) {
    if (row.completed_at) completed.set(row.lesson_id as string, row.completed_at as string);
  }
  const checkinTimes = (checkins.data ?? []).map((r) => r.created_at as string);
  return {
    completed,
    moments: [
      ...completed.values(),
      ...(responses.data ?? []).map((r) => r.updated_at as string),
      ...checkinTimes,
    ],
    firstCheckin: checkinTimes[0] ?? null,
  };
}

function checkinFromRow(row: Record<string, unknown>): AppCheckin {
  return {
    date: row.checkin_date as string,
    wellbeing: row.wellbeing as number,
    connection: row.connection as number,
    shared: Boolean(row.is_shared),
  };
}

const latest = (dates: string[]) => dates.reduce((a, b) => (a > b ? a : b));

export async function loadTogether(member: AppMember): Promise<AppTogether> {
  const course = (await loadCourse(courses[0].id)) ?? courses[0];
  const [couple, entitlement, settings] = await Promise.all([
    runAsMember(member.supabase, () => getCoupleState(member.id)),
    getEntitlement(member.id, member.complimentaryAccess),
    loadSettings(member),
  ]);
  const partner =
    couple?.status === "active" && couple.partnerId
      ? { id: couple.partnerId, name: (couple.partnerName ?? "").trim().split(/\s+/)[0] || "Your partner" }
      : null;

  // Does the partner let this member see their milestones?
  let partnerShares = false;
  if (partner) {
    const { data } = await supabaseAdmin()
      .from("app_settings")
      .select("share_milestones")
      .eq("user_id", partner.id)
      .maybeSingle();
    partnerShares = data ? data.share_milestones !== false : true;
  }

  const since = new Date(Date.now() - 400 * 86_400_000).toISOString().slice(0, 10);
  const [mine, theirs, myCheckins, partnerCheckins, shared, waiting] = await Promise.all([
    activityFor(member.id, course.id),
    partner && partnerShares ? activityFor(partner.id, course.id) : Promise.resolve(null),
    member.supabase
      .from("connection_checkins")
      .select("checkin_date, wellbeing, connection, is_shared")
      .eq("user_id", member.id)
      .gte("checkin_date", since)
      .order("checkin_date"),
    partner
      ? member.supabase
          .from("connection_checkins")
          .select("checkin_date, wellbeing, connection, is_shared")
          .eq("user_id", partner.id)
          .gte("checkin_date", since)
          .order("checkin_date")
      : Promise.resolve({ data: [] as Record<string, unknown>[] }),
    partner ? loadShared(member) : Promise.resolve([] as AppSharedItem[]),
    partner ? loadWaiting(member, partner.id) : Promise.resolve([] as AppWaitingShare[]),
  ]);

  // Weeks of practice, together.
  const weeks = new Set(
    [...mine.moments, ...(theirs?.moments ?? [])].map((moment) => mondayOf(ukDay(moment)))
  );
  const orderedWeeks = [...weeks].sort();
  const thisWeek = mondayOf(ukDay(new Date()));

  // Milestones.
  const milestones: AppMilestone[] = [];
  const partnerName = partner?.name ?? "Your partner";
  const firstMoment = [...mine.moments].sort()[0];
  if (firstMoment) {
    milestones.push({
      id: "began",
      title: "You began the programme",
      detail: "The first step is often the hardest.",
      at: firstMoment,
      who: "me",
    });
  }
  for (const module of course.modules) {
    if (module.lessons.length === 0) continue;
    const finishedAt = (activity: Activity | null) => {
      if (!activity) return null;
      const dates = module.lessons.map((l) => activity.completed.get(l.id));
      return dates.every(Boolean) ? latest(dates as string[]) : null;
    };
    const me = finishedAt(mine);
    const them = finishedAt(theirs);
    const label = moduleLabel(module);
    if (me && them) {
      milestones.push({
        id: `module-${module.id}-both`,
        title: `You both finished ${label}`,
        detail: module.title,
        at: latest([me, them]),
        who: "both",
      });
    } else if (me) {
      milestones.push({ id: `module-${module.id}`, title: `You finished ${label}`, detail: module.title, at: me, who: "me" });
    } else if (them) {
      milestones.push({
        id: `module-${module.id}-partner`,
        title: `${partnerName} finished ${label}`,
        detail: module.title,
        at: them,
        who: "partner",
      });
    }
  }
  if (mine.firstCheckin) {
    milestones.push({
      id: "first-checkin",
      title: "Your first check-in",
      detail: "Noticing how you are is where understanding begins.",
      at: mine.firstCheckin,
      who: "me",
    });
  }
  for (const count of [4, 8, 12, 26, 52]) {
    if (orderedWeeks.length >= count) {
      milestones.push({
        id: `weeks-${count}`,
        title: `${count} weeks of practice`,
        detail: partner ? "Weeks you have made time for your relationship." : "Weeks you have made time for this.",
        at: `${orderedWeeks[count - 1]}T12:00:00Z`,
        who: partner ? "both" : "me",
      });
    }
  }
  milestones.sort((a, b) => (a.at < b.at ? 1 : -1));

  return {
    partner: partner ? { name: partner.name } : null,
    canInvitePartner: entitlement.canInvitePartner,
    practice: {
      weeks: weeks.size,
      thisWeek: weeks.has(thisWeek),
      since: orderedWeeks[0] ?? null,
    },
    milestones,
    shared,
    waiting,
    checkins: {
      mine: (myCheckins.data ?? []).map(checkinFromRow),
      partner: (partnerCheckins.data ?? []).map(checkinFromRow),
    },
    settings,
  };
}

/** What the partner has shared and this member has not: titles only. */
async function loadWaiting(member: AppMember, partnerId: string): Promise<AppWaitingShare[]> {
  return runAsMember(member.supabase, async () => {
    const waiting = (await getPartnerSharesWaiting(member.id, partnerId)).slice(0, 40);
    const items = await Promise.all(
      waiting.map(async (share): Promise<AppWaitingShare | null> => {
        const [entry, block] = await Promise.all([
          getLessonLive(share.courseId, share.lessonId),
          findExerciseLive(share.courseId, share.lessonId, share.exerciseId),
        ]);
        if (!entry || !block) return null;
        return {
          lessonId: share.lessonId,
          exerciseId: share.exerciseId,
          moduleTitle: `${moduleLabel(entry.module)} · ${entry.module.title}`,
          exerciseTitle: sharedExerciseTitle(block, share.exerciseId),
          sharedAt: share.sharedAt,
        };
      })
    );
    return items.filter((item): item is AppWaitingShare => item !== null);
  });
}

/** What both have shared, the partner's side, newest first, with this member's response. */
async function loadShared(member: AppMember): Promise<AppSharedItem[]> {
  return runAsMember(member.supabase, async () => {
    const shared = (await getSharedFromPartner(member.id)).slice(0, 40);
    const reactions = await getReactionsForResponses(shared.map((r) => r.id));
    const items: AppSharedItem[] = [];
    for (const response of shared) {
      const [entry, block] = await Promise.all([
        getLessonLive(response.courseId, response.lessonId),
        findExerciseLive(response.courseId, response.lessonId, response.exerciseId),
      ]);
      if (!entry || !block) continue;
      const flat = flattenSharedAnswers(block, response.data, response.exerciseId);
      if (!flat) continue;
      const own = (reactions.get(response.id) ?? []).find((r) => r.reactorId === member.id);
      items.push({
        responseId: response.id,
        lessonId: response.lessonId,
        lessonTitle: entry.lesson.title,
        moduleTitle: `${moduleLabel(entry.module)} · ${entry.module.title}`,
        exerciseTitle: sharedExerciseTitle(block, response.exerciseId),
        items: flat.prompts
          .map((prompt, i) => ({ prompt, answer: (flat.answers[i] ?? "").trim() }))
          .filter((pair) => pair.answer),
        sharedAt: response.sharedAt,
        reaction: own ? { type: own.reactionType as AppReactionType, reply: own.replyText } : null,
      });
    }
    return items;
  });
}
