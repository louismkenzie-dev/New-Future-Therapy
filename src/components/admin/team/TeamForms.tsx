"use client";

import { useActionState } from "react";
import { Mail, RefreshCw, UserPlus } from "lucide-react";
import {
  inviteTeamMember,
  resendTeamInvite,
  type TeamInviteResult,
} from "@/app/actions/adminTeam";
import { FormError, FormSuccess } from "@/components/auth/FormParts";
import CopyButton from "@/components/admin/CopyButton";
import { inputClass, labelClass, primaryButton, secondaryButton } from "@/components/admin/course/formStyles";

const initial: TeamInviteResult = { status: "idle" };

function SentLink({ state }: { state: TeamInviteResult }) {
  if (state.status !== "success" || !state.link) return null;
  return (
    <div className="mt-5 space-y-3">
      <FormSuccess message={state.message} />
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-sage-light/60 bg-sage-pale p-4">
        <div className="flex-1 min-w-0">
          <p className="font-body text-sm text-charcoal">
            {state.link.name} · {state.link.email}
          </p>
          <p className="font-mono text-xs text-muted break-all mt-1">{state.link.url}</p>
        </div>
        <CopyButton text={state.link.url} />
      </div>
    </div>
  );
}

export function InviteTeamForm() {
  const [state, action, pending] = useActionState(inviteTeamMember, initial);
  return (
    <div className="bg-white rounded-2xl border border-grey-light shadow-sm p-6 md:p-8">
      <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em] mb-2">Invite to the Team</p>
      <p className="font-body text-base text-muted leading-relaxed mb-6 max-w-2xl">
        We email them a personal link to choose their own password. Team access only switches on
        once they open it, and the link works once for seven days. If they already have a course
        account with that email, it simply becomes their team account too.
      </p>
      <form action={action} className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="team-name" className={labelClass}>
              Name <span className="text-sage">*</span>
            </label>
            <input id="team-name" name="name" required className={inputClass} autoComplete="off" />
          </div>
          <div>
            <label htmlFor="team-email" className={labelClass}>
              Email <span className="text-sage">*</span>
            </label>
            <input id="team-email" name="email" type="email" required className={inputClass} autoComplete="off" />
          </div>
        </div>
        {state.status === "error" && <FormError message={state.message} />}
        <button type="submit" disabled={pending} className={primaryButton}>
          <UserPlus size={16} />
          {pending ? "Sending…" : "Send Invitation"}
        </button>
      </form>
      <SentLink state={state} />
    </div>
  );
}

export function ResendInvite({ userId }: { userId: string }) {
  const [state, action, pending] = useActionState(resendTeamInvite, initial);
  return (
    <div>
      <form action={action}>
        <input type="hidden" name="userId" value={userId} />
        <button type="submit" disabled={pending} className={secondaryButton}>
          {pending ? <RefreshCw size={15} className="opacity-60" /> : <Mail size={15} />}
          {pending ? "Sending…" : "Resend Invitation"}
        </button>
      </form>
      {state.status === "error" && <div className="mt-3"><FormError message={state.message} /></div>}
      <SentLink state={state} />
    </div>
  );
}
