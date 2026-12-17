import { createClient } from "@supabase/supabase-js";
import { SIGNUPS_OPEN } from "@/lib/launch";
import { LIMITS, TOO_MANY, rateLimitByIp } from "@/lib/rateLimit";
import { MAX, clean } from "@/lib/limits";
import { siteUrl } from "@/lib/siteUrl";
import { json } from "@/lib/app/auth";

export const dynamic = "force-dynamic";

/* Create an account from the iOS app. The same rules as the website's
   sign-up (src/app/actions/auth.ts): the same launch switch
   (NEXT_PUBLIC_SIGNUPS_OPEN), rate limit, fields and Supabase sign-up.
   Nothing is sold here: a new account can sign in, and its programme
   appears once it has one. Account deletion is in the app too
   (/api/app/account/delete), as Apple requires once accounts can be made
   in the app.

   GET says whether sign-ups are open, so the app only offers "Create an
   account" when they are. */

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function GET() {
  return json({ open: SIGNUPS_OPEN });
}

export async function POST(request: Request) {
  const fail = (message: string, status = 400) => json({ error: "invalid", message }, status);
  if (!SIGNUPS_OPEN) {
    return fail("New accounts are not open yet. If you already have an account, please sign in.", 403);
  }

  let input: Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return json({ error: "bad-request" }, 400);
  }
  const text = (value: unknown, max: number) => clean(typeof value === "string" ? value : "", max);
  const name = text(input.name, MAX.name);
  const email = text(input.email, MAX.email).toLowerCase();
  const pronouns = text(input.pronouns, MAX.pronouns);
  const password = (typeof input.password === "string" ? input.password : "").slice(0, MAX.password);

  if (!name || !email || !password) return fail("Please fill in all required fields.");
  if (!emailRegex.test(email)) return fail("Please enter a valid email address.");
  if (password.length < 8) return fail("Please choose a password of at least eight characters.");
  if (input.adult !== true) return fail("Please confirm that you are 18 or over.");
  if (!(await rateLimitByIp(LIMITS.signup))) return fail(TOO_MANY, 429);

  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: name, pronouns },
      emailRedirectTo: `${siteUrl()}/auth/confirm?next=${encodeURIComponent("/app-view/confirmed")}`,
    },
  });

  if (error) {
    if (error.code === "user_already_exists") {
      return fail("An account with that email address already exists. Please sign in instead.", 409);
    }
    console.error("App sign-up failed:", error);
    return fail("Something went wrong creating your account. Please try again.", 500);
  }

  // Email confirmation off in Supabase: the app can sign straight in.
  if (data.session) {
    return json({
      status: "signed-in",
      session: { accessToken: data.session.access_token, refreshToken: data.session.refresh_token },
    });
  }
  return json({
    status: "confirm-email",
    message: `We have sent a link to ${email}. Please open it to confirm your email address, then come back here and sign in.`,
  });
}
