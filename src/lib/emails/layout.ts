/* The NewFuture Therapy email layout, shared by every email the site sends
   (team and member invitations, password emails, tester and partner
   emails) and by the Supabase dashboard templates generated from it.

   Email clients ignore most modern CSS, so this is table-based with inline
   styles only. Brand mapping (see AGENTS.md):
   - cream #F5F3EF page, white 16px-radius card, 1px #E4E0DB border
   - Cormorant Garamond headings (Apple Mail and iOS load it; everyone else
     falls back to Georgia), DM Sans body falling back to Arial
   - sage-dark #3A5A40 pill button and eyebrows; charcoal #2D2926 headings;
     muted #5C5651 body copy at 16px / 1.65
   - logo as a PNG on a cream ground (SVG is blocked by Gmail and Outlook)
   No emoji or unicode icons. Every value passed in must already be
   escaped: use escapeHtml() for anything a person typed. */

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const SERIF = "'Cormorant Garamond',Georgia,'Times New Roman',serif";
const SANS = "'DM Sans',Arial,Helvetica,sans-serif";

export const C = {
  cream: "#F5F3EF",
  white: "#FFFFFF",
  sagePale: "#EBF2EC",
  sageLight: "#C4D9C6",
  sage: "#6B8C6F",
  sageDark: "#3A5A40",
  charcoal: "#2D2926",
  muted: "#5C5651",
  greyLight: "#E4E0DB",
  footer: "#6F6964", // AA on cream for 12px text
};

/* ---- Building blocks for bodies ------------------------------------ */

export function p(html: string): string {
  return `<p style="margin:0 0 18px;font-family:${SANS};font-size:16px;line-height:1.65;color:${C.muted};">${html}</p>`;
}

export function strong(text: string): string {
  return `<strong style="color:${C.charcoal};font-weight:600;">${text}</strong>`;
}

export function link(label: string, url: string): string {
  return `<a href="${escapeHtml(url)}" style="color:${C.sageDark};text-decoration:underline;">${label}</a>`;
}

/* A tinted sage-pale panel: expiry notes, what happens next, details. */
export function panel(html: string, title?: string): string {
  const heading = title
    ? `<p style="margin:0 0 6px;font-family:${SANS};font-size:11px;letter-spacing:2.5px;text-transform:uppercase;color:${C.sageDark};font-weight:600;">${title}</p>`
    : "";
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 22px;"><tr><td style="background-color:${C.sagePale};border:1px solid #DCE8DE;border-radius:12px;padding:18px 22px;">${heading}<div style="font-family:${SANS};font-size:14px;line-height:1.6;color:${C.muted};">${html}</div></td></tr></table>`;
}

