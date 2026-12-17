"use client";

import { AnimateUIProvider } from "@animate-ui/react/provider";
import { TooltipProvider } from "@/components/ui/tooltip";

/* Animate UI animates the shadcn/ui primitives (menus, drawers, dialogs).
   Its default pace is quick; tempo 1.25 slows every one of its animations
   to match the site's "slow exhale" motion. Reduced motion is honoured by
   Animate UI itself. */
export default function AnimateProvider({ children }: { children: React.ReactNode }) {
  return (
    <AnimateUIProvider tempo={1.25}>
      <TooltipProvider delayDuration={200}>{children}</TooltipProvider>
    </AnimateUIProvider>
  );
}
