"use client";

import { useActionState } from "react";
import type { AuthFormState } from "@/app/actions/auth";
import { acceptTeamInvite } from "@/app/actions/teamInvite";
import { labelClass, RequiredMark, FormError, SubmitButton } from "@/components/auth/FormParts";
import PasswordInput from "@/components/auth/PasswordInput";

const initialState: AuthFormState = { status: "idle" };

export default function TeamInviteForm({ token, email }: { token: string; email: string }) {
  const [state, formAction, isPending] = useActionState(acceptTeamInvite, initialState);

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="token" value={token} />
      <input type="email" name="username" value={email} autoComplete="username" readOnly hidden />
      <div>
        <p className={labelClass}>You Will Sign In With</p>
        <p className="font-body text-base text-charcoal break-all">{email}</p>
      </div>
      <div>
        <label htmlFor="password" className={labelClass}>
          Choose a Password
          <RequiredMark />
        </label>
        <PasswordInput id="password" autoComplete="new-password" minLength={12} autoFocus />
        <p className="font-body text-sm text-muted mt-2">
          At least twelve characters. Because the team area holds client enquiries, a short phrase
          that only you would think of works best.
        </p>
      </div>

      {state.status === "error" && <FormError message={state.message} />}

      <SubmitButton pending={isPending} label="Set Up My Account" pendingLabel="Setting up…" />
    </form>
  );
}
