import { useCallback, useEffect, useState } from "react";
import { getTogether, sendTogether, type AppTogether } from "./api";
import type { AppTogetherRequest } from "../../../src/lib/app/types";

/* One copy of the Together data for every screen that shows it. */

let shared: AppTogether | null = null;
const listeners = new Set<(t: AppTogether | null) => void>();

function publish(next: AppTogether | null) {
  shared = next;
  listeners.forEach((l) => l(next));
}

export function forgetTogether() {
  publish(null);
}

export function useTogether() {
  const [data, setData] = useState<AppTogether | null>(shared);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    listeners.add(setData);
    return () => {
      listeners.delete(setData);
    };
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      publish(await getTogether());
      setError(null);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, []);

  /** Sends a change and returns the website's sentence about it. */
  const send = useCallback(async (input: AppTogetherRequest) => {
    const result = await sendTogether(input);
    publish(result.together);
    return result.message;
  }, []);

  return { data, error, loading, refresh, send };
}
