"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { headers } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase";
import { sendEmailTo } from "@/lib/email";
import { passwordChangedEmail, passwordResetEmail, teamSignInEmail } from "@/lib/emails/templates";
import { isActiveTeamUser } from "@/lib/teamAuth";
import { SIGNUPS_OPEN } from "@/lib/launch";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth/session";
import { siteUrl } from "@/lib/siteUrl";
import { safeNext as safeRedirect } from "@/lib/safeRedirect";
import { LIMITS, TOO_MANY, rateLimit, rateLimitByIp, clientIp } from "@/lib/rateLimit";
import { MAX, clean } from "@/lib/limits";

export interface AuthFormState {
  status: "idle" | "success" | "error";
  message?: string;
}

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* next must stay on-site — never redirect a member to an external URL. */
function safeNext(raw: string | undefined, fallback: string): string {
  return safeRedirect(raw, fallback);
}

export async function signUp(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  if (!SIGNUPS_OPEN) {
    return {
      status: "error",
      message:
        "Sign-ups are not open yet. If you already have an account, please sign in.",
    };
  }
  if (!(await rateLimitByIp(LIMITS.signup))) return { status: "error", message: TOO_MANY };
  const name = clean(formData.get("name"), MAX.name);
  const email = clean(formData.get("email"), MAX.email);
  const password = (formData.get("password")?.toString() ?? "").slice(0, MAX.password);
  const pronouns = clean(formData.get("pronouns"), MAX.pronouns);
  const next = safeNext(formData.get("next")?.toString(), "/learn");

  if (!name || !email || !password) {
    return { status: "error", message: "Please fill in all required fields." };
  }
  if (!emailRegex.test(email)) {
    return { status: "error", message: "Please enter a valid email address." };
  }
  if (password.length < 8) {
    return {
      status: "error",
      message: "Please choose a password of at least eight characters.",
    };
  }

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: name, pronouns },
      emailRedirectTo: `${siteUrl()}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) {
    if (error.code === "user_already_exists") {
      return {
        status: "error",
        message:
          "An account with that email address already exists. Please sign in instead.",
      };
    }
    console.error("Sign-up failed:", error);
    return {
      status: "error",
      message: "Something went wrong creating your account. Please try again.",
    };
  }

  // Email confirmation disabled in Supabase → session is live immediately.
  if (data.session) redirect(next);

  return {
    status: "success",
    message:
      "Welcome. We have sent a confirmation link to your email address — please open it to finish creating your account.",
  };
}

export async function signIn(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const email = clean(formData.get("email"), MAX.email).toLowerCase();
  const password = (formData.get("password")?.toString() ?? "").slice(0, MAX.password);
  // No explicit destination: send each person to their own home (team
  // area or course), decided below once we know who they are.
  const rawNext = formData.get("next")?.toString();
  const next = rawNext ? safeNext(rawNext, "") : "";

  if (!email || !password) {
    return { status: "error", message: "Please enter your email and password." };
  }

  // Brute-force protection: per address and per account.
  const [ipOk, emailOk] = await Promise.all([
    rateLimit(LIMITS.memberLogin, await clientIp()),
    rateLimit(LIMITS.memberLoginEmail, email),
  ]);
  if (!ipOk || !emailOk) return { status: "error", message: TOO_MANY };

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !data.user) {
    return {
      status: "error",
      message:
        "We could not sign you in with those details. Please check them and try again.",
    };
  }

  redirect(await homeFor(data.user.id, next, true));
}

/* Where a person lands after signing in or resetting their password.
   Team members go to the team area unless they were heading somewhere
   specific; everyone else goes to the course, and is never sent into the
   team area (it would only bounce them). */
async function homeFor(userId: string, next: string, notify: boolean): Promise<string> {
  const team = await isActiveTeamUser(userId);
  if (team) {
    if (notify) {
      const agent = (await headers()).get("user-agent") ?? "";
      after(() => notifyTeamSignIn(team.email, team.name, agent));
    }
    return next || "/admin";
  }
  if (!next || next.startsWith("/admin")) return "/learn";
  return next;
}

function describeDevice(agent: string): string {
  const browser = /Edg\//.test(agent)
    ? "Edge"
    : /Firefox\//.test(agent)
      ? "Firefox"
      : /Chrome\//.test(agent)
        ? "Chrome"
        : /Safari\//.test(agent)
          ? "Safari"
          : "A web browser";
  const os = /iPhone/.test(agent)
    ? "iPhone"
    : /iPad/.test(agent)
      ? "iPad"
      : /Android/.test(agent)
        ? "Android"
        : /Mac OS X/.test(agent)
          ? "Mac"
          : /Windows/.test(agent)
            ? "Windows"
            : /Linux/.test(agent)
              ? "Linux"
              : "an unknown device";
  return `${browser} on ${os}`;
}

function ukTime(date = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Europe/London",
  }).format(date).replace(", ", " at ");
}

async function notifyTeamSignIn(email: string, name: string, agent: string): Promise<void> {
  await sendEmailTo(email, teamSignInEmail({ site: siteUrl(), name, when: ukTime(), device: describeDevice(agent) }));
}

export async function signOut(): Promise<void> {
  const supabase = await createServerSupabase();
  await supabase.auth.signOut();
  redirect("/");
}

export async function requestPasswordReset(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  if (!(await rateLimitByIp(LIMITS.passwordReset))) return { status: "error", message: TOO_MANY };
  const email = clean(formData.get("email"), MAX.email);

  if (!email || !emailRegex.test(email)) {
    return { status: "error", message: "Please enter a valid email address." };
  }

  await sendPasswordReset(email.toLowerCase());

  // Always succeed so the form cannot be used to discover accounts.
  return {
    status: "success",
    message:
      "If an account exists for that address, we have sent a link to reset your password. Please check your email.",
  };
}

/* Our own branded reset email: generate the recovery link server-side and
   send it through Resend. If email sending is not set up (or fails), fall
   back to Supabase's own mailer so a reset is never lost. */
async function sendPasswordReset(email: string): Promise<void> {
  try {
    const { data, error } = await supabaseAdmin().auth.admin.generateLink({ type: "recovery", email });
    const tokenHash = data?.properties?.hashed_token;
    if (error || !tokenHash) return; // no such account: say nothing either way
    const url = `${siteUrl()}/auth/confirm?token_hash=${encodeURIComponent(tokenHash)}&type=recovery&next=${encodeURIComponent("/reset-password")}`;
    if (await sendEmailTo(email, passwordResetEmail({ site: siteUrl(), url, minutes: 60 }))) return;
  } catch (err) {
    console.error("Branded password reset failed:", err);
  }
  const supabase = await createServerSupabase();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl()}/auth/confirm?next=${encodeURIComponent("/reset-password")}`,
  });
}

