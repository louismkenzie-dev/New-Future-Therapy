import "server-only";
import { cache } from "react";
import { supabaseAdmin } from "@/lib/supabase";
import {
  JOURNEY_ORIGINAL_COPY,
  journeyCopyChanges,
  mergeJourneyCopy,
  type JourneyCopy,
  type JourneyCopyChanges,
} from "@/lib/content/journey";

/* The team's edits to the Our Journey wording (Admin, Journal).

   Kept in the service-role-only site_settings table, as two JSON values:
   what has been changed from the original wording in
   src/lib/content/journey.ts, and the versions before each change. This is
   page wording only. Members' entries are never read or touched here. */

const COPY_KEY = "journey_copy";
const HISTORY_KEY = "journey_copy_history";
const KEEP_VERSIONS = 20;

interface SavedCopy {
  changes: JourneyCopyChanges;
  savedAt: string;
  savedBy: string;
}

export interface JourneyCopyVersion {
  /** When and by whom this wording was replaced. */
  replacedAt: string;
  replacedBy: string;
  changes: JourneyCopyChanges;
}

export interface JourneyCopyEditorState {
  copy: JourneyCopy;
  /** Changes on every save: stops two people overwriting each other. Empty before the first. */
  version: string;
  savedBy: string | null;
  history: JourneyCopyVersion[];
}

async function readSettings(keys: string[]): Promise<Map<string, unknown>> {
  const { data, error } = await supabaseAdmin().from("site_settings").select("key, value").in("key", keys);
  if (error) throw new Error(error.message);
  return new Map((data ?? []).map((row) => [row.key as string, JSON.parse(row.value as string) as unknown]));
}

/** The wording members see. If it cannot be read, the original wording. */
export const getJourneyCopy = cache(async (): Promise<JourneyCopy> => {
  try {
    const saved = (await readSettings([COPY_KEY])).get(COPY_KEY) as SavedCopy | undefined;
    return mergeJourneyCopy(saved?.changes);
  } catch (error) {
    console.error("Our journey: could not read the saved wording", error);
    return JOURNEY_ORIGINAL_COPY;
  }
});

/** For the admin page. Throws if it cannot be read, so the editor never
   opens on the original wording by mistake and saves over the team's. */
export async function getJourneyCopyForEditing(): Promise<JourneyCopyEditorState> {
  const settings = await readSettings([COPY_KEY, HISTORY_KEY]);
  const saved = settings.get(COPY_KEY) as SavedCopy | undefined;
  return {
    copy: mergeJourneyCopy(saved?.changes),
    version: saved?.savedAt ?? "",
    savedBy: saved?.savedBy ?? null,
    history: (settings.get(HISTORY_KEY) as JourneyCopyVersion[] | undefined) ?? [],
  };
}

/** Saves new wording and keeps the wording it replaces.
   Returns the new version, or null if someone else saved first. */
export async function saveJourneyCopy(copy: JourneyCopy, by: string, expectedVersion: string): Promise<string | null> {
  const current = await getJourneyCopyForEditing();
  if (current.version !== expectedVersion) return null;
  const changes = journeyCopyChanges(copy);
  const before = journeyCopyChanges(current.copy);
  if (JSON.stringify(changes) === JSON.stringify(before)) return current.version;

  const now = new Date().toISOString();
  const saved: SavedCopy = { changes, savedAt: now, savedBy: by };
  const history: JourneyCopyVersion[] = [
    { replacedAt: now, replacedBy: by, changes: before },
    ...current.history,
  ].slice(0, KEEP_VERSIONS);
  // One statement, so the new wording and its history are saved together.
  const { error } = await supabaseAdmin()
    .from("site_settings")
    .upsert([
      { key: COPY_KEY, value: JSON.stringify(saved), updated_at: now },
      { key: HISTORY_KEY, value: JSON.stringify(history), updated_at: now },
    ]);
  if (error) throw new Error(error.message);
  return now;
}
