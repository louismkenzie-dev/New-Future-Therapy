import { ArrowRight, Smartphone } from "lucide-react";

/* Our Journey on the website: NewFuture Reflections runs only in the app
   (Apple's on-device model), so the page invites members to use it there.
   Louis chose app-only on 8 Dec 2026. The "Get the App" button appears only
   once NEXT_PUBLIC_IOS_APP_URL holds the App Store address. */

const APP_URL = process.env.NEXT_PUBLIC_IOS_APP_URL ?? "";

export function AppButton({ small = false }: { small?: boolean }) {
  if (!APP_URL) return null;
  return (
    <a
      href={APP_URL}
      className={`inline-flex items-center justify-center gap-2 min-h-[44px] font-body text-sm rounded-full transition-colors duration-200 shrink-0 ${
        small
          ? "text-sage-dark px-4 hover:bg-white"
          : "bg-sage-dark text-cream px-6 py-3 hover:bg-charcoal"
      }`}
    >
      Get the App
      <ArrowRight size={15} />
    </a>
  );
}

export default function JourneyAppInvite() {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-5 bg-sage-pale border border-sage-light/50 rounded-2xl p-6 md:p-7">
      <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-white text-sage-dark shrink-0">
        <Smartphone size={22} />
      </span>
      <div className="flex-1">
        <h2 className="font-body text-xl font-medium text-charcoal mb-1">Reflect on Your Entries in the App</h2>
        <p className="font-body text-base text-muted leading-relaxed">
          In the New Future Therapy app, tap Reflect on any entry and NewFuture Reflections asks gentle questions to
          help you say more. It runs privately on your iPhone, so nothing you say to it is sent to us or anyone else.
          Sign in to the app with the same email and password you use here, and your entries will be waiting.
        </p>
      </div>
      <AppButton />
    </div>
  );
}
