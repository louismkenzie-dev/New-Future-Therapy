"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ArrowRight } from "lucide-react";
import { confirmEmailLink, type ConfirmLinkState } from "@/app/actions/confirmLink";
import { FormError } from "@/components/auth/FormParts";

const initialState: ConfirmLinkState = { status: "idle" };

export default function ConfirmLinkForm({
  tokenHash,
  type,
  next,
  label,
}: {
  tokenHash: string;
  type: string;
  next: string;
  label: string;
}) {
  const [state, formAction, isPending] = useActionState(confirmEmailLink, initialState);

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="token_hash" value={tokenHash} />
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="next" value={next} />

      {state.status === "error" && <FormError message={state.message} />}

      {state.status === "error" ? (
        <Link
          href={type === "recovery" ? "/forgot-password" : "/login"}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 font-body text-sm bg-sage-dark text-cream px-8 py-4 rounded-full hover:bg-charcoal transition-colors duration-200"
        >
          {type === "recovery" ? "Request a New Link" : "Go to Sign In"}
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      ) : (
        <button
          type="submit"
          disabled={isPending}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 font-body text-sm bg-sage-dark text-cream px-8 py-4 rounded-full hover:bg-charcoal transition-colors duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isPending ? "One Moment…" : label}
          {!isPending && <ArrowRight size={16} aria-hidden="true" />}
        </button>
      )}
    </form>
  );
}
