# New Future Therapy: iOS app

The Couples Relationship Programme as a phone app. Built with Expo
(React Native) and Expo Router. It lives beside the website so the two
share one set of course content types and one Supabase project.

## How it fits together

- **Accounts.** The app signs in to the same Supabase project as the
  website, so one email and password works in both. The session is kept in
  the phone's Keychain (`src/lib/storage.ts`).
- **Programme, access and progress.** The app never reads course tables
  directly. It calls three website endpoints with the member's access
  token (`Authorization: Bearer ...`):
  - `GET /api/app/home`: who is signed in, what they can open, modules
    and progress
  - `GET /api/app/lessons/[lessonId]`: one lesson, with its videos signed
    and ready to play
  - `POST /api/app/progress`: mark a lesson complete, or save a video's place

  These live in `src/app/api/app/` in the repository root and apply the
  same checks as the website's lesson pages (signed in, access, agreement
  accepted, module bought). The response types are in
  `src/lib/app/types.ts` and are imported by the app, so they cannot drift.
- **No buying in the app.** By decision (4 December 2026) the app is sign-in
  only: no prices, no buy buttons and no links to checkout, anywhere. This
  is what Apple's rules require of an app that does not use in-app
  purchase. Do not add any without checking first.

## Design

`src/theme.ts` holds the design tokens and mirrors the website's. The hard
rules in the root `AGENTS.md` apply here too: cream pages, one green
family, Cormorant Garamond headings, DM Sans body, pill buttons, lucide
icons only, no emoji, "slow exhale" motion that respects reduced motion,
touch targets of at least 44px and body text of at least 16px.

## Running it

```bash
cd mobile
npm install
npx expo start          # then press i for the iOS simulator (on a Mac)
npx tsc --noEmit        # typecheck
```

To point the app somewhere other than production, set
`EXPO_PUBLIC_SITE_URL`, `EXPO_PUBLIC_SUPABASE_URL` and
`EXPO_PUBLIC_SUPABASE_KEY` (see `src/lib/config.ts`).

Builds for a simulator, TestFlight and the App Store use EAS
(`eas.json`). That needs an Expo account (`eas init` once, to link the
project) and an Apple Developer account.

## The Participation Agreement

Read and accepted in the app (`src/app/agreement.tsx`). The wording and
the record of acceptance both come from the website (`/api/app/agreement`),
so a change to the agreement there reaches the app without a new build.

## Exercises, account and password

Written reflections, the quiz, check-ins, worksheets, paired reflections
and worksheet files are all native (`src/components/exercises/`). They save
through `/api/app/exercises`, which applies the website's own rules and
data layer, so answers move freely between the app and the website.

Your Details, Your Partner (invite, accept, unlink) and Change Your
Password are in the app too, through `/api/app/account`. "Forgotten Your
Password?" sends the reset email from the app (`/api/app/password-reset`);
the link in that email still opens the website to choose the new password.

## Not in the app yet

Contact Us, the Privacy Policy and the Terms open the website inside the
app. The website's "Shared With Me" list and Learning Path have no screen
here yet (a partner's shared answers appear inside paired reflections).

## Reflections, on the phone

The Reflect tab is NewFuture Reflections running on Apple's on-device
model (Apple Intelligence, through the Foundation Models framework). What
people write there never leaves the iPhone: no server, no storage, and the
conversation is cleared when they start again or close the app. This is
different from Reflections on the website, which runs on Claude and keeps
encrypted transcripts.

- `modules/reflections-model/` is a local Expo module (Swift) that checks
  availability and holds model sessions. Expo autolinks it from `modules/`.
  It needs a development or EAS build (not Expo Go), Xcode 26 or later to
  build, and iOS 26 on an Apple Intelligence iPhone to run. The app still
  installs on older iPhones: the framework is weak-linked.
- `src/lib/reflections/instructions.ts` is a shorter version of the
  website's Reflections prompt, sized for the model's 4,096-token context.
- `src/lib/reflections/safety.ts` holds the safety rules: fixed crisis
  phrases checked before the model sees a message, an on-device classifier
  on every message, and a check on every reply (no helpline numbers,
  labels, taking sides or dependence). Helplines appear only on the fixed
  support card (`src/components/reflections/SupportCard.tsx`), copied from
  the website's crisis screen; keep the two in step.
- Phones without Apple Intelligence get an explanation (and how to switch
  it on, where that is the reason) plus private written prompts.
- "Reflect on This Lesson" at the end of every lesson opens the tab with
  that lesson's summary and its own journal and worksheet prompts.

## Not in the app yet

Written reflections, worksheets, paired reflections, check-ins and
downloads open the same lesson on the website inside the app.

## Engagement features (December 2026)

- **Reminders** (`src/lib/reminders.ts`): local notifications on the
  phone, a weekly nudge towards the next lesson and an optional evening
  check-in. Chosen in Account > Reminders and Sharing.
- **Partner nudges**: push notifications sent by the website
  (`src/lib/app/push.ts` in the repository root) through Expo's push
  service when a partner shares, finishes a module, responds, or asks for
  a pause. The phone registers its token at `/api/app/devices`
  (`src/lib/push.ts`). Notifications never contain anything anyone wrote.
  The build needs an Apple push key on EAS (`eas credentials`).
- **Together tab** (`/api/app/together`): weeks of practice (never a
  streak to lose), milestones, check-ins over time, and what a partner has
  shared, with the website's four gentle responses.
- **Conversation cards and the calm-down tool** (`/api/app/companion`):
  the words live in `src/lib/content/app/companion.ts` in the repository
  root, so they change without a new app build.
- **Offline lessons** (`src/lib/offline.ts`, `/api/app/lessons/[id]/offline`):
  720p MP4 copies made by Mux on first request, saved inside the app,
  removed on sign-out or when access ends.
- **Widget** (`src/widgets/NextStep.tsx`, `expo-widgets`): the next
  lesson or a conversation card (never from Sex and Intimacy). The widget
  body runs in its own small runtime: no hooks, no outside variables.
