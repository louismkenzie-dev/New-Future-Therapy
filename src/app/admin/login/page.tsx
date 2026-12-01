import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";
import Logo from "@/components/Logo";
import { getTeamState } from "@/lib/teamAuth";
import { isLegacyAdmin, legacyPasswordEnabled } from "@/lib/adminAuth";
import { signOutForTeamSignIn } from "@/app/actions/admin";
import LegacyLogin from "./LegacyLogin";

/* The team area's front door. There is one sign-in page for everyone
   (/login); this page only decides where to send people:
   - an active team member goes straight in;
   - a signed-in customer account is told plainly it has no team access;
   - a team member whose sign-in has aged out is asked to sign in again;
   - anyone else goes to /login, which brings them back here. */
export default async function AdminLoginPage() {
  const state = await getTeamState();
  if (state.kind === "team" || (await isLegacyAdmin())) redirect("/admin");

  const legacy = legacyPasswordEnabled();
  if (state.kind === "signed-out" && !legacy) redirect("/login?next=/admin");

  const heading =
    state.kind === "member"
      ? "No Team Access"
      : state.kind === "stale"
        ? "Please Sign In Again"
        : "Team Sign In";
  const lede =
    state.kind === "member"
      ? `You are signed in as ${state.email}, which is a course account rather than a team account. The team area is only open to the NewFuture Therapy team.`
      : state.kind === "stale"
        ? "For the safety of client information, the team area asks for your password again after twelve hours."
        : "Sign in with your own team account and we will take you straight to the team area.";

  return (
    <section className="min-h-[80vh] flex items-center justify-center px-6 py-20 bg-sage-pale">
      <div className="w-full max-w-md bg-white rounded-2xl border border-grey-light shadow-sm p-10">
        <div className="flex justify-center mb-8">
          <Logo />
        </div>
        <div className="text-center mb-8">
          <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em] mb-3">
            Team Area
          </p>
          <h1 className="font-heading text-3xl font-light text-charcoal mb-4">{heading}</h1>
          <p className="font-body text-base text-muted leading-relaxed">{lede}</p>
        </div>

        {state.kind === "member" ? (
          <div className="space-y-3">
            <Link
              href="/learn"
              className="w-full inline-flex items-center justify-center gap-2 font-body text-sm bg-sage-dark text-cream px-8 py-4 rounded-full hover:bg-charcoal transition-colors duration-200"
            >
              Go to My Course <ArrowRight size={16} />
            </Link>
            <form action={signOutForTeamSignIn}>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 font-body text-sm border border-grey-light text-charcoal px-8 py-4 rounded-full hover:border-sage-light transition-colors duration-200"
              >
                Sign Out and Use a Team Account
              </button>
            </form>
          </div>
        ) : (
          <Link
            href="/login?next=/admin"
            className="w-full inline-flex items-center justify-center gap-2 font-body text-sm bg-sage-dark text-cream px-8 py-4 rounded-full hover:bg-charcoal transition-colors duration-200"
          >
            Sign In <ArrowRight size={16} />
          </Link>
        )}

        {legacy && state.kind !== "member" && <LegacyLogin />}

        <p className="flex items-start gap-2 justify-center font-body text-xs text-muted text-center mt-8">
          <ShieldCheck size={14} className="shrink-0 mt-0.5 text-sage-dark" aria-hidden="true" />
          This area is for the NewFuture Therapy team only. All enquiry data is
          confidential and handled under GDPR.
        </p>
      </div>
    </section>
  );
}
