"use client";

import * as React from "react";
import { Check } from "lucide-react";
import {
  Root as CheckboxPrimitive,
  CheckboxIndicator,
  type CheckboxProps,
} from "@animate-ui/react/primitives/radix-ui/checkbox";
import { cn } from "@/lib/utils";

/* shadcn/ui Checkbox on Animate UI's primitive: the tick draws itself like
   a pen stroke when ticked. Rounded (nothing square), white field with the
   grey-light border that turns sage on hover/focus, sage-dark when ticked.
   Works inside a normal <form>: pass name/required and it submits "on". */
function Checkbox({ className, ...props }: CheckboxProps) {
  return (
    <CheckboxPrimitive
      data-slot="checkbox"
      className={cn(
        "peer relative inline-flex size-5 shrink-0 items-center justify-center rounded-md border border-grey-light bg-white text-cream cursor-pointer",
        "transition-colors duration-300 hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage",
        "data-[state=checked]:border-sage-dark data-[state=checked]:bg-sage-dark",
        "disabled:cursor-not-allowed disabled:opacity-50",
        /* A 44px tap area around the 20px box. */
        "before:absolute before:-inset-3 before:content-['']",
        className
      )}
      {...props}
    >
      <CheckboxIndicator className="flex items-center justify-center">
        <Check size={14} strokeWidth={3} aria-hidden="true" />
      </CheckboxIndicator>
    </CheckboxPrimitive>
  );
}

export { Checkbox };
