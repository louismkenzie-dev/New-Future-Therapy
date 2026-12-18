"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { ArrowRight, Menu, X, UserRound } from "lucide-react";
import Logo from "@/components/Logo";
import { useAuthStatus } from "@/components/auth/useAuthStatus";
import { Button } from "@/components/ui/button";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn, EXHALE } from "@/lib/utils";
import { isAppViewRoute } from "@/lib/memberRoutes";

/* The three "who we are" pages sit together under one "About" menu, so the
   bar has room for every link on one line at every laptop width (they used
   to wrap onto two lines: "About / Us", "Book a / Consultation"). */
const aboutLinks = [
  { href: "/about", label: "About us", blurb: "Meet Esther and Laura, our founders" },
  { href: "/our-approach", label: "Our approach", blurb: "How we work, and our commitment to inclusivity" },
  { href: "/how-we-can-help", label: "How we help", blurb: "The areas we can support you with" },
];

const mainLinks = [
  { href: "/articles", label: "Articles" },
  { href: "/resources", label: "Resources" },
  { href: "/contact", label: "Contact" },
];

/* The programme's sales page stays unlinked until launch; set
   NEXT_PUBLIC_COURSE_ENABLED=true to add the "Couples Programme" link. The
   sign-in / "My Programme" link is always shown so existing members (and
   testers) can reach the member area from the site. */
const COURSE_ENABLED = process.env.NEXT_PUBLIC_COURSE_ENABLED === "true";
const programmeLink = { href: "/couples-relationship-programme", label: "Couples programme" };

function isActive(pathname: string, href: string): boolean {
  return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}

/* Desktop link: colour shift on hover, and a sage underline that glides to
   the current page on the slow-exhale ease. */
