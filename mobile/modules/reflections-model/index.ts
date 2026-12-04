import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";

/* JavaScript side of the ReflectionsModel native module (ios/). On Android,
   the web, Expo Go and iPhones without iOS 26 the native module is missing
   or reports itself unavailable, and the app falls back gracefully. */

export type ModelAvailability =
  | "available"
  | "deviceNotEligible"
  | "appleIntelligenceNotEnabled"
  | "modelNotReady"
  | "unavailable"
  | "unsupportedOS";

/** Stable codes thrown by respond() and startSession(). */
export type ModelErrorCode =
  | "ERR_MODEL_UNAVAILABLE"
  | "ERR_GUARDRAIL"
  | "ERR_CONTEXT_FULL"
  | "ERR_LANGUAGE"
  | "ERR_BUSY"
  | "ERR_NO_SESSION"
  | "ERR_GENERATION";

interface ReflectionsModelNative {
  getAvailability(): ModelAvailability;
  startSession(id: string, instructions: string): Promise<void>;
  respond(id: string, prompt: string, temperature: number, maximumTokens: number): Promise<string>;
  endSession(id: string): Promise<void>;
  endAllSessions(): Promise<void>;
}

const native =
  Platform.OS === "ios" ? requireOptionalNativeModule<ReflectionsModelNative>("ReflectionsModel") : null;

export function getAvailability(): ModelAvailability {
  try {
    return native ? native.getAvailability() : "unsupportedOS";
  } catch {
    return "unavailable";
  }
}

export function startSession(id: string, instructions: string): Promise<void> {
  if (!native) return Promise.reject(Object.assign(new Error("Unavailable"), { code: "ERR_MODEL_UNAVAILABLE" }));
  return native.startSession(id, instructions);
}

export function respond(id: string, prompt: string, temperature: number, maximumTokens: number): Promise<string> {
  if (!native) return Promise.reject(Object.assign(new Error("Unavailable"), { code: "ERR_MODEL_UNAVAILABLE" }));
  return native.respond(id, prompt, temperature, maximumTokens);
}

export async function endSession(id: string): Promise<void> {
  await native?.endSession(id);
}

export async function endAllSessions(): Promise<void> {
  await native?.endAllSessions();
}

export function errorCode(error: unknown): ModelErrorCode | null {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" ? (code as ModelErrorCode) : null;
}
