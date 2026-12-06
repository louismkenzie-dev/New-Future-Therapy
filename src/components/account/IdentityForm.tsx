"use client";

import { useActionState, useState } from "react";
import { Lock } from "lucide-react";
import { updateIdentity } from "@/app/actions/identity";
import type { AuthFormState } from "@/app/actions/auth";
import { FormError, FormSuccess, SubmitButton, inputClass, labelClass } from "@/components/auth/FormParts";
import { SelectField } from "@/components/account/ProfileForm";
import {
  GENDER_OPTIONS,
  IDENTITY_CONSENT_TEXT,
  IDENTITY_PRIVACY_NOTE,
  ORIENTATION_OPTIONS,
  PREFER_NOT,
  PREFER_NOT_LABEL,
  SELF_DESCRIBE,
  SELF_DESCRIBE_LABEL,
  sharesSomething,
  type IdentityAnswers,
  type IdentityOption,
} from "@/lib/identity";

const initialState: AuthFormState = { status: "idle" };

const withExtras = (options: IdentityOption[]) => [
  ...options,
  { value: SELF_DESCRIBE, label: SELF_DESCRIBE_LABEL },
  { value: PREFER_NOT, label: PREFER_NOT_LABEL },
];

/* Gender and sexual orientation: optional, private to the member, kept
   only with their explicit consent (see src/lib/identity.ts). */
export default function IdentityForm({ saved, consented }: { saved: IdentityAnswers; consented: boolean }) {
  const [state, formAction, isPending] = useActionState(updateIdentity, initialState);
  const [a, setA] = useState<IdentityAnswers>(saved);
  const [consent, setConsent] = useState(consented);
  const set = (key: keyof IdentityAnswers) => (value: string) => setA((prev) => ({ ...prev, [key]: value }));
  const hasSaved = Boolean(saved.gender || saved.orientation);
  const needsConsent = sharesSomething(a);

  return (
    <form action={formAction} className="space-y-6">
      <p className="flex gap-3 font-body text-sm text-muted leading-relaxed">
        <Lock size={18} className="text-sage-dark shrink-0 mt-0.5" aria-hidden="true" />
        <span>{IDENTITY_PRIVACY_NOTE}</span>
      </p>

      <div>
        <label htmlFor="account-gender" className={labelClass}>
          Gender <span className="normal-case tracking-normal">(optional)</span>
        </label>
        <SelectField id="account-gender" name="gender" value={a.gender} onChange={set("gender")} options={withExtras(GENDER_OPTIONS)} />
        {a.gender === SELF_DESCRIBE && (
          <input
            aria-label="Your gender, in your own words"
            name="genderDescription"
            type="text"
            value={a.genderDescription}
            onChange={(e) => set("genderDescription")(e.target.value)}
            maxLength={50}
            placeholder="Your gender, in your own words"
            className={`${inputClass} mt-3`}
          />
        )}
        <p className="font-body text-sm text-muted leading-relaxed mt-2">
          Trans, cisgender and intersex people are equally welcome to choose any option that fits.
        </p>
      </div>

      <div>
        <label htmlFor="account-orientation" className={labelClass}>
          Sexual Orientation <span className="normal-case tracking-normal">(optional)</span>
        </label>
        <SelectField
          id="account-orientation"
          name="orientation"
          value={a.orientation}
          onChange={set("orientation")}
          options={withExtras(ORIENTATION_OPTIONS)}
        />
        {a.orientation === SELF_DESCRIBE && (
          <input
            aria-label="Your sexual orientation, in your own words"
            name="orientationDescription"
            type="text"
            value={a.orientationDescription}
            onChange={(e) => set("orientationDescription")(e.target.value)}
            maxLength={50}
            placeholder="Your sexual orientation, in your own words"
            className={`${inputClass} mt-3`}
          />
        )}
      </div>

      {needsConsent && (
        <label className="flex gap-3 items-start p-4 rounded-xl bg-sage-pale border border-sage-light/50 cursor-pointer">
          <input
            type="checkbox"
            name="consent"
            value="yes"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-1 h-5 w-5 shrink-0 accent-sage-dark"
          />
          <span className="font-body text-sm text-charcoal leading-relaxed">{IDENTITY_CONSENT_TEXT}</span>
        </label>
      )}

      {state.status === "error" && <FormError message={state.message} />}
      {state.status === "success" && <FormSuccess message={state.message} />}

      <SubmitButton pending={isPending} label="Save These Answers" pendingLabel="Saving…" />
      {hasSaved && (
        <button
          type="submit"
          name="intent"
          value="remove"
          disabled={isPending}
          className="w-full inline-flex items-center justify-center font-body text-sm border border-grey-light text-charcoal px-8 py-4 rounded-full hover:border-sage-light hover:text-sage-dark transition-colors duration-200 disabled:opacity-60"
        >
          Remove My Answers
        </button>
      )}
    </form>
  );
}
