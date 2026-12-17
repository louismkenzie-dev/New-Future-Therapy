"use client";

import * as React from "react";
import {
  Root,
  Portal,
  Overlay,
  Content,
  Drawer,
  type ContentProps,
} from "@animate-ui/react/primitives/radix-ui/drawer";
import { cn, EXHALE } from "@/lib/utils";

/* A side sheet (shadcn/ui "Sheet") built on Animate UI's drawer, so it can
   be swiped closed on a phone. It glides in on the slow-exhale ease rather
   than the drawer's default overshoot, keeping to "nothing bounces". */

const SLIDE_IN = { duration: 0.6, ease: EXHALE };
const SLIDE_OUT = { duration: 0.35, ease: EXHALE };

function Sheet(props: React.ComponentProps<typeof Root>) {
  return <Root direction="right" {...props} />;
}

const SheetTrigger = Drawer.Trigger;
const SheetClose = Drawer.Close;
const SheetTitle = Drawer.Title;
const SheetDescription = Drawer.Description;

function SheetContent({ className, children, ...props }: ContentProps) {
  return (
    <Portal>
      <Overlay
        transition={SLIDE_IN}
        exitTransition={SLIDE_OUT}
        className="fixed inset-0 z-[100] bg-charcoal/30 backdrop-blur-[2px]"
      />
      <Content
        transition={SLIDE_IN}
        exitTransition={SLIDE_OUT}
        data-lenis-prevent
        className={cn(
          "fixed inset-y-0 right-0 z-[101] flex h-full w-[88vw] max-w-sm flex-col overflow-y-auto bg-cream shadow-lg outline-none rounded-l-2xl",
          className
        )}
        {...props}
      >
        {children}
      </Content>
    </Portal>
  );
}

export { Sheet, SheetTrigger, SheetClose, SheetContent, SheetTitle, SheetDescription };
