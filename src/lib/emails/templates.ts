import { emailLayout, escapeHtml, p, panel, signOff, steps, strong, textEmail } from "./layout";

/* Every account email the site sends, in one place so they read as a set.
   Each returns { subject, html, text }. Names and anything else a person
   typed are escaped here. Copy rules: British English, "we" to "you", no
   contractions, constant reassurance, no gendered assumptions. */

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

const first = (name: string) => name.trim().split(/\s+/)[0] || "there";

/* ---- 1. Team invitation (Laura, Esther and anyone else on the team) -- */

export function teamInviteEmail(o: {
  site: string;
  name: string;
  email: string;
  invitedBy: string;
  url: string;
  days: number;
}): RenderedEmail {
  const name = escapeHtml(first(o.name));
  const by = escapeHtml(o.invitedBy);
  const email = escapeHtml(o.email);
  return {
    subject: "Your NewFuture Therapy team account is ready",
    html: emailLayout({
      site: o.site,
      preheader: `${by} has set up a team account for you. Choose your password to get started.`,
      eyebrow: "Team Area",
      heading: `Welcome to the team, ${name}`,
      bodyHtml:
        p(`Hello ${name},`) +
        p(
          `${by} has set up your own NewFuture Therapy team account. It replaces the shared team password, so from now on you will sign in as yourself and everything you do in the team area is yours.`
        ) +
        steps([
          `Choose your password using the button below. It only takes a moment.`,
          `From then on, sign in at ${strong("newfuturetherapy.co.uk/login")} with ${strong(email)}.`,
          `We recognise your team account and take you straight to the team area: enquiries, members, the course editor and more.`,
        ]),
      button: { label: "Set Up My Account", url: o.url },
      afterButtonHtml: `This link is personal to you, works once and expires in ${o.days} days.`,
      reason: `You are receiving this because ${by} added ${email} to the NewFuture Therapy team. If you were not expecting it, you can ignore this email and nothing will change.`,
    }),
    text: textEmail([
      `Hello ${first(o.name)},`,
      `${o.invitedBy} has set up your own NewFuture Therapy team account. It replaces the shared team password, so from now on you will sign in as yourself.`,
      `Choose your password here (the link works once and expires in ${o.days} days):\n${o.url}`,
      `From then on, sign in at newfuturetherapy.co.uk/login with ${o.email}. We will take you straight to the team area.`,
      `If you were not expecting this, you can ignore this email and nothing will change.`,
    ]),
  };
}

/* ---- 2. Member invitation (complimentary course place) ------------- */

export function memberInviteEmail(o: {
  site: string;
  name: string;
  url: string;
  days: number;
  existing: boolean;
  partnerName?: string;
}): RenderedEmail {
  const name = escapeHtml(first(o.name));
  const partner = o.partnerName ? escapeHtml(first(o.partnerName)) : null;
  const intro = partner
    ? `We have set aside a complimentary place on ${strong("Growing Together")}, our online programme for couples, for you and ${partner}. Your two accounts are already linked, so you can each work privately and choose what to share.`
    : `We have set aside a complimentary place for you on ${strong("Growing Together")}, our online programme for couples.`;
  const how = o.existing
    ? "You already have an account with us, so access has simply been added to it. Sign in as usual, or use the button below if you would like to choose a new password."
    : "Choose a password using the button below and you will go straight in.";
  return {
    subject: "Your place on Growing Together",
    html: emailLayout({
      site: o.site,
      preheader: "A complimentary place on Growing Together has been set aside for you.",
      eyebrow: "Growing Together",
      heading: `Welcome, ${name}`,
      bodyHtml:
        p(`Hello ${name},`) +
        p(intro) +
        p(how) +
        panel(
          "There is no rush and no pressure. Go at the pace that feels right, pause whenever you need to, and come back as often as you like.",
          "At your own pace"
        ),
      closingHtml: signOff(),
      button: { label: o.existing ? "Sign In" : "Choose My Password", url: o.url },
      afterButtonHtml: o.existing ? undefined : `This link works once and expires in ${o.days} days.`,
      reason: "You are receiving this because Laura or Esther invited you to Growing Together.",
    }),
    text: textEmail([
      `Hello ${first(o.name)},`,
      intro.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&"),
      how,
      `${o.existing ? "Sign in" : "Choose your password"}: ${o.url}`,
      `There is no rush and no pressure. Go at the pace that feels right.`,
      `With warm wishes,\nLaura & Esther`,
    ]),
  };
}

