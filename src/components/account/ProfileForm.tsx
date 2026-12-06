"use client";

import { useActionState, useState } from "react";
import { ChevronDown } from "lucide-react";
import { PREFER_NOT_LABEL, PRONOUN_OPTIONS, SELF_DESCRIBE, SELF_DESCRIBE_LABEL } from "@/lib/identity";
import { updateProfile, type AuthFormState } from "@/app/actions/auth";
import {
  inputClass,
  labelClass,
  RequiredMark,
  FormError,
  FormSuccess,
  SubmitButton,
} from "@/components/auth/FormParts";

const initialState: AuthFormState = { status: "idle" };

export default function ProfileForm({
  defaultName,
  defaultPronouns,
  email,
}: {
  defaultName: string;
  defaultPronouns: string;
  email: string;
}) {
  const [state, formAction, isPending] = useActionState(
    updateProfile,
    initialState
  );
  const [choice, setChoice] = useState(() => pronounChoice(defaultPronouns));
  const [own, setOwn] = useState(choice === SELF_DESCRIBE ? defaultPronouns : "");

  return (
    <form action={formAction} className="space-y-6">
      <div>
        <label htmlFor="account-email" className={labelClass}>
          Email
        </label>
        <input
          id="account-email"
          type="email"
          value={email}
          disabled
          className={`${inputClass} bg-sage-pale/40 text-muted cursor-not-allowed`}
        />
      </div>

      <div>
        <label htmlFor="account-name" className={labelClass}>
          Your Name
          <RequiredMark />
        </label>
        <input
          id="account-name"
          name="name"
          type="text"
          required
          defaultValue={defaultName}
          autoComplete="name"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="account-pronouns" className={labelClass}>
          Pronouns <span className="normal-case tracking-normal">(optional)</span>
        </label>
        <SelectField
          id="account-pronouns"
          value={choice}
          onChange={setChoice}
          options={[
            ...PRONOUN_OPTIONS,
            { value: PRONOUNS_PREFER_NOT, label: PREFER_NOT_LABEL },
            { value: SELF_DESCRIBE, label: SELF_DESCRIBE_LABEL },
          ]}
        />
        {choice === SELF_DESCRIBE ? (
          <input
            aria-label="Your pronouns, in your own words"
            name="pronouns"
            type="text"
            value={own}
            onChange={(e) => setOwn(e.target.value)}
            maxLength={50}
            placeholder="Your pronouns, in your own words"
            className={`${inputClass} mt-3`}
          />
        ) : (
          <input type="hidden" name="pronouns" value={choice} />
        )}
        <p className="font-body text-sm text-muted leading-relaxed mt-2">
          Share these only if you would like to. We use them to address you as you wish, and your partner can see them.
        </p>
      </div>

      {state.status === "error" && <FormError message={state.message} />}
      {state.status === "success" && <FormSuccess message={state.message} />}

      <SubmitButton pending={isPending} label="Save Details" pendingLabel="Saving…" />
    </form>
  );
}

const PRONOUNS_PREFER_NOT = "prefer not to say";

/** Which pick-list entry matches what is saved. Anything typed before the
   pick-list existed shows as self-described. */
function pronounChoice(saved: string): string {
  const p = saved.trim();
  if (!p) return "";
  if (p.toLowerCase() === PRONOUNS_PREFER_NOT) return PRONOUNS_PREFER_NOT;
  return PRONOUN_OPTIONS.find((o) => o.value === p.toLowerCase())?.value ?? SELF_DESCRIBE;
}

/** A native select styled like the other fields, with a "not chosen" first entry. */
export function SelectField({
  id,
  name,
  value,
  onChange,
  options,
}: {
  id: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="relative">
      <select
        id={id}
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputClass} appearance-none pr-11 min-h-[44px] cursor-pointer`}
      >
        <option value="">Not chosen</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={18}
        aria-hidden="true"
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted"
      />
    </div>
  );
}
