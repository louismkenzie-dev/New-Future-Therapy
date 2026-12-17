import type { Metadata } from "next";
import AppViewLinks from "@/components/app/AppViewLinks";

/* Pages the iOS app opens in its in-app browser. The site menu, footer and
   cookie banner hide themselves here (see isAppViewRoute), and links that
   would leave these pages are kept inside them, so nothing opened from the
   app leads to buying on the website (App Store guideline 3.1.1). */

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AppViewLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppViewLinks />
      {children}
    </>
  );
}
