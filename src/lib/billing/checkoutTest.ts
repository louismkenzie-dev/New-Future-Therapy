import "server-only";

/* Lets named team members make a real purchase while checkout is still
   closed to the public (NEXT_PUBLIC_SIGNUPS_OPEN not true), so payments,
   the webhook and module unlocking can be tested end to end before launch.

   Set CHECKOUT_TEST_EMAILS in Vercel to a comma-separated list of sign-in
   emails. Empty or missing means nobody: this is the default, and removing
   the variable switches the test route off again. */
export function isCheckoutTester(email: string | null | undefined): boolean {
  if (!email) return false;
  const allowed = (process.env.CHECKOUT_TEST_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.trim().toLowerCase());
}
