import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

/* Where the sign-in session is kept. On a phone that is the Keychain, via
   SecureStore. A Supabase session is larger than SecureStore likes in one
   value, so it is stored in numbered pieces. On the web (used only for
   development previews) it falls back to the browser's own storage. */

const PIECE = 1800;

const web = {
  getItem: async (key: string) =>
    typeof localStorage === "undefined" ? null : localStorage.getItem(key),
  setItem: async (key: string, value: string) => {
    if (typeof localStorage !== "undefined") localStorage.setItem(key, value);
  },
  removeItem: async (key: string) => {
    if (typeof localStorage !== "undefined") localStorage.removeItem(key);
  },
};

const safe = (key: string) => key.replace(/[^A-Za-z0-9._-]/g, "_");

const native = {
  async getItem(key: string) {
    const k = safe(key);
    const count = Number(await SecureStore.getItemAsync(`${k}.n`));
    if (!count) return null;
    const pieces = await Promise.all(
      Array.from({ length: count }, (_, i) => SecureStore.getItemAsync(`${k}.${i}`))
    );
    return pieces.some((p) => p == null) ? null : pieces.join("");
  },
  async setItem(key: string, value: string) {
    const k = safe(key);
    const previous = Number(await SecureStore.getItemAsync(`${k}.n`)) || 0;
    const count = Math.ceil(value.length / PIECE);
    for (let i = 0; i < count; i++) {
      await SecureStore.setItemAsync(`${k}.${i}`, value.slice(i * PIECE, (i + 1) * PIECE));
    }
    await SecureStore.setItemAsync(`${k}.n`, String(count));
    for (let i = count; i < previous; i++) await SecureStore.deleteItemAsync(`${k}.${i}`);
  },
  async removeItem(key: string) {
    const k = safe(key);
    const count = Number(await SecureStore.getItemAsync(`${k}.n`)) || 0;
    for (let i = 0; i < count; i++) await SecureStore.deleteItemAsync(`${k}.${i}`);
    await SecureStore.deleteItemAsync(`${k}.n`);
  },
};

export const sessionStorage = Platform.OS === "web" ? web : native;
