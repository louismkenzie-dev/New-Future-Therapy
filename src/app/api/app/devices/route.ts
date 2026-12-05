import { getAppMember, json, UNAUTHORISED } from "@/lib/app/auth";
import { supabaseAdmin } from "@/lib/supabase";
import type { AppDeviceRequest } from "@/lib/app/types";

export const dynamic = "force-dynamic";

/* The phone's Expo push token, so a partner nudge can reach it. Registered
   when the member allows notifications, removed when they sign out or turn
   nudges off on that phone. */

const TOKEN = /^(ExponentPushToken|ExpoPushToken)\[[A-Za-z0-9_-]{10,}\]$/;

export async function POST(request: Request) {
  const member = await getAppMember(request);
  if (!member) return UNAUTHORISED();

  let input: Partial<AppDeviceRequest>;
  try {
    input = await request.json();
  } catch {
    return json({ error: "bad-request" }, 400);
  }
  const token = typeof input.token === "string" ? input.token.trim() : "";
  if (!TOKEN.test(token)) return json({ error: "bad-request" }, 400);

  if (input.action === "register") {
    const platform = input.platform === "android" ? "android" : "ios";
    // A phone passed between accounts belongs to whoever signed in last.
    // That row is someone else's, so it is cleared with the service role.
    await supabaseAdmin().from("app_devices").delete().eq("push_token", token).neq("user_id", member.id);
    const { error } = await member.supabase
      .from("app_devices")
      .upsert(
        { user_id: member.id, push_token: token, platform, last_seen_at: new Date().toISOString() },
        { onConflict: "push_token" }
      );
    if (error) {
      console.error("App device register failed:", error);
      return json({ error: "save-failed" }, 500);
    }
    return json({ ok: true });
  }

  if (input.action === "remove") {
    await member.supabase.from("app_devices").delete().eq("user_id", member.id).eq("push_token", token);
    return json({ ok: true });
  }

  return json({ error: "bad-request" }, 400);
}
