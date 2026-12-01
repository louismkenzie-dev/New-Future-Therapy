import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { isAdmin, legacyPasswordEnabled } from "@/lib/adminAuth";
import { getTeamMember } from "@/lib/teamAuth";
import { supabaseAdmin } from "@/lib/supabase";
import { removeTeamMember } from "@/app/actions/adminTeam";
import AdminPageHeading from "@/components/admin/AdminPageHeading";
import { InviteTeamForm, ResendInvite } from "@/components/admin/team/TeamForms";

export const dynamic = "force-dynamic";

interface Row {
  user_id: string;
  email: string;
  display_name: string;
  status: "invited" | "active" | "removed";
  invited_by_name: string | null;
  activated_at: string | null;
  created_at: string;
}

const date = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Europe/London" }).format(new Date(iso));

export default async function AdminTeamPage() {
  if (!(await isAdmin())) redirect("/admin/login");
  const [me, { data }] = await Promise.all([
    getTeamMember(),
    supabaseAdmin()
      .from("team_members")
      .select("user_id, email, display_name, status, invited_by_name, activated_at, created_at")
      .neq("status", "removed")
      .order("created_at"),
  ]);
  const rows = (data ?? []) as Row[];

  return (
    <section className="min-h-[80vh] bg-cream px-6 py-16">
      <div className="max-w-5xl mx-auto">
        <AdminPageHeading title="Team" />

        {legacyPasswordEnabled() && (
          <div className="mb-8 flex items-start gap-3 rounded-xl border border-sage-light/60 bg-sage-pale p-5">
            <ShieldCheck size={18} className="text-sage-dark shrink-0 mt-0.5" aria-hidden="true" />
            <p className="font-body text-base text-muted leading-relaxed">
              The shared team password still works while everyone moves to their own account. Once
              everyone below shows as Active, remove <span className="font-mono text-sm">ADMIN_PASSWORD</span>{" "}
              and <span className="font-mono text-sm">ADMIN_PASSWORD_HASH</span> in Vercel to switch it off.
            </p>
          </div>
        )}

        <div className="mb-10">
          <InviteTeamForm />
        </div>

        <div className="bg-white rounded-2xl border border-grey-light shadow-sm divide-y divide-grey-light">
          {rows.length === 0 ? (
            <p className="font-body text-base text-muted p-8 text-center">
              Nobody has a team account yet. Invite yourself first, then Laura and Esther.
            </p>
          ) : (
            rows.map((row) => (
              <div key={row.user_id} className="p-6 flex flex-col md:flex-row md:items-center gap-4 justify-between">
                <div className="min-w-0">
                  <p className="font-body text-base text-charcoal font-medium">
                    {row.display_name}
                    {me?.id === row.user_id && <span className="text-muted font-normal"> (you)</span>}
                  </p>
                  <p className="font-body text-sm text-muted break-all">{row.email}</p>
                  <p className="font-body text-sm text-muted mt-1">
                    {row.status === "active"
                      ? `Active since ${date(row.activated_at ?? row.created_at)}`
                      : `Invited ${date(row.created_at)}${row.invited_by_name ? ` by ${row.invited_by_name}` : ""}, waiting for them to accept`}
                  </p>
                </div>
                <div className="flex flex-wrap items-start gap-3 shrink-0">
                  <span
                    className={`inline-flex items-center font-body text-xs uppercase tracking-widest px-3 py-1.5 rounded-full ${
                      row.status === "active" ? "bg-sage-dark text-cream" : "bg-sage-pale text-sage-dark border border-sage-light"
                    }`}
                  >
                    {row.status === "active" ? "Active" : "Invited"}
                  </span>
                  {row.status === "invited" && <ResendInvite userId={row.user_id} />}
                  {me?.id !== row.user_id && (
                    <form action={removeTeamMember}>
                      <input type="hidden" name="userId" value={row.user_id} />
                      <button
                        type="submit"
                        className="inline-flex items-center min-h-[44px] font-body text-sm text-muted px-4 py-2 rounded-full hover:text-charcoal transition-colors duration-200 underline underline-offset-4"
                      >
                        Remove Access
                      </button>
                    </form>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
