"use server";

import { after } from "next/server";
import { getUser } from "@/lib/auth/session";
import { getEntitlement } from "@/lib/dal/entitlement";
import { moduleLabel } from "@/lib/content/courses";
import { loadCourse } from "@/lib/content/courses/live";
import { growingTogether } from "@/lib/content/courses/growing-together";
import { brandedEmail, sendToOwners } from "@/lib/email";
import { EMAIL_PATTERN } from "@/lib/memberAccounts";
import { LIMITS, TOO_MANY, rateLimit, rateLimitByIp } from "@/lib/rateLimit";
import { MAX, clean } from "@/lib/limits";
import { siteUrl } from "@/lib/siteUrl";
import { readAnswers } from "@/lib/feedback/questions";
import { saveGeneralFeedback, saveTesterFeedback } from "@/lib/feedback/store";

export interface FeedbackFormState {
  status: "idle" | "success" | "error";
  message?: string;
}

const FAILED: FeedbackFormState = {
  status: "error",
  message: "Something went wrong sending your feedback. Your answers are still here, so please try again in a moment.",
};

/* The email only says that feedback has arrived. The answers can be
   personal, so they stay in the team area. */
function alertTeam(what: string): void {
  const url = `${siteUrl()}/admin/testers`;
  after(() =>
    sendToOwners({
      subject: "New feedback has arrived",
      html: brandedEmail({
        heading: "New feedback has arrived",
        bodyHtml: `<p style="margin:0 0 14px;">${what} Sign in to the team area to read it.</p>`,
        button: { label: "Read the feedback", url },
      }),
      text: `${what} Sign in to the team area to read it: ${url}`,
    }).catch((error) => console.error("Feedback email failed:", error))
  );
}

/* The site form in the footer: open to everyone. */
export async function submitGeneralFeedback(
  _prev: FeedbackFormState,
  formData: FormData
): Promise<FeedbackFormState> {
  if (clean(formData.get("website"), MAX.shortText)) return { status: "success" };
  if (!(await rateLimitByIp(LIMITS.siteFeedback))) return { status: "error", message: TOO_MANY };

  const { answers, missing } = readAnswers("general", (id, max) => clean(formData.get(id), max), []);
  if (missing) return { status: "error", message: `Please answer “${missing.label}”` };

  const name = clean(formData.get("name"), MAX.name);
  const email = clean(formData.get("email"), MAX.email).toLowerCase();
  if (email && !EMAIL_PATTERN.test(email)) {
    return { status: "error", message: "Please check your email address, or leave it empty." };
  }
  if (name && !email) {
    return { status: "error", message: "Please add your email address if you would like a reply, or leave your name empty." };
  }

  try {
    await saveGeneralFeedback({ answers, name, email });
  } catch (error) {
    console.error("Site feedback save failed:", error);
    return FAILED;
  }
  alertTeam(email ? "Someone has sent feedback about the website and would like a reply." : "Someone has sent feedback about the website.");
  return {
    status: "success",
    message: email
      ? "Your feedback has been sent. We will reply to you by email."
      : "Your feedback has been sent. It helps us make the website better for everyone.",
  };
}

/* The module check-in and the final form: signed-in testers only. */
export async function submitTesterFeedback(
  _prev: FeedbackFormState,
  formData: FormData
): Promise<FeedbackFormState> {
  const user = await getUser();
  if (!user) {
    return { status: "error", message: "You have been signed out. Please sign in again in another tab, then send your feedback here." };
  }
  const entitlement = await getEntitlement(user.id, user.profile.complimentaryAccess);
  if (entitlement.source !== "complimentary") {
    return { status: "error", message: "This form is for people testing the programme." };
  }
  if (!(await rateLimit(LIMITS.testerFeedback, user.id))) return { status: "error", message: TOO_MANY };

  const course = await loadCourse(growingTogether.id);
  if (!course) return FAILED;
  const moduleId = clean(formData.get("moduleId"), MAX.shortText);
  const courseModule = moduleId ? course.modules.find((m) => m.id === moduleId) : undefined;
  if (moduleId && !courseModule) return FAILED;
  const form = courseModule ? "module" : "final";

  const { answers } = readAnswers(
    form,
    (id, max) => clean(formData.get(id), max),
    course.modules.map((m) => `${moduleLabel(m)}: ${m.title}`)
  );
  // The progress answer is filled in for them, so it does not count alone.
  if (!Object.keys(answers).some((id) => id !== "progress")) {
    return { status: "error", message: "Please answer at least one question before sending." };
  }
  if (formData.get("consent")?.toString() !== "on") {
    return { status: "error", message: "Please tick the box to agree to us keeping your answers." };
  }

  let isNew: boolean;
  try {
    isNew = await saveTesterFeedback({
      form,
      userId: user.id,
      moduleId: courseModule?.id ?? null,
      name: user.profile.displayName,
      email: user.email,
      answers,
      mayQuote: form === "final" && formData.get("may-quote")?.toString() === "on",
    });
  } catch (error) {
    console.error("Tester feedback save failed:", error);
    return FAILED;
  }
  if (isNew) {
    alertTeam(courseModule ? `A tester has sent a check-in for ${moduleLabel(courseModule)}.` : "A tester has sent their final feedback.");
  }
  return {
    status: "success",
    message: "Your feedback has been sent. You can come back and change your answers at any time.",
  };
}