/* ---- 3. Password reset ---------------------------------------------- */

export function passwordResetEmail(o: { site: string; url: string; minutes: number }): RenderedEmail {
  return {
    subject: "Reset your NewFuture Therapy password",
    html: emailLayout({
      site: o.site,
      preheader: "Use this link to choose a new password. If you did not ask for it, you can ignore this email.",
      eyebrow: "Your Account",
      heading: "Choose a new password",
      bodyHtml:
        p("Hello,") +
        p(
          "We received a request to reset the password for your NewFuture Therapy account. Use the button below to choose a new one. You will be signed in straight afterwards."
        ) +
        panel(
          "If you did not ask for this, you do not need to do anything. Your password stays the same and nobody can change it without this email.",
          "Not you?"
        ),
      button: { label: "Choose a New Password", url: o.url },
      afterButtonHtml: `For your security this link works once and expires in ${o.minutes} minutes.`,
      reason: "You are receiving this because someone asked to reset the password for this email address.",
    }),
    text: textEmail([
      "Hello,",
      "We received a request to reset the password for your NewFuture Therapy account. Choose a new one here:",
      `${o.url}\n(The link works once and expires in ${o.minutes} minutes.)`,
      "If you did not ask for this, you do not need to do anything. Your password stays the same.",
    ]),
  };
}

/* ---- 4. Password changed notice ------------------------------------- */

export function passwordChangedEmail(o: { site: string; when: string; team?: boolean }): RenderedEmail {
  const resetUrl = `${o.site.replace(/\/$/, "")}/forgot-password`;
  return {
    subject: "Your password has been changed",
    html: emailLayout({
      site: o.site,
      preheader: "A quick note to confirm your password was changed.",
      eyebrow: o.team ? "Team Area" : "Your Account",
      heading: "Your password has been changed",
      bodyHtml:
        p("Hello,") +
        p(`This is a quick note to confirm that the password for your NewFuture Therapy ${o.team ? "team " : ""}account was changed on ${strong(escapeHtml(o.when))}.`) +
        p("If this was you, there is nothing more to do.") +
        panel(
          `If you did not change it, please reset your password straight away using the button below, then reply to this email so we can help.`,
          "Not you?"
        ),
      button: { label: "Reset My Password", url: resetUrl },
      reason: "We send this whenever an account password changes, to keep your account safe.",
    }),
    text: textEmail([
      "Hello,",
      `The password for your NewFuture Therapy ${o.team ? "team " : ""}account was changed on ${o.when}.`,
      "If this was you, there is nothing more to do.",
      `If you did not change it, please reset your password straight away at ${resetUrl}, then reply to this email so we can help.`,
    ]),
  };
}

/* ---- 5. Confirm email address (sign-up) ----------------------------- */

export function confirmEmailEmail(o: { site: string; url: string; name?: string }): RenderedEmail {
  const name = o.name ? escapeHtml(first(o.name)) : null;
  return {
    subject: "Please confirm your email address",
    html: emailLayout({
      site: o.site,
      preheader: "One last step to finish creating your NewFuture Therapy account.",
      eyebrow: "Your Account",
      heading: name ? `Welcome, ${name}` : "Welcome",
      bodyHtml:
        p("Thank you for creating a NewFuture Therapy account. There is just one last step: please confirm this is your email address.") +
        p("Once confirmed, you will be taken straight to your course area."),
      button: { label: "Confirm My Email", url: o.url },
      afterButtonHtml: "This link expires in 24 hours.",
      reason: "You are receiving this because this address was used to create an account. If that was not you, you can ignore this email.",
    }),
    text: textEmail([
      name ? `Welcome, ${first(o.name!)}.` : "Welcome.",
      "Thank you for creating a NewFuture Therapy account. Please confirm your email address here:",
      o.url,
      "If that was not you, you can ignore this email.",
    ]),
  };
}

/* ---- 6. Team sign-in from a new device (security notice) ------------ */

