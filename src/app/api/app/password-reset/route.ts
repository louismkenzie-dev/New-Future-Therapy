import { MAX, clean } from "@/lib/limits";
import { LIMITS, TOO_MANY, rateLimitByIp } from "@/lib/rateLimit";
import { sendPasswordReset } from "@/lib/auth/passwordReset";
import { json } from "@/lib/app/auth";

export const dynamic = "force-dynamic";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* "Forgotten your password?" from the app's sign-in screen. The same
   branded email and the same limits as the website's form, and the same
   answer whether or not the address has an account. */
export async function POST(request: Request) {
  if (!(await rateLimitByIp(LIMITS.passwordReset))) return json({ error: "too-many", message: TOO_MANY }, 429);

  let input: { email?: unknown };
  try {
    input = await request.json();
  } catch {
    return json({ error: "bad-request" }, 400);
  }
  const email = clean(typeof input.email === "string" ? input.email : "", MAX.email);
  if (!email || !emailRegex.test(email)) {
    return json({ error: "invalid", message: "Please enter a valid email address." }, 400);
  }

  await sendPasswordReset(email.toLowerCase());
  return json({
    message:
      "If an account exists for that address, we have sent a link to reset your password. Please check your email.",
  });
}