/* Labelled rows, as on the purchase confirmation. */
export function details(rows: { label: string; value: string }[]): string {
  const cells = rows
    .map(
      (r) =>
        `<tr><td style="padding:12px 0;border-bottom:1px solid ${C.greyLight};"><p style="margin:0 0 3px;font-family:${SANS};font-size:11px;letter-spacing:2.5px;text-transform:uppercase;color:${C.sageDark};">${r.label}</p><p style="margin:0;font-family:${SANS};font-size:16px;line-height:1.5;color:${C.charcoal};">${r.value}</p></td></tr>`
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 22px;">${cells}</table>`;
}

/* Numbered steps, for "what happens next". */
export function steps(items: string[]): string {
  const rows = items
    .map(
      (item, i) =>
        `<tr><td width="40" valign="top" style="padding:0 0 14px;"><div style="width:28px;height:28px;line-height:28px;border-radius:999px;background-color:${C.sagePale};border:1px solid ${C.sageLight};text-align:center;font-family:${SANS};font-size:13px;color:${C.sageDark};font-weight:600;">${i + 1}</div></td><td valign="top" style="padding:4px 0 14px;font-family:${SANS};font-size:15px;line-height:1.6;color:${C.muted};">${item}</td></tr>`
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 12px;">${rows}</table>`;
}

export function signOff(from = "Laura &amp; Esther"): string {
  return `<p style="margin:26px 0 0;font-family:${SANS};font-size:16px;line-height:1.65;color:${C.muted};">With warm wishes,</p><p style="margin:2px 0 0;font-family:${SERIF};font-style:italic;font-size:22px;line-height:1.3;color:${C.charcoal};">${from}</p>`;
}

/* ---- The page ------------------------------------------------------- */

export interface LayoutOptions {
  /** Absolute site origin, used for the logo and footer links. */
  site: string;
  /** Shown in the inbox list beside the subject; never shown in the email. */
  preheader: string;
  /** Small tracked label above the heading, e.g. "Team Area". */
  eyebrow?: string;
  heading: string;
  /** Already-escaped HTML, built from the blocks above. */
  bodyHtml: string;
  button?: { label: string; url: string };
  /** Already-escaped HTML shown under the button (expiry, fallback link). */
  afterButtonHtml?: string;
  /** Already-escaped HTML after the button, such as a sign-off. */
  closingHtml?: string;
  /** Why the person is receiving this, shown small in the footer. */
  reason?: string;
}

export function emailLayout(o: LayoutOptions): string {
  const site = o.site.replace(/\/$/, "");
  const eyebrow = o.eyebrow
    ? `<p style="margin:0 0 14px;text-align:center;font-family:${SANS};font-size:11px;letter-spacing:3px;text-transform:uppercase;color:${C.sageDark};font-weight:600;">${o.eyebrow}</p>`
    : "";
  const button = o.button
    ? `<tr><td align="center" style="padding:6px 44px 6px;">
        <!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" href="${escapeHtml(o.button.url)}" style="height:50px;v-text-anchor:middle;width:260px;" arcsize="50%" stroke="f" fillcolor="${C.sageDark}"><center style="color:${C.cream};font-family:Arial,sans-serif;font-size:15px;">${escapeHtml(o.button.label)}</center></v:roundrect><![endif]-->
        <!--[if !mso]><!-- --><a href="${escapeHtml(o.button.url)}" style="display:inline-block;background-color:${C.sageDark};color:${C.cream};font-family:${SANS};font-size:15px;font-weight:500;letter-spacing:0.2px;text-decoration:none;padding:15px 36px;border-radius:999px;">${escapeHtml(o.button.label)}</a><!--<![endif]-->
      </td></tr>
      <tr><td style="padding:14px 44px 0;text-align:center;font-family:${SANS};font-size:13px;line-height:1.6;color:${C.footer};">${
        o.afterButtonHtml ?? ""
      }<p style="margin:${o.afterButtonHtml ? "10px" : "0"} 0 0;font-family:${SANS};font-size:12px;line-height:1.6;color:${C.footer};">If the button does not work, copy this link into your browser:<br /><a href="${escapeHtml(o.button.url)}" style="color:${C.sageDark};text-decoration:underline;word-break:break-all;">${escapeHtml(o.button.url)}</a></p></td></tr>`
    : "";

  return `<!DOCTYPE html>
<html lang="en-GB" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="light only" />
<meta name="supported-color-schemes" content="light only" />
<title>${escapeHtml(o.heading.replace(/&amp;/g, "&"))}</title>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,400&amp;family=DM+Sans:wght@400;500;600&amp;display=swap" rel="stylesheet" />
<style>
  body { margin:0; padding:0; -webkit-text-size-adjust:100%; }
  a { color:${C.sageDark}; }
  @media (max-width: 600px) {
    .nf-card td.nf-pad { padding-left:24px !important; padding-right:24px !important; }
    .nf-h1 { font-size:30px !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background-color:${C.cream};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${C.cream};">${o.preheader}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${C.cream};">
    <tr><td align="center" style="padding:36px 16px 40px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;">
        <tr><td align="center" style="padding:0 0 26px;">
          <a href="${site}" style="text-decoration:none;"><img src="${site}/email/logo.png" width="170" height="50" alt="NewFuture Therapy" style="display:block;border:0;outline:none;width:170px;height:50px;font-family:${SERIF};font-size:22px;color:${C.sageDark};" /></a>
        </td></tr>
        <tr><td>
          <table role="presentation" class="nf-card" width="100%" cellpadding="0" cellspacing="0" style="background-color:${C.white};border:1px solid ${C.greyLight};border-radius:16px;overflow:hidden;border-collapse:separate;">
            <tr><td height="6" style="height:6px;line-height:6px;font-size:0;background-color:${C.sageDark};border-radius:16px 16px 0 0;">&nbsp;</td></tr>
            <tr><td class="nf-pad" style="padding:42px 44px 8px;">
              ${eyebrow}
              <h1 class="nf-h1" style="margin:0 0 14px;text-align:center;font-family:${SERIF};font-weight:300;font-size:36px;line-height:1.15;color:${C.charcoal};">${o.heading}</h1>
              <p style="margin:0 auto 30px;width:32px;border-top:2px solid ${C.sage};font-size:0;line-height:0;">&nbsp;</p>
              ${o.bodyHtml}
            </td></tr>
            ${button}
            ${o.closingHtml ? `<tr><td class="nf-pad" style="padding:8px 44px 0;">${o.closingHtml}</td></tr>` : ""}
            <tr><td style="padding:0 0 38px;font-size:0;line-height:0;">&nbsp;</td></tr>
          </table>
        </td></tr>
        <tr><td align="center" style="padding:30px 24px 0;">
          <img src="${site}/email/leaf.png" width="18" height="25" alt="" style="display:block;border:0;width:18px;height:25px;margin:0 auto 12px;" />
          <p style="margin:0 0 6px;font-family:${SANS};font-size:12px;line-height:1.6;color:${C.footer};">NewFuture Therapy &middot; Wakefield &amp; Online &middot; Registered with BACP</p>
          <p style="margin:0 0 6px;font-family:${SERIF};font-style:italic;font-size:15px;line-height:1.5;color:${C.muted};">Growth begins with understanding.</p>
          ${
            o.reason
              ? `<p style="margin:10px 0 0;font-family:${SANS};font-size:11px;line-height:1.6;color:${C.footer};">${o.reason}</p>`
              : ""
          }
          <p style="margin:10px 0 0;font-family:${SANS};font-size:11px;line-height:1.6;color:${C.footer};"><a href="${site}" style="color:${C.footer};text-decoration:underline;">newfuturetherapy.co.uk</a> &middot; <a href="${site}/privacy-policy" style="color:${C.footer};text-decoration:underline;">Privacy</a></p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

/* Plain-text twin: every email goes out with both parts. */
export function textEmail(parts: (string | false | undefined | null)[]): string {
  return [...parts.filter(Boolean), "NewFuture Therapy · Wakefield & Online · Registered with BACP"].join("\n\n");
}
