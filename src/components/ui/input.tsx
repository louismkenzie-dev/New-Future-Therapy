import * as React from "react";
import { cn } from "@/lib/utils";

/* shadcn/ui Input: white field, 8px radius, grey-light border that warms to
   sage-light on hover and sage on focus with a soft sage-pale ring. */
const fieldClasses =
  "w-full min-h-12 rounded-lg border border-grey-light bg-white px-4 py-3 font-body text-sm text-charcoal placeholder:text-grey-mid transition-[border-color,box-shadow] duration-300 hover:border-sage-light focus:outline-none focus:border-sage focus:ring-4 focus:ring-sage-pale aria-invalid:border-red-700 disabled:cursor-not-allowed disabled:opacity-50";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return <input type={type} data-slot="input" className={cn(fieldClasses, className)} {...props} />;
}

export { Input, fieldClasses };
