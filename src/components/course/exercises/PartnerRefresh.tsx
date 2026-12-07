"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

/* Partner answers arrive without a manual refresh: while a member is waiting
   for their partner to share, the page quietly checks again every 20
   seconds and whenever the member comes back to the tab. Refreshing keeps
   everything typed on the page. The note stays, as Laura asked, in case a
   browser stops the checks (for example a phone that has been asleep). */

const EVERY_MS = 20_000;

export function usePartnerRefresh(waiting: boolean) {
  const router = useRouter();
  useEffect(() => {
    if (!waiting) return;
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const timer = window.setInterval(refresh, EVERY_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [waiting, router]);
}

export default function RefreshNote({ partnerFirst }: { partnerFirst: string }) {
  return (
    <p className="inline-flex items-start gap-2 font-body text-sm text-muted leading-relaxed mt-4">
      <RefreshCw size={14} className="mt-1 shrink-0 text-sage-dark" aria-hidden="true" />
      <span>
        {partnerFirst}&rsquo;s answers appear here once you have both shared. This page
        checks for them every few seconds, but if they do not appear, refresh your page.
      </span>
    </p>
  );
}
