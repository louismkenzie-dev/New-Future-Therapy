import Link from "next/link";
import { redirect } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { isAdmin } from "@/lib/adminAuth";
import { getJourneyCopyForEditing, type JourneyCopyEditorState } from "@/lib/journey/copy";
import AdminPageHeading from "@/components/admin/AdminPageHeading";
import JourneyCopyForm from "@/components/admin/journey/JourneyCopyForm";
import JourneyCopyHistory from "@/components/admin/journey/JourneyCopyHistory";
import { FormError, FormSuccess } from "@/components/auth/FormParts";
import { secondaryButton } from "@/components/admin/course/formStyles";

export const dynamic = "force-dynamic";

async function load(): Promise<JourneyCopyEditorState | null> {
  try {
    return await getJourneyCopyForEditing();
  } catch (error) {
    console.error("Our journey: could not open the wording editor", error);
    return null;
  }
}

/* Admin, Journal: the team edits the wording of the members' journal. Only
   the page's own words. Nobody on the team can read members' entries. */
export default async function AdminJourneyPage({
  searchParams,
}: {
  searchParams: Promise<{ restored?: string }>;
}) {
  if (!(await isAdmin())) redirect("/admin/login");
  const [state, { restored }] = await Promise.all([load(), searchParams]);

  return (
    <section className="min-h-[80vh] bg-cream px-6 py-16">
      <div className="max-w-4xl mx-auto">
        <AdminPageHeading title="Journal" />

        <div className="space-y-4 mb-8">
          <p className="font-body text-base text-muted leading-relaxed max-w-2xl">
            Change the headings, blurb, buttons and prompts in the members’ journal, Our journey. The boxes are in
            the same order as the page. This is only the page’s own wording: nobody on the team can read what members
            write.
          </p>
          <p className="font-body text-base text-muted leading-relaxed max-w-2xl">
            Changes to the prompts show in the iPhone app too. Headings, blurb and buttons show there once a member
            has an app version released after this page was added.
          </p>
          <Link href="/learn/journey" className={secondaryButton}>
            <ExternalLink size={15} aria-hidden />
            View as a member
          </Link>
        </div>

        {state ? (
          <div className="space-y-8">
            {restored && restored === state.version && (
              <FormSuccess message="The earlier wording is back, and members can see it now." />
            )}
            <JourneyCopyHistory history={state.history} />
            {/* A fresh form after putting wording back, so its boxes show it. */}
            <JourneyCopyForm key={restored ?? "form"} initial={state.copy} version={state.version} />
          </div>
        ) : (
          <FormError message="The journal wording could not be opened just now. Please refresh the page in a moment." />
        )}
      </div>
    </section>
  );
}
