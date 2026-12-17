"use client";

import * as React from "react";
import {
  Provider,
  Root,
  Trigger,
  Portal,
  Content,
  type TooltipContentProps,
} from "@animate-ui/react/primitives/radix-ui/tooltip";
import { cn, EXHALE } from "@/lib/utils";

/* shadcn/ui Tooltip on Animate UI: charcoal pill that fades up. Use it for
   short explanations only; never for anything a phone user must read. */
const TooltipProvider = Provider;
const Tooltip = Root;
const TooltipTrigger = Trigger;

function TooltipContent({ className, sideOffset = 8, ...props }: TooltipContentProps) {
  return (
    <Portal>
      <Content
        data-slot="tooltip-content"
        sideOffset={sideOffset}
        transition={{ duration: 0.35, ease: EXHALE }}
        exitTransition={{ duration: 0.15, ease: EXHALE }}
        className={cn(
          "z-[120] max-w-64 rounded-xl bg-charcoal px-3.5 py-2.5 font-body text-[13px] leading-snug text-cream shadow-lg",
          className
        )}
        {...props}
      />
    </Portal>
  );
}

export { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent };
