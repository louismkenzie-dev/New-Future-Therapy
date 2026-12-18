<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# NewFuture Therapy — Design System (HARD RULES)

These rules come from the official NewFuture Therapy design system (Claude Design handoff bundle) and are non-negotiable for all UI work in this repo.

## Brand facts
- Practice location is **Wakefield & online** — never Leicester (Leicester appears only in the founders' biography: "born and raised in Leicester").
- Esther = therapist in the **green blouse** photos; Laura = **white top** (founder-unconfirmed; if corrected, swap everywhere).
- Logo is the `<Logo />` component ([src/components/Logo.tsx](src/components/Logo.tsx)): line-veined leaf glyph + stacked "NewFuture / THERAPY" wordmark. `onDark` variant for footer/dark bands. Never plain-text the brand name in chrome.

## Color (tokens in src/app/globals.css @theme)
- Pages are warm cream `#F5F3EF` — **never pure white or black** page backgrounds.
- One green family only: sage-pale `#EBF2EC` (tinted bands), sage-light `#C4D9C6` (accents on dark), sage `#6B8C6F` (decorative accents, secondary CTAs), sage-dark `#3A5A40` (primary buttons, quote bands, **all eyebrow/label text on light backgrounds** — plain sage fails WCAG AA contrast for small text; sage-light stays for eyebrows on dark bands).
- Text: charcoal `#2D2926` headings, muted `#5C5651` body. Footer background is charcoal.
- Error red only in form validation.

## Type
- Cormorant Garamond for ALL headings — large sizes at weight 300 (light); italic for pull quotes. DM Sans for everything else.
- Scale: hero 72px, page titles 60px, sections 48px, card titles 20px medium. Body 16px/1.65; long-form prose 18px/1.9.

## Layout & components
- Pages are stacks of full-width bands alternating cream → sage-pale → sage-dark/charcoal, 96px vertical padding, content max-w-6xl, prose max-w-3xl.
- Pages open with a centered sage-pale header band: eyebrow → serif title → optional lede.
- Buttons: always pill (`rounded-full`), 14px DM Sans; most CTAs carry trailing lucide `arrow-right`.
- Corners: cards 16px, panels 12px, inputs 8px, buttons/tags pill. **Nothing square.**
- Borders: 1px grey-light `#E4E0DB` does most separation; hover shifts to sage-light. Shadows barely-there (`shadow-sm`; `shadow-lg` only on hero photo). No inner shadows.
- Cards: white on cream/pale, 16px radius, 1px border, `shadow-sm`, 24–32px padding. Tinted variant: sage-pale with 50%-alpha sage-light border. Area cards open with a 32×2px sage dash.
- Hover: color shifts, gentle lift (`hover:-translate-y-2 hover:shadow-xl`, 500ms) on cards. No press/scale-down effects.
- Motion (UPDATED June 2026 — client requested immersive Apple-like experience, superseding the original "no animations" rule): the motion language is **"slow exhale"** — nothing bounces, everything breathes. Lenis smooth scrolling site-wide; scroll-triggered reveals (fade + 32px rise, 0.9s, ease `[0.22,1,0.36,1]`) via `Reveal`/`StaggerGroup` in `src/components/motion/`; scroll-linked parallax and word-by-word quote illumination on Home; intro screen (leaf draw, once per session); R3F 3D sage orbs behind the hero (desktop only); floating leaf ambience. ALL motion must respect `prefers-reduced-motion` (globals.css kills everything; SmoothScroll/Hero3D/IntroScreen self-disable). Never use spring bounce, elastic easing, spin, or entrance zooms.
- Blur/transparency: the sticky header after scroll (cream 95% + blur); soft blurred sage blobs as parallax decoration.
- Forms: uppercase 12px tracked labels, white fields, grey-light border → sage on focus, sage asterisks for required.

## Imagery
- Real photos live in `public/photos/` — warm natural light, candid (never posed studio). Crop `object-fit: cover`, faces in upper third.
- `PhotoPlaceholder` (sage gradient + ellipses) is the fallback for empty slots; pass `src` for real photos.
- Decoration: large soft ellipses + line-veined leaf SVG at 10–30% opacity behind heroes/CTA bands. No patterns, textures, or hard gradients.

## Iconography
- **lucide only** (lucide-react) — 24×24, 2px stroke, `currentColor`. Used sparingly. **No icon fonts, no emoji ever, no unicode-as-icon.**

## Inclusivity (HARD RULES — founder priority)
- The practice serves adults of **all ages, 18 to 70 and beyond** — copy must never skew young or old; life-stage examples should span the full range (early adulthood through retirement).
- **LGBTQIA+** is the standard terminology (never the shorter "LGBTQ+"). The site offers affirming therapy — copy frames this as active affirmation, never tolerance or accommodation.
- Never make gendered assumptions in any copy: no "husband/wife" defaults, no gendered pronouns for hypothetical clients, all relationship structures (monogamous, non-monogamous, polyamorous) named equally.
- The contact form has an optional free-text Pronouns field — never replace it with a dropdown, and never make it required.
- Accessibility is age inclusivity: all text must meet WCAG AA contrast (≥4.5:1 small text); interactive targets ≥44px; body copy ≥16px; reduced-motion always honoured.
- Inclusion is expressed through words and structure, not flags or rainbow colours (single green family is a hard visual rule).
- Key inclusion surfaces: "Everyone is welcome here" band on Home; "Our commitment to inclusivity" on Our approach; "Everyone is welcome" item on Contact.

## Copy
- First-person plural "we" to "you". Warm, professional, British English ("specialising", "non-judgemental").
- **No contractions in body copy** ("You do not need a diagnosis"). Constant reassurance ("no pressure", "free 15-minute initial consultation").
- **Sentence case everywhere** (UPDATED 18 Dec 2026, Louis): headings, buttons, links, nav, labels and page titles capitalise only the first word and proper nouns ("Book a free consultation", "Our approach"). Proper nouns keep their capitals: NewFuture Therapy, NewFuture Wellbeing, Growing Together, Couples Relationship Programme, Couples Participation Agreement, Wakefield, BACP, LGBTQIA+, people, places, and official qualification titles. Feature names keep only their first capital, even mid-sentence ("Our journey", "Questions for you", "Questions together", "Take a closer look", "Be curious"). "Module 2" / "Part 1" keep the capital. UPPERCASE only for tracked eyebrows (via CSS). Course titles from the editor are converted at display time by `src/lib/app/sentenceCase.ts` (rollback: `APP_ORIGINAL_TITLE_CASE=1`).
- Key phrases: "growth begins with understanding", "compassion, curiosity and connection", "Wakefield & online", "Registered with BACP".
