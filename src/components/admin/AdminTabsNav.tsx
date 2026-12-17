"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Inbox, Users, TrendingUp, Palette, Library, BookOpen, FlaskConical, Handshake, ShieldCheck, Sparkles } from "lucide-react";

/* The team area's section tabs. Rendered through AdminTabs (a server
   component) so the Feature Drop tab can show how many updates are new. */

const tabs = [
  { href: "/admin", label: "Enquiries", icon: Inbox, exact: true },
  { href: "/admin/updates", label: "Feature Drop", icon: Sparkles },
  { href: "/admin/resources", label: "Resources", icon: Library },
  { href: "/admin/course", label: "Course", icon: BookOpen },
  { href: "/admin/members", label: "Members", icon: Users },
  { href: "/admin/testers", label: "Testers", icon: FlaskConical },
  { href: "/admin/referrals", label: "Referrals", icon: Handshake },
  { href: "/admin/revenue", label: "Revenue", icon: TrendingUp },
  { href: "/admin/brand", label: "Brand", icon: Palette },
  { href: "/admin/team", label: "Team", icon: ShieldCheck },
];

export default function AdminTabsNav({ badges = {} }: { badges?: Record<string, number> }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin sections" className="mb-10 overflow-x-auto">
      <div className="inline-flex rounded-full border border-grey-light bg-white p-1">
        {tabs.map(({ href, label, icon: Icon, exact }) => {
          const active = exact
            ? pathname === href
            : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={`inline-flex shrink-0 items-center gap-2 font-body text-sm px-5 py-2.5 rounded-full whitespace-nowrap transition-colors duration-300 ${
                active
                  ? "bg-sage-dark text-cream"
                  : "text-muted hover:text-charcoal"
              }`}
            >
              <Icon size={15} />
              {label}
              {badges[href] ? (
                <span
                  className={`inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full font-body text-xs font-medium ${
                    active ? "bg-cream text-sage-dark" : "bg-sage-dark text-cream"
                  }`}
                >
                  {badges[href]}
                  <span className="sr-only"> new</span>
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
