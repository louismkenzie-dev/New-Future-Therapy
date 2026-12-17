import { after } from "next/server";
import { saveSubmission } from "@/lib/submissions";
import { sendEnquiryAlert } from "@/lib/alerts";
import { LIMITS, TOO_MANY, rateLimit } from "@/lib/rateLimit";
import { MAX, clean } from "@/lib/limits";
import { getAppMember, json, UNAUTHORISED } from "@/lib/app/auth";

export const dynamic = "force-dynamic";

/* Contact us, from the iOS app. The same enquiry store and team alert as
   the website's contact form (src/app/actions/contact.ts), so a message
   from the app lands in the same admin inbox. The member is signed in, so
   their name and email come with it; pronouns stay optional free text. */

export async function POST(request: Request) {
  const member = await getAppMember(request);
  if (!member) return UNAUTHORISED();

  let input: Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return json({ error: "bad-request" }, 400);
  }
  const fail = (message: string, status = 400) => json({ error: "invalid", message }, status);
  const text = (value: unknown, max: number) => clean(typeof value === "string" ? value : "", max);

  const name = text(input.name, MAX.name) || member.displayName;
  const pronouns = text(input.pronouns, MAX.pronouns);
  const message = text(input.message, MAX.message);
  if (!message) return fail("Please write your message.");
  /* UK GDPR: explicit consent is the lawful basis promised in the privacy
     policy, the same as the website form. */
  if (input.consent !== true) {
    return fail("Please tick the consent box so we have your permission to process your message.");
  }
  if (!(await rateLimit(LIMITS.contact, member.id))) return fail(TOO_MANY, 429);

  try {
    await saveSubmission({
      name,
      email: member.email,
      phone: "",
      pronouns,
      referral: "",
      message: `[Sent from the iOS app]\n\n${message}`,
    });
    after(() => sendEnquiryAlert(name).catch((err) => console.error("Enquiry alert failed:", err)));
  } catch (error) {
    console.error("App contact message failed:", error);
    return fail("Something went wrong sending your message. Please try again.", 500);
  }

  return json({ message: "Thank you for getting in touch. We will reply by email within two working days." });
}
