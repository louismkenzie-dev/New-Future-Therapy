import Link from "next/link";
import Logo from "@/components/Logo";
import CookieSettingsLink from "@/components/CookieSettingsLink";

const footerLinks = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About us" },
  { href: "/our-approach", label: "Our approach" },
  { href: "/how-we-can-help", label: "How we can help" },
  { href: "/counselling-wakefield", label: "Counselling in Wakefield" },
  { href: "/articles", label: "Articles" },
  { href: "/resources", label: "Client resources" },
  { href: "/contact", label: "Contact" },
  { href: "/feedback", label: "Share feedback" },
];

export default function Footer() {
  return (
    <footer className="bg-charcoal text-cream/80">
      <div className="max-w-6xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          {/* Brand */}
          <div>
            <div className="mb-4">
              <Logo onDark />
            </div>
            <p className="font-body text-sm leading-relaxed text-cream/60 max-w-xs">
              A compassionate, non-judgemental space for individuals and couples
              to explore their experiences and move towards a healthier future.
            </p>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="font-heading text-lg font-semibold text-cream mb-5 tracking-wide">
              Navigation
            </h3>
            <ul className="space-y-1">
              {footerLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="inline-flex items-center min-h-[44px] font-body text-sm text-cream/60 hover:text-sage-light transition-colors duration-200"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-heading text-lg font-semibold text-cream mb-5 tracking-wide">
              Get in touch
            </h3>
            <p className="font-body text-sm text-cream/60 leading-relaxed mb-4">
              We offer a free 15-minute initial consultation so you can find out
              more about how we work and whether we might be a good fit for you.
            </p>
            <Link
              href="/contact"
              className="inline-block font-body text-sm border border-sage-light text-sage-light px-5 py-2 rounded-full hover:bg-sage-light hover:text-charcoal transition-all duration-200"
            >
              Book a consultation
            </Link>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-cream/10 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="font-body text-xs text-cream/65">
            © {new Date().getFullYear()} NewFuture Therapy. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <p className="font-body text-xs text-cream/65">
              Accredited members of BACP &bull; Wakefield &amp; online
            </p>
            <Link
              href="/admin"
              className="font-body text-xs text-cream/55 hover:text-sage-light inline-flex items-center pointer-coarse:min-h-11 transition-colors duration-200"
            >
              Team login
            </Link>
          </div>
        </div>

        {/* Legal */}
        <div className="mt-6 flex flex-wrap justify-center items-center gap-x-6 gap-y-2">
          <Link
            href="/privacy-policy"
            className="font-body text-xs text-cream/65 hover:text-sage-light transition-colors duration-200"
          >
            Privacy &amp; data protection
          </Link>
          <Link
            href="/terms"
            className="font-body text-xs text-cream/65 hover:text-sage-light transition-colors duration-200"
          >
            Terms &amp; conditions
          </Link>
          <Link
            href="/cookie-policy"
            className="font-body text-xs text-cream/65 hover:text-sage-light transition-colors duration-200"
          >
            Cookie policy
          </Link>
          <CookieSettingsLink className="font-body text-xs text-cream/65 hover:text-sage-light transition-colors duration-200" />
          <a
            href="https://nullshift.co.uk"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 pointer-coarse:min-h-11 font-body text-xs text-cream/65 underline-offset-2 hover:text-sage-light hover:underline focus-visible:underline transition-colors duration-200"
          >
            Website by
            <svg width="11" height="14" viewBox="0 0 44 56" fill="currentColor" aria-hidden="true">
              <rect x="2" y="0" width="17" height="52" rx="4.5" />
              <rect x="25" y="6" width="17" height="50" rx="4.5" />
            </svg>
            Nullshift
          </a>
        </div>
      </div>
    </footer>
  );
}