export async function updatePassword(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const password = (formData.get("password")?.toString() ?? "").slice(0, MAX.password);

  if (password.length < 8) {
    return {
      status: "error",
      message: "Please choose a password of at least eight characters.",
    };
  }

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      status: "error",
      message:
        "Your reset link has expired. Please request a new one from the sign-in page.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    console.error("Password update failed:", error);
    return {
      status: "error",
      message: "Something went wrong updating your password. Please try again.",
    };
  }

  const destination = await homeFor(user.id, "", false);
  if (user.email) {
    const to = user.email;
    const team = destination === "/admin";
    after(() => sendEmailTo(to, passwordChangedEmail({ site: siteUrl(), when: ukTime(), team })));
  }
  redirect(destination);
}

export async function updateProfile(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const user = await requireUser("/account");
  const name = clean(formData.get("name"), MAX.name);
  const pronouns = clean(formData.get("pronouns"), MAX.pronouns);

  if (!name) {
    return { status: "error", message: "Please enter your name." };
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: name, pronouns: pronouns || null })
    .eq("id", user.id);

  if (error) {
    console.error("Profile update failed:", error);
    return {
      status: "error",
      message: "Something went wrong saving your details. Please try again.",
    };
  }

  return { status: "success", message: "Your details have been saved." };
}
