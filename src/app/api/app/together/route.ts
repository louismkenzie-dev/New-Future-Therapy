import { after } from "next/server";
import { MAX, clean } from "@/lib/limits";
import { LIMITS, TOO_MANY, rateLimit } from "@/lib/rateLimit";
import { getAppAccess, getAppMember, json, UNAUTHORISED } from "@/lib/app/auth";
import { nudgePause, nudgeResponded } from "@/lib/app/push";
import { loadSettings, loadTogether, settingsToRow } from "@/lib/app/together";
import type { AppSettings, AppTogetherRequest, AppTogetherResult } from "@/lib/app/types";

export const dynamic = "force-dynamic";

/* The app's Together tab: what a partner has shared (and a gentle response
   to it), weeks of practice, milestones, check-ins, and the member's
   notification and sharing choices. Everything a member writes here runs
   as the member, so row level security applies as on the website. */

const REACTIONS = ["i_hear_you", "thank_you", "this_moved_me", "lets_talk"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SETTING_KEYS: (keyof AppSettings)[] = [
  "nudgeShares",
  "nudgeMilestones",
  "nudgeResponses",
  "nudgePauses",
  "shareMilestones",
  "shareCheckins",
];

export async function GET(request: Request) {
  const member = await getAppMember(request);
  if (!member) return UNAUTHORISED();
  const { entitlement, needsAgreement } = await getAppAccess(member);
  if (!entitlement.active || needsAgreement) return json({ error: "no-access" }, 403);
  return json(await loadTogether(member));
}

export async function POST(request: Request) {
  const member = await getAppMember(request);
  if (!member) return UNAUTHORISED();
  const { entitlement, needsAgreement } = await getAppAccess(member);
  if (!entitlement.active || needsAgreement) return json({ error: "no-access" }, 403);
  if (!(await rateLimit(LIMITS.writes, member.id))) return json({ error: "too-many", message: TOO_MANY }, 429);

  let input: Partial<AppTogetherRequest> & Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return json({ error: "bad-request" }, 400);
  }
  const fail = (message: string, status = 400) => json({ error: "invalid", message }, status);
  let message: string;

  if (input.action === "react") {
    const responseId = typeof input.responseId === "string" ? input.responseId : "";
    const reaction = typeof input.reaction === "string" ? input.reaction : "";
    if (!UUID.test(responseId) || !REACTIONS.includes(reaction)) return fail("Please choose a response before sending.");
    const reply = clean(typeof input.reply === "string" ? input.reply : "", MAX.reply);
    // RLS: only a reflection the active partner currently shares.
    const { error } = await member.supabase.from("response_reactions").upsert(
      { response_id: responseId, reactor_id: member.id, reaction_type: reaction, reply_text: reply || null },
      { onConflict: "response_id,reactor_id" }
    );
    if (error) {
      console.error("App reaction failed:", error);
      return fail("Something went wrong sending your response. Please try again.", 500);
    }
    after(() => nudgeResponded(member.id, responseId, reaction));
    message = "Sent, gently.";
  } else if (input.action === "checkin") {
    const date = typeof input.date === "string" ? input.date : "";
    const wellbeing = Number(input.wellbeing);
    const connection = Number(input.connection);
    const day = Date.parse(`${date}T12:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(day) || Math.abs(day - Date.now()) > 2 * 86_400_000) {
      return fail("Please check in for today.");
    }
    if (![wellbeing, connection].every((n) => Number.isInteger(n) && n >= 1 && n <= 5)) {
      return fail("Please choose an answer for both questions.");
    }
    const settings = await loadSettings(member);
    const { error } = await member.supabase.from("connection_checkins").upsert(
      {
        user_id: member.id,
        checkin_date: date,
        wellbeing,
        connection,
        is_shared: settings.shareCheckins,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,checkin_date" }
    );
    if (error) {
      console.error("App check-in failed:", error);
      return fail("Something went wrong saving. Please try again.", 500);
    }
    message = "Thank you for checking in.";
  } else if (input.action === "pause") {
    const outcome = await nudgePause(member.id);
    message =
      outcome === "no-partner"
        ? "Once your accounts are linked, this lets your partner know."
        : outcome === "too-soon"
          ? "Your partner already knows you are taking a pause."
          : "We have let your partner know you are taking a pause.";
  } else if (input.action === "settings") {
    const given = (input.settings ?? {}) as Record<string, unknown>;
    const current = await loadSettings(member);
    const next = { ...current };
    for (const key of SETTING_KEYS) if (typeof given[key] === "boolean") next[key] = given[key] as boolean;
    const { error } = await member.supabase
      .from("app_settings")
      .upsert({ user_id: member.id, ...settingsToRow(next), updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    if (error) {
      console.error("App settings failed:", error);
      return fail("Something went wrong saving. Please try again.", 500);
    }
    if (next.shareCheckins !== current.shareCheckins) {
      // One choice covers every check-in, past and future.
      await member.supabase.from("connection_checkins").update({ is_shared: next.shareCheckins }).eq("user_id", member.id);
    }
    message = "Saved.";
  } else {
    return json({ error: "bad-request" }, 400);
  }

  const body: AppTogetherResult = { message, together: await loadTogether(member) };
  return json(body);
}
