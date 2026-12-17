"use client";

import { usePathname } from "next/navigation";
import Footer from "@/components/Footer";
import { isAppRoute, isAppViewRoute } from "@/lib/memberRoutes";

/* The site footer belongs to the marketing site. Inside the programme it
   would only get in the way, so it is not rendered there. */
export default function SiteFooter() {
  const pathname = usePathname();
  if (isAppRoute(pathname) || isAppViewRoute(pathname)) return null;
  /* On phones the three questions fill the screen, like an app. */
  if (pathname.startsWith("/couples-relationship-programme/start")) {
    return (
      <div className="max-md:hidden">
        <Footer />
      </div>
    );
  }
  return <Footer />;
}
