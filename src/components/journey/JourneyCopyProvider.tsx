"use client";

import { createContext, useContext, type ReactNode } from "react";
import { JOURNEY_ORIGINAL_COPY, type JourneyCopy } from "@/lib/content/journey";

/* Hands the team's journal wording to the invitation deep inside lesson
   exercises. Without a provider (previews), the original wording shows. */

type NudgeCopy = Pick<JourneyCopy, "nudgeText" | "nudgeButton">;

const JourneyCopyContext = createContext<NudgeCopy>(JOURNEY_ORIGINAL_COPY);

export const useJourneyNudgeCopy = () => useContext(JourneyCopyContext);

export default function JourneyCopyProvider({ copy, children }: { copy: NudgeCopy; children: ReactNode }) {
  return <JourneyCopyContext.Provider value={copy}>{children}</JourneyCopyContext.Provider>;
}
