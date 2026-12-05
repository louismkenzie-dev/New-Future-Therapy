import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

/* Small choices kept on this phone only (reminder times, the widget's
   card, the push token to forget on sign-out). Nothing anyone wrote. */

export async function readPref<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw =
      Platform.OS === "web"
        ? typeof localStorage === "undefined"
          ? null
          : localStorage.getItem(key)
        : await SecureStore.getItemAsync(key);
    return raw ? ({ ...fallback, ...JSON.parse(raw) } as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function writePref(key: string, value: unknown): Promise<void> {
  const raw = JSON.stringify(value);
  if (Platform.OS === "web") {
    if (typeof localStorage !== "undefined") localStorage.setItem(key, raw);
    return;
  }
  await SecureStore.setItemAsync(key, raw);
}

export async function removePref(key: string): Promise<void> {
  if (Platform.OS === "web") {
    if (typeof localStorage !== "undefined") localStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}
