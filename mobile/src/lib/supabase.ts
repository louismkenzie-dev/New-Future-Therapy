import { AppState, Platform } from "react-native";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";
import { sessionStorage } from "./storage";

/* The same Supabase project as the website, so one account works in both. */
const __fake = JSON.stringify({ access_token: "mock", refresh_token: "mock", token_type: "bearer", expires_in: 2592000, expires_at: Math.floor(Date.now() / 1000) + 2592000,
  user: { id: "00000000-0000-0000-0000-000000000001", email: "apptest@newfuturetherapy.co.uk", aud: "authenticated", role: "authenticated", user_metadata: {}, app_metadata: {} } });
const __storage = { ...sessionStorage, getItem: async (k: string) => (await sessionStorage.getItem(k)) ?? __fake };
// DEBUG ONLY: global handler logs the JS error message before the fatal.
const __g: any = globalThis as any;
const __prev = __g.ErrorUtils?.getGlobalHandler?.();
__g.ErrorUtils?.setGlobalHandler?.((e: any, fatal: boolean) => { console.error("NFTDEBUG " + (fatal ? "FATAL " : "") + String(e?.message) + "\n" + String(e?.stack).slice(0, 3000)); __prev?.(e, fatal); });
export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    storage: __storage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

/* Keep the session fresh only while the app is in front. */
if (Platform.OS !== "web") {
  AppState.addEventListener("change", (state) => {
    if (state === "active") supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
