"use client";

import { useActionState } from "react";
import { ArrowRight } from "lucide-react";
import { registerInterest, type TesterFormState } from "@/app/actions/testers";
import Honeypot from "@/components/testers/Honeypot";
import { FormErrorBox, FormSuccessPanel } from "@/components/testers/FormStatus";
import { fieldClass, fieldLabel, submitClass } from "@/components/testers/formStyles";

const initialState: TesterFormState = { status: "idle" };

/* "Register your interest" on the private invitation page. Laura and
   Esther follow up personally and arrange complimentary access. */
export default function RegisterInterestForm({ testerKey }: { testerKey: string }) {
  const [state, formAction, pending] = useActionState(registerInterest, initialState);

  if (state.status === "success") {
    return <FormSuccessPanel title="Thank You" message={state.message} />;
  }

  return (
    <form action={formAction} className="space-y-6">
      <Honeypot />
      <input type="hidden" name="key" value={testerKey} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="ri-name" className={fieldLabel}>
            Name <span className="text-sage-dark">*</span>
          </label>
          <input id="ri-name" name="name" required autoComplete="name" className={fieldClass} />
        </div>
        <div>
          <label htmlFor="ri-email" className={fieldLabel}>
            Email <span className="text-sage-dark">*</span>
          </label>
          <input id="ri-email" name="email" type="email" required autoComplete="email" className={fieldClass} />
        </div>
      </div>

      <div>
        <label htmlFor="ri-role" className={fieldLabel}>Your Role or Organisation</label>
        <input id="ri-role" name="role" autoComplete="organization" className={fieldClass} />
      </div>

      <fieldset>
        <legend className={fieldLabel}>Would You Like Your Partner to Have Access Too?</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="ri-partner-name" className="sr-only">Partner&rsquo;s name</label>
            <input id="ri-partner-name" name="partner-name" placeholder="Their name" className={fieldClass} />
          </div>
          <div>
            <label htmlFor="ri-partner-email" className="sr-only">Partner&rsquo;s email</label>
            <input id="ri-partner-email" name="partner-email" type="email" placeholder="Their email" className={fieldClass} />
          </div>
        </div>
        <p className="font-body text-xs text-muted mt-2">Optional. Leave these empty if you would rather explore it on your own.</p>
      </fieldset>

      <div>
        <label htmlFor="ri-message" className={fieldLabel}>Anything You Would Like to Ask or Tell Us</label>
        <textarea id="ri-message" name="message" rows={4} className={`${fieldClass} resize-y`} />
      </div>

      {state.status === "error" && <FormErrorBox message={state.message} />}

      <button type="submit" disabled={pending} className={submitClass}>
        {pending ? "Sending..." : "Register Your Interest"}
        {!pending && <ArrowRight size={16} />}
      </button>
    </form>
  );
}
