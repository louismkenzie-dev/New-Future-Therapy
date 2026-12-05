import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";
import { File, Paths } from "expo-file-system";
import { getCompanion, type AppCompanion, type AppConversationCard } from "./api";

/* Conversation cards and the calm-down tool's words come from the website,
   so Laura and Esther can change them without a new app build. A copy is
   kept on the phone so the calm-down tool opens instantly, even with no
   signal. The member's own plan is never kept in that copy. */

let memory: AppCompanion | null = null;

function cacheFile(): File | null {
  if (Platform.OS === "web") return null;
  return new File(Paths.document, "companion.json");
}

async function readCache(): Promise<AppCompanion | null> {
  try {
    const file = cacheFile();
    if (!file?.exists) return null;
    return JSON.parse(await file.text()) as AppCompanion;
  } catch {
    return null;
  }
}

export async function refreshCompanion(): Promise<AppCompanion> {
  const fresh = await getCompanion();
  memory = fresh;
  try {
    cacheFile()?.write(JSON.stringify({ ...fresh, plan: null }));
  } catch {
    // A missing copy only means the next open waits for the network.
  }
  return fresh;
}

export function clearCompanion() {
  memory = null;
  try {
    const file = cacheFile();
    if (file?.exists) file.delete();
  } catch {
    // Nothing to remove.
  }
}

export function useCompanion() {
  const [data, setData] = useState<AppCompanion | null>(memory);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    setError(null);
    if (!memory) {
      const cached = await readCache();
      if (cached) setData((current) => current ?? cached);
    }
    try {
      setData(await refreshCompanion());
    } catch (e) {
      setError(e);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { data, error, reload: load };
}

/** Today's card for the widget: the same all day, from decks safe to show
   on a home screen. */
export function cardOfTheDay(companion: AppCompanion | null, date = new Date()): AppConversationCard | null {
  const cards = (companion?.cards.decks ?? []).filter((d) => !d.private).flatMap((d) => d.cards);
  if (cards.length === 0) return null;
  const day = Math.floor((date.getTime() - date.getTimezoneOffset() * 60_000) / 86_400_000);
  return cards[day % cards.length];
}
