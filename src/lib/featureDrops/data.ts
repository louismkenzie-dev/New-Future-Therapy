import "server-only";
import { cache } from "react";
import { supabaseAdmin } from "@/lib/supabase";
import { getTeamMember } from "@/lib/teamAuth";
import type { FeatureDrop } from "./model";

/* Feature Drop reads. The tables are service-role only, so every caller
   must already have passed isAdmin(). Read marks are per team account;
   someone in on the old shared team password has no account, so for them
   nothing is ever "new" and nothing is marked. Every read fails soft: if
   the migration has not been applied yet, the team area still works and
   simply shows no updates. */

const COLUMNS =
  "id, title, summary, body, area, went_live_on, author_name, images, video_path, emailed_at, created_at";

export async function listFeatureDrops(): Promise<FeatureDrop[]> {
  const { data, error } = await supabaseAdmin()
    .from("feature_drops")
    .select(COLUMNS)
    .order("went_live_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) return [];
  return (data ?? []) as FeatureDrop[];
}

export async function getFeatureDrop(id: string): Promise<FeatureDrop | null> {
  const { data } = await supabaseAdmin().from("feature_drops").select(COLUMNS).eq("id", id).maybeSingle();
  return (data as FeatureDrop | null) ?? null;
}

/** Ids this team member has opened. */
export async function readIdsFor(userId: string | undefined): Promise<Set<string>> {
  if (!userId) return new Set();
  const { data } = await supabaseAdmin()
    .from("feature_drop_reads")
    .select("feature_drop_id")
    .eq("user_id", userId);
  return new Set((data ?? []).map((r) => r.feature_drop_id as string));
}

export interface Unread {
  count: number;
  latest: Pick<FeatureDrop, "id" | "title" | "summary" | "went_live_on" | "author_name">[];
}

/** What the signed-in team member has not opened yet (for the tab badge and the dashboard box). */
export const unreadFeatureDrops = cache(async (): Promise<Unread> => {
  const me = await getTeamMember();
  if (!me) return { count: 0, latest: [] };
  try {
    const [{ data: posts, error }, read] = await Promise.all([
      supabaseAdmin()
        .from("feature_drops")
        .select("id, title, summary, went_live_on, author_name")
        .order("went_live_on", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(100),
      readIdsFor(me.id),
    ]);
    if (error) return { count: 0, latest: [] };
    const unread = (posts ?? []).filter((p) => !read.has(p.id as string)) as Unread["latest"];
    return { count: unread.length, latest: unread.slice(0, 3) };
  } catch {
    return { count: 0, latest: [] };
  }
});

export async function markRead(userId: string, ids: string[]): Promise<void> {
  if (!ids.length) return;
  await supabaseAdmin()
    .from("feature_drop_reads")
    .upsert(
      ids.map((id) => ({ feature_drop_id: id, user_id: userId })),
      { onConflict: "feature_drop_id,user_id", ignoreDuplicates: true }
    );
}
