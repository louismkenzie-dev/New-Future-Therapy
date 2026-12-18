import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import AnimateProvider from "@/components/AnimateProvider";
import SiteFooter from "@/components/SiteFooter";
import SmoothScroll from "@/components/SmoothScroll";
import IntroScreen from "@/components/IntroScreen";
import ScrollProgress from "@/components/ScrollProgress";
import CookieBanner from "@/components/CookieBanner";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://newfuturetherapy.co.uk";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "NewFuture Therapy | Counselling & couples therapy in Wakefield & online",
    template: "%s | NewFuture Therapy",
  },
  description:
    "Compassionate, inclusive counselling and couples therapy for adults of all ages (18+). Esther and Laura are BACP-accredited therapists specialising in relationships, anxiety, trauma, self-esteem and more. LGBTQIA+ affirming. Wakefield & online.",
  applicationName: "NewFuture Therapy",
  authors: [{ name: "NewFuture Therapy" }],
  creator: "NewFuture Therapy",
  publisher: "NewFuture Therapy",
  keywords: [
    "therapy Wakefield",
    "counselling Wakefield",
    "couples therapy",
    "online therapy",
    "relationship counselling",
    "anxiety therapy",
    "trauma therapy",
    "BACP therapist",
    "LGBTQIA+ affirming therapy",
    "psychotherapy",
  ],
  category: "Health",
  openGraph: {
    type: "website",
    siteName: "NewFuture Therapy",
    title: "NewFuture Therapy | Counselling & couples therapy in Wakefield & online",
    description:
      "Compassionate, inclusive counselling and couples therapy for adults of all ages. BACP-accredited, LGBTQIA+ affirming. Wakefield & online.",
    locale: "en_GB",
  },
  twitter: {
    card: "summary_large_image",
    title: "NewFuture Therapy | Counselling & couples therapy in Wakefield & online",
    description:
      "Compassionate, inclusive counselling and couples therapy. BACP-accredited, LGBTQIA+ affirming. Wakefield & online.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#F5F3EF",
  /* Edge to edge on phones with a notch; the member tab bar pads for it. */
  viewportFit: "cover",
  /* When the keyboard opens, shrink the layout rather than covering it. */
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-GB" className={`${cormorant.variable} ${dmSans.variable} h-full`}>
      <body className="min-h-full flex flex-col">
        <SmoothScroll>
          <AnimateProvider>
          <IntroScreen />
          <ScrollProgress />
          <Header />
          <main className="flex-1">{children}</main>
          <SiteFooter />
          <CookieBanner />
          </AnimateProvider>
        </SmoothScroll>
      </body>
    </html>
  );
}
