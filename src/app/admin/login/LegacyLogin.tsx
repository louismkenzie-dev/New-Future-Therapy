"use client";

import { useActionState } from "react";
import { AlertCircle, Lock, ArrowRight } from "lucide-react";
import PasswordInput from "@/components/auth/PasswordInput";
import { login, type LoginState } from "@/app/actions/admin";

const initialState: LoginState = {};

/* The old shared team password, kept only until everyone has their own
   team account. Shown folded away, and only while it is still configured. */
export default function LegacyLogin() {
  const [state, formAction, isPending] = useActionState(login, initialState);

  return (
    <details className="mt-8 border-t border-grey-light pt-6 group">
      <summary className="font-body text-sm text-muted cursor-pointer hover:text-charcoal transition-colors duration-200 min-h-[44px] flex items-center justify-center">
        Use the shared team password instead
      </summary>
      <form action={formAction} className="space-y-5 mt-4">
        <div>
          <label
            htmlFor="password"
            className="block font-body text-xs text-muted uppercase tracking-widest mb-2"
          >
            Team Password
          </label>
          <div className="relative">
            <Lock
              size={16}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-grey-mid"
              aria-hidden="true"
            />
            <PasswordInput
              id="password"
              autoComplete="current-password"
              placeholder="Team password"
              className="w-full font-body text-sm text-charcoal bg-white border border-grey-light rounded-lg pl-11 py-3 focus:outline-none focus:border-sage transition-colors duration-200"
            />
          </div>
        </div>

        {state.error && (
          <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
            <AlertCircle size={18} className="text-red-500 shrink-0" />
            <p className="font-body text-sm text-red-600">{state.error}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={isPending}
          className="w-full inline-flex items-center justify-center gap-2 font-body text-sm border border-sage-dark text-sage-dark px-8 py-3 rounded-full hover:bg-sage-pale transition-colors duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isPending ? "Signing in…" : "Sign In With Team Password"}
          {!isPending && <ArrowRight size={16} />}
        </button>
        <p className="font-body text-xs text-muted text-center">
          This shared password is being retired. Once you have your own team
          account, please use that instead.
        </p>
      </form>
    </details>
  );
}
