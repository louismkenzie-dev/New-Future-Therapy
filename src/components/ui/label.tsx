import * as React from "react";
import { cn } from "@/lib/utils";

/* Form labels: uppercase 12px tracked, per the design system. */
function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn("block font-body text-xs text-muted uppercase tracking-widest mb-2", className)}
      {...props}
    />
  );
}

export { Label };