export function teamSignInEmail(o: { site: string; name: string; when: string; device: string }): RenderedEmail {
  const name = escapeHtml(first(o.name));
  return {
    subject: "New sign-in to the team area",
    html: emailLayout({
      site: o.site,
      preheader: "Your team account was just used to sign in.",
      eyebrow: "Team Area",
      heading: "A new sign-in to your account",
      bodyHtml:
        p(`Hello ${name},`) +
        p("Your team account was just used to sign in to the NewFuture Therapy team area. Because the team area holds client enquiries, we let you know every time.") +
        panel(`${strong(escapeHtml(o.when))}<br />${escapeHtml(o.device)}`, "Sign-in details") +
        p("If this was you, there is nothing more to do. If it was not, please reset your password straight away."),
      button: { label: "Reset My Password", url: `${o.site.replace(/\/$/, "")}/forgot-password` },
      reason: "We send this for every team sign-in, to keep client information safe.",
    }),
    text: textEmail([
      `Hello ${first(o.name)},`,
      `Your team account was just used to sign in to the NewFuture Therapy team area.\n${o.when}\n${o.device}`,
      `If this was not you, please reset your password straight away at ${o.site.replace(/\/$/, "")}/forgot-password.`,
    ]),
  };
}

/* ---- 7. Feature Drop (a new update posted in the team area) -------- */

export function featureDropEmail(o: {
  site: string;
  name: string;
  postedBy: string;
  title: string;
  summary: string;
  liveOn: string;
  url: string;
}): RenderedEmail {
  const name = escapeHtml(first(o.name));
  const by = escapeHtml(first(o.postedBy));
  return {
    subject: `New in the team area: ${o.title}`,
    html: emailLayout({
      site: o.site,
      preheader: o.summary.slice(0, 140),
      eyebrow: "Feature Drop",
      heading: escapeHtml(o.title),
      bodyHtml:
        p(`Hello ${name},`) +
        p(escapeHtml(o.summary)) +
        panel(`Live since ${strong(escapeHtml(o.liveOn))}, posted by ${by}.`, "What is new") +
        p("The full write-up, with screenshots, is in the Feature Drop section of the team area, so you can come back to it whenever you need."),
      button: { label: "Read the Update", url: o.url },
      reason: "We email the team each time a new update is posted to Feature Drop.",
    }),
    text: textEmail([
      `Hello ${first(o.name)},`,
      `New in the team area: ${o.title}`,
      o.summary,
      `Live since ${o.liveOn}, posted by ${first(o.postedBy)}.`,
      `Read the full update: ${o.url}`,
    ]),
  };
}

/* Example data for previews (the team area's email gallery and the
   generated Supabase templates). */
export function sampleEmails(site: string): { id: string; name: string; when: string; email: RenderedEmail }[] {
  const link = `${site}/team-invite/EXAMPLE`;
  return [
    {
      id: "team-invite",
      name: "Team invitation",
      when: "Sent when someone on the team adds a new team member (Laura, Esther).",
      email: teamInviteEmail({ site, name: "Laura", email: "laura@newfuturetherapy.co.uk", invitedBy: "Louis", url: link, days: 7 }),
    },
    {
      id: "member-invite",
      name: "Course invitation",
      when: "Sent from the Members page when the team gives someone a complimentary place.",
      email: memberInviteEmail({ site, name: "Sam", url: `${site}/welcome/EXAMPLE`, days: 14, existing: false, partnerName: "Alex" }),
    },
    {
      id: "password-reset",
      name: "Password reset",
      when: "Sent when anyone (member or team) asks to reset their password.",
      email: passwordResetEmail({ site, url: `${site}/auth/confirm?token_hash=EXAMPLE&type=recovery`, minutes: 60 }),
    },
    {
      id: "password-changed",
      name: "Password changed",
      when: "Sent after any password change, as a safety check.",
      email: passwordChangedEmail({ site, when: "1 December 2026 at 17:40" }),
    },
    {
      id: "confirm-email",
      name: "Confirm email address",
      when: "Sent when someone creates an account themselves, once public sign-ups open.",
      email: confirmEmailEmail({ site, url: `${site}/auth/confirm?token_hash=EXAMPLE&type=signup`, name: "Sam" }),
    },
    {
      id: "team-sign-in",
      name: "Team sign-in notice",
      when: "Sent to a team member each time their account signs in to the team area.",
      email: teamSignInEmail({ site, name: "Esther", when: "1 December 2026 at 17:40", device: "Safari on iPhone" }),
    },
    {
      id: "feature-drop",
      name: "Feature Drop",
      when: "Sent to the rest of the team when someone posts a new update in Feature Drop.",
      email: featureDropEmail({
        site,
        name: "Esther",
        postedBy: "Louis",
        title: "Hint Boxes in the Course Editor",
        summary: "You can now add hint boxes and statement boxes to any lesson yourself, straight from the course editor.",
        liveOn: "17 December 2026",
        url: `${site}/admin/updates/EXAMPLE`,
      }),
    },
  ];
}
