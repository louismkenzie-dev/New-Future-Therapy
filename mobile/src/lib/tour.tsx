import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import type { ComponentRef } from "react";
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollView, View } from "react-native";

export type ViewNode = ComponentRef<typeof View>;
export type ScrollNode = ComponentRef<typeof ScrollView>;
import { readPref, writePref } from "@/lib/prefs";

/* The app tour: a guided walk over the real tabs, shown once after the
   agreement and replayable from Account. Screens mark what the tour can
   point at with useTourTarget, and let it scroll them with useTourScroll.
   Whether the tour was finished or skipped is kept on this phone only. */

const KEY = "nft.tour.v1";

export interface Scroller {
  ref: RefObject<ScrollNode | null>;
  y: number;
}

interface TourApi {
  /** The tour is showing. */
  running: boolean;
  /** Not yet seen on this phone, so it should start by itself. */
  pending: boolean;
  start: () => void;
  finish: () => void;
  targets: Map<string, ViewNode>;
  scrollers: Map<string, Scroller>;
}

const TourContext = createContext<TourApi | null>(null);

export function TourProvider({ children }: { children: ReactNode }) {
  const [running, setRunning] = useState(false);
  const [pending, setPending] = useState(false);
  const targets = useRef(new Map<string, ViewNode>()).current;
  const scrollers = useRef(new Map<string, Scroller>()).current;

  useEffect(() => {
    void readPref(KEY, { done: false }).then((p) => setPending(!p.done));
  }, []);

  const start = useCallback(() => setRunning(true), []);
  const finish = useCallback(() => {
    setRunning(false);
    setPending(false);
    void writePref(KEY, { done: true }).catch(() => {});
  }, []);

  const api = useMemo(
    () => ({ running, pending, start, finish, targets, scrollers }),
    [running, pending, start, finish, targets, scrollers]
  );
  return <TourContext.Provider value={api}>{children}</TourContext.Provider>;
}

export function useTour(): TourApi | null {
  return useContext(TourContext);
}

/** A ref to put on a View the tour can spotlight. Give the View
    collapsable={false} so it is measurable on every platform. */
export function useTourTarget(id: string) {
  const tour = useContext(TourContext);
  return useCallback(
    (node: ViewNode | null) => {
      if (!tour) return;
      if (node) tour.targets.set(id, node);
      else if (tour.targets.get(id)) tour.targets.delete(id);
    },
    [tour, id]
  );
}

/** Lets the tour scroll a screen so what it points at is in view. */
export function useTourScroll(name: string, existing?: RefObject<ScrollNode | null>) {
  const tour = useContext(TourContext);
  const own = useRef<ScrollNode | null>(null);
  const ref = existing ?? own;
  const entry = useRef<Scroller>({ ref, y: 0 }).current;
  useEffect(() => {
    if (!tour) return;
    tour.scrollers.set(name, entry);
    return () => {
      if (tour.scrollers.get(name) === entry) tour.scrollers.delete(name);
    };
  }, [tour, name, entry]);
  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      entry.y = e.nativeEvent.contentOffset.y;
    },
    [entry]
  );
  return { ref, onScroll, scrollEventThrottle: 32 };
}