function NavItemLink({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  return (
    <NavigationMenuItem>
      <NavigationMenuLink asChild active={active}>
        <Link
          href={href}
          aria-current={active ? "page" : undefined}
          className={cn(
            "relative inline-flex items-center min-h-11 px-3 whitespace-nowrap font-body text-sm tracking-wide transition-colors duration-300",
            active ? "text-sage-dark" : "text-muted hover:text-charcoal"
          )}
        >
          {label}
          {active && <ActiveUnderline />}
        </Link>
      </NavigationMenuLink>
    </NavigationMenuItem>
  );
}

function ActiveUnderline() {
  return (
    <motion.span
      layoutId="nav-underline"
      aria-hidden="true"
      className="absolute left-3 right-3 bottom-2 h-px bg-sage-dark"
      transition={{ duration: 0.6, ease: EXHALE }}
    />
  );
}

export default function Header() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const signedIn = useAuthStatus();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const aboutActive = aboutLinks.some((l) => isActive(pathname, l.href));
  const memberHref = signedIn ? "/learn" : "/login";
  const memberLabel = signedIn ? "My programme" : "Sign in";
  const memberActive = isActive(pathname, memberHref);

  // Pages opened from the iOS app carry no site menu (nothing leads to buying).
  if (isAppViewRoute(pathname)) return null;

  return (
    <header
      className={cn(
        "sticky top-0 z-50 transition-[background-color,box-shadow,border-color] duration-500 border-b",
        /* On phones the three questions fill the screen, like an app. */
        pathname.startsWith("/couples-relationship-programme/start") && "max-md:hidden",
        scrolled
          ? "bg-cream/95 backdrop-blur-md shadow-sm border-grey-light"
          : "bg-transparent border-transparent"
      )}
    >
      <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between gap-6">
        <Link href="/" className="shrink-0" aria-label="NewFuture Therapy home">
          <Logo />
        </Link>

        {/* Desktop nav */}
        <NavigationMenu className="hidden lg:flex" aria-label="Main">
          <NavigationMenuList className="gap-0.5 xl:gap-2">
            <NavItemLink href="/" label="Home" active={pathname === "/"} />

            <NavigationMenuItem>
              <NavigationMenuTrigger
                className={cn(
                  "relative min-h-11 px-3 font-body text-sm tracking-wide transition-colors duration-300",
                  aboutActive
                    ? "text-sage-dark"
                    : "text-muted hover:text-charcoal data-[state=open]:text-charcoal"
                )}
              >
                About
                {aboutActive && <ActiveUnderline />}
              </NavigationMenuTrigger>
              <NavigationMenuContent className="left-1/2 -ml-[170px] w-[340px]">
                <ul className="flex flex-col">
                  {aboutLinks.map(({ href, label, blurb }) => {
                    const active = isActive(pathname, href);
                    return (
                      <li key={href}>
                        <NavigationMenuLink asChild active={active}>
                          <Link
                            href={href}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "group/item flex items-start justify-between gap-4 rounded-xl px-4 py-3 transition-colors duration-300",
                              active ? "bg-sage-pale" : "hover:bg-sage-pale focus-visible:bg-sage-pale"
                            )}
                          >
                            <span>
                              <span className="block font-body text-sm font-medium text-charcoal group-hover/item:text-sage-dark transition-colors duration-300">
                                {label}
                              </span>
                              <span className="block font-body text-[13px] leading-snug text-muted mt-0.5">
                                {blurb}
                              </span>
                            </span>
                            <ArrowRight
                              size={16}
                              aria-hidden="true"
                              className="mt-0.5 shrink-0 text-sage-dark opacity-0 -translate-x-1 transition-all duration-500 group-hover/item:opacity-100 group-hover/item:translate-x-0"
                            />
                          </Link>
                        </NavigationMenuLink>
                      </li>
                    );
                  })}
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>

            {mainLinks.map(({ href, label }) => (
              <NavItemLink key={href} href={href} label={label} active={isActive(pathname, href)} />
            ))}

            {COURSE_ENABLED && (
              <NavItemLink
                href={programmeLink.href}
                label={programmeLink.label}
                active={isActive(pathname, programmeLink.href) || isActive(pathname, "/courses")}
              />
            )}
          </NavigationMenuList>
        </NavigationMenu>

        <div className="hidden lg:flex items-center gap-2 shrink-0">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className={cn(
              "transition-[opacity,background-color,color] duration-500",
              signedIn === null && "opacity-0 pointer-events-none",
              memberActive && "bg-sage-pale text-sage-dark"
            )}
          >
            <Link href={memberHref} aria-current={memberActive ? "page" : undefined}>
              <UserRound size={16} aria-hidden="true" />
              {memberLabel}
            </Link>
          </Button>
          <Button asChild size="sm" className="group/cta px-5">
            <Link href="/contact">
              Book a consultation
              <ArrowRight
                size={16}
                aria-hidden="true"
                className="transition-transform duration-500 group-hover/cta:translate-x-0.5"
              />
            </Link>
          </Button>
        </div>

        {/* Phones and tablets: a side sheet that can be swiped closed. */}
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden -mr-2 text-charcoal"
              aria-label="Open menu"
            >
              <Menu size={24} aria-hidden="true" />
            </Button>
          </SheetTrigger>
          <SheetContent aria-describedby={undefined}>
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-grey-light">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <SheetDescription className="sr-only">Pages on the NewFuture Therapy website</SheetDescription>
              <Logo scale={0.85} />
              <SheetClose asChild>
                <Button variant="ghost" size="icon" className="-mr-2 text-charcoal" aria-label="Close menu">
                  <X size={24} aria-hidden="true" />
                </Button>
              </SheetClose>
            </div>

            <nav aria-label="Main" className="flex-1 px-4 py-4">
              <MobileLink href="/" label="Home" active={pathname === "/"} />
              <p className="px-3 pt-5 pb-1 font-body text-xs uppercase tracking-[0.2em] text-sage-dark">
                About
              </p>
              {aboutLinks.map(({ href, label }) => (
                <MobileLink key={href} href={href} label={label} active={isActive(pathname, href)} />
              ))}
              <div className="my-3 h-px bg-grey-light mx-3" />
              {mainLinks.map(({ href, label }) => (
                <MobileLink key={href} href={href} label={label} active={isActive(pathname, href)} />
              ))}
              {COURSE_ENABLED && (
                <MobileLink
                  href={programmeLink.href}
                  label={programmeLink.label}
                  active={isActive(pathname, programmeLink.href) || isActive(pathname, "/courses")}
                />
              )}
            </nav>

            <div className="px-6 pt-4 pb-8 pb-safe flex flex-col gap-3 border-t border-grey-light">
              <Button asChild variant="outline" size="lg" className="w-full">
                <Link href={memberHref}>
                  <UserRound size={18} aria-hidden="true" />
                  {signedIn ? "My programme" : "Programme sign in"}
                </Link>
              </Button>
              <Button asChild size="lg" className="w-full">
                <Link href="/contact">
                  Book a consultation
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
              </Button>
              <p className="text-center font-body text-xs text-muted mt-1">
                Free 15-minute initial consultation
              </p>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}

function MobileLink({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center min-h-12 px-3 rounded-xl font-heading text-2xl font-light transition-colors duration-300",
        active ? "bg-sage-pale text-sage-dark" : "text-charcoal hover:bg-sage-pale/60 hover:text-sage-dark"
      )}
    >
      {label}
    </Link>
  );
}
