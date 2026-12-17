"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import {
  Root as NavigationMenuPrimitive,
  NavigationMenuContent as ContentPrimitive,
  NavigationMenuItem as ItemPrimitive,
  NavigationMenuLink as LinkPrimitive,
  NavigationMenuList as ListPrimitive,
  NavigationMenuTrigger as TriggerPrimitive,
  type NavigationMenuContentProps,
  type NavigationMenuItemProps,
  type NavigationMenuLinkProps,
  type NavigationMenuListProps,
  type NavigationMenuProps,
  type NavigationMenuTriggerProps,
} from "@animate-ui/react/primitives/radix-ui/navigation-menu";
import { cn, EXHALE } from "@/lib/utils";

/* shadcn/ui NavigationMenu on Animate UI's animated Radix primitive,
   restyled for NewFuture: white 16px-radius panel, 1px grey-light border,
   barely-there shadow, and a slow-exhale fade (no spring bounce). */

const PANEL_IN = { duration: 0.45, ease: EXHALE };
const PANEL_OUT = { duration: 0.25, ease: EXHALE };

function NavigationMenu({ className, ...props }: NavigationMenuProps) {
  return (
    <NavigationMenuPrimitive
      data-slot="navigation-menu"
      className={cn("relative flex items-center", className)}
      {...props}
    />
  );
}

function NavigationMenuList({ className, ...props }: NavigationMenuListProps) {
  return (
    <ListPrimitive
      data-slot="navigation-menu-list"
      className={cn("flex list-none items-center", className)}
      {...props}
    />
  );
}

function NavigationMenuItem({ className, ...props }: NavigationMenuItemProps) {
  return (
    <ItemPrimitive
      data-slot="navigation-menu-item"
      className={cn("relative", className)}
      {...props}
    />
  );
}

function NavigationMenuTrigger({ className, children, ...props }: NavigationMenuTriggerProps) {
  return (
    <TriggerPrimitive
      data-slot="navigation-menu-trigger"
      className={cn(
        "group inline-flex items-center gap-1 whitespace-nowrap cursor-pointer outline-none",
        className
      )}
      {...props}
    >
      {children}
      <ChevronDown
        size={14}
        aria-hidden="true"
        className="transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[state=open]:rotate-180"
      />
    </TriggerPrimitive>
  );
}

function NavigationMenuContent({ className, ...props }: NavigationMenuContentProps) {
  return (
    <ContentPrimitive
      data-slot="navigation-menu-content"
      transition={PANEL_IN}
      exitTransition={PANEL_OUT}
      className={cn(
        "absolute top-full z-50 mt-3 rounded-2xl border border-grey-light bg-white p-2 shadow-sm",
        className
      )}
      {...props}
    />
  );
}

function NavigationMenuLink({ className, ...props }: NavigationMenuLinkProps) {
  return (
    <LinkPrimitive
      data-slot="navigation-menu-link"
      className={cn("outline-none", className)}
      {...props}
    />
  );
}

export {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
};
