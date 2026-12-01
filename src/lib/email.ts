import "server-only";
import { supabaseAdmin } from "@/lib/supabase";
import { siteUrl } from "@/lib/siteUrl";
import { emailLayout, escapeHtml } from "@/lib/emails/layout";

/* General-purpose branded email via Resend's REST API, sharing the enquiry
   alerts' configuration (RESEND_API_KEY / site_settings.resend_api_key).

   Owner notifications (tester sign-ups, feedback) go to
   site_settings.feedback_alert_emails if set, otherwise to the same
   addresses as enquiry alerts. Missing configuration disables sending
   silently: an email must never block or break the page that sent it. */

interface MailConfig {
  apiKey: string;
  from: string;
  ownerEmails: string[];
  replyTo: string | null;
}

async function loadConfig(): Promise<MailConfig | null> {
  const keys = [
    "resend_api_key",
    "enquiry_alert_emails",
    "enquiry_alert_from",
    "feedback_alert_emails",
    "feedback_reply_to",
  ];
  const settings = new Map<string, string>();
  try {
    const { data } = await supabaseAdmin().from("site_settings").select("key, value").in("key", keys);
    for (const row of (data ?? []) as { key: string; value: string }[]) settings.set(row.key, row.value);
  } catch (error) {
    console.error("Email settings unavailable:", error);
  }

  const apiKey = process.env.RESEND_API_KEY || settings.get("resend_api_key") || "";
  if (!apiKey) return null;
  const owners =
    settings.get("feedback_alert_emails") ||
    process.env.ENQUIRY_ALERT_EMAIL ||
    settings.get("enquiry_alert_emails") ||
    "";
  return {
    apiKey,
    from:
      process.env.ENQUIRY_ALERT_FROM ||
      settings.get("enquiry_alert_from") ||
      "NewFuture Therapy <alerts@newfuturetherapy.co.uk>",
    ownerEmails: owners
      .split(",")
      .map((a) => a.trim())
      .filter(Boolean),
    replyTo: settings.get("feedback_reply_to") || null,
  };
}

export { escapeHtml };

/* The shared branded layout (src/lib/emails/layout.ts) for one-off emails
   such as tester and feedback notices. `bodyHtml` must already be escaped.
   Account emails (invites, password emails) live in src/lib/emails/templates.ts. */
export function brandedEmail({
  heading,
  bodyHtml,
  button,
  eyebrow,
}: {
  heading: string;
  bodyHtml: string;
  button?: { label: string; url: string };
  eyebrow?: string;
}): string {
  return emailLayout({
    site: siteUrl(),
    preheader: bodyHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 140),
    eyebrow,
    heading: escapeHtml(heading),
    bodyHtml,
    button,
  });
}

interface Message {
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

async function send(config: MailConfig, to: string[], message: Message): Promise<boolean> {
  if (to.length === 0) return false;
  try {
    const replyTo = message.replyTo ?? config.replyTo;
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(10_000),
      headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: config.from,
        to,
        subject: message.subject,
        html: message.html,
        text: message.text,
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
    });
    if (!response.ok) {
      console.error("Email failed:", response.status, await response.text());
      return false;
    }
    return true;
  } catch (error) {
    console.error("Email failed:", error);
    return false;
  }
}

/** Send to one person (a tester, a partner, a team member). True when
    the email was accepted for delivery; false when sending is not set up
    or failed, so callers can fall back. */
export async function sendEmailTo(to: string, message: Message): Promise<boolean> {
  const config = await loadConfig();
  return config ? send(config, [to], message) : false;
}

/** Send to Laura and Esther. */
export async function sendToOwners(message: Message): Promise<void> {
  const config = await loadConfig();
  if (config) await send(config, config.ownerEmails, message);
}
