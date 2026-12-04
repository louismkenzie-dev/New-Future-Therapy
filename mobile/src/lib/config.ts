/* Where the app finds the website and the shared Supabase project. Both
   Supabase values are public by design (the same ones the website sends to
   every browser); access is enforced by row level security and by the
   website's own checks, never by keeping these secret. Override any of
   them with EXPO_PUBLIC_* variables, for example to point a development
   build at a local server. */

export const SITE_URL = (
  process.env.EXPO_PUBLIC_SITE_URL ?? "https://www.newfuturetherapy.co.uk"
).replace(/\/$/, "");

export const SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL ?? "https://fuhayhiuowrmzopqcjdj.supabase.co";

export const SUPABASE_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_KEY ?? "sb_publishable_fkM1cDSSKP2txRW7u0sExg_clWP-F8Y";
