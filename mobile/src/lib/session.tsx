import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { ApiError, getHome, type AppHome } from "./api";
import { clearCompanion } from "./companion";
import { removeAllDownloads } from "./offline";
import { unregisterPush } from "./push";
import { clearReminders } from "./reminders";
import { forgetTogether } from "./together";
import { supabase } from "./supabase";
import { clearWidget } from "./widget";

/* Who is signed in, and their programme. One copy for the whole app, so
   Home, the path and the lesson player always agree on progress. */

interface SessionValue {
  /** undefined while the saved session is still being read. */
  session: Session | null | undefined;
  home: AppHome | null;
  homeError: unknown;
  loadingHome: boolean;
  refreshHome: () => Promise<void>;
  /** Show a lesson as finished straight away, before the next refresh. */
  markCompleted: (lessonId: string) => void;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [home, setHome] = useState<AppHome | null>(null);
  const [homeError, setHomeError] = useState<unknown>(null);
  const [loadingHome, setLoadingHome] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;

  const refreshHome = useCallback(async () => {
    setLoadingHome(true);
    try {
      setHome(await getHome());
      setHomeError(null);
    } catch (error) {
      // The account is no longer valid (deactivated, or signed out elsewhere).
      if (error instanceof ApiError && error.status === 401) await supabase.auth.signOut();
      else setHomeError(error);
    } finally {
      setLoadingHome(false);
    }
  }, []);

  useEffect(() => {
    if (userId) void refreshHome();
    else setHome(null);
  }, [userId, refreshHome]);

  const markCompleted = useCallback((lessonId: string) => {
    setHome((current) => {
      if (!current?.course) return current;
      let newlyDone = 0;
      const modules = current.course.modules.map((m) => ({
        ...m,
        lessons: m.lessons.map((l) => {
          if (l.id !== lessonId || l.status === "completed") return l;
          newlyDone = 1;
          return { ...l, status: "completed" as const };
        }),
      }));
      const next = modules
        .filter((m) => !m.locked)
        .flatMap((m) => m.lessons)
        .find((l) => l.status !== "completed");
      return {
        ...current,
        course: {
          ...current.course,
          modules,
          completedLessons: current.course.completedLessons + newlyDone,
          nextLessonId: next?.id ?? null,
        },
      };
    });
  }, []);

  const signOut = useCallback(async () => {
    // Leave nothing of this member on the phone: nudges, reminders,
    // downloaded lessons, the widget and the saved card words.
    await Promise.allSettled([unregisterPush(), clearReminders(), removeAllDownloads(), clearWidget()]);
    clearCompanion();
    forgetTogether();
    await supabase.auth.signOut();
  }, []);

  const value = useMemo(
    () => ({ session, home, homeError, loadingHome, refreshHome, markCompleted, signOut }),
    [session, home, homeError, loadingHome, refreshHome, markCompleted, signOut]
  );
  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession(): SessionValue {
  const value = use(SessionContext);
  if (!value) throw new Error("useSession must be used inside SessionProvider");
  return value;
}
