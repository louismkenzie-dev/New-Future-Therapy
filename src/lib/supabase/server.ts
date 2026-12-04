import "server-only";
import { cookies } from "next/headers";
import { AsyncLocalStorage } from "node:async_hooks";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

/* The iOS app has no cookies: it sends the member's access token instead,
   and its endpoints build a client from that token. Running the data layer
   inside runAsMember() makes createServerSupabase() hand back that client,
   so every query still runs as the member, under the same row level
   security, with no second copy of the data layer. */
const memberClient = new AsyncLocalStorage<SupabaseClient>();

export function runAsMember<T>(client: SupabaseClient, fn: () => Promise<T>): Promise<T> {
  return memberClient.run(client, fn);
}

/* User-scoped, RLS-enforced Supabase client for server components, server
   actions and route handlers. The user's auth cookie travels with every
   query, so Postgres row level security is the access boundary. */
export async function createServerSupabase(): Promise<SupabaseClient> {
  const scoped = memberClient.getStore();
  if (scoped) return scoped;

  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component, where cookies cannot be set.
            // Session refresh is handled by proxy.ts, so this is safe to ignore.
          }
        },
      },
    }
  );
}
