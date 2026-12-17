"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/* Keeps links on the app's in-app browser pages inside those pages. The
   policy pages link to each other and to the website (Contact, the home
   page). Links between the policies go to their app versions; any other
   link on our own site does nothing, because from the app the way to reach
   us is the Contact us screen in the app. Outside links (the ICO) open as
   normal. */

const SAME_PAGE: Record<string, string> = {
  "/privacy-policy": "/app-view/privacy-policy",
  "/terms": "/app-view/terms",
  "/cookie-policy": "/app-view/cookie-policy",
};

const OUR_HOSTS = ["newfuturetherapy.co.uk", "www.newfuturetherapy.co.uk"];

export default function AppViewLinks() {
  const router = useRouter();

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const anchor = (event.target as Element | null)?.closest?.("a");
      if (!anchor || !anchor.href) return;
      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      const ours = url.origin === window.location.origin || OUR_HOSTS.includes(url.hostname);
      if (!ours) return;
      if (url.pathname.startsWith("/app-view")) return;
      event.preventDefault();
      event.stopPropagation();
      const target = SAME_PAGE[url.pathname];
      if (target) router.push(`${target}${url.hash}`);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return null;
}
