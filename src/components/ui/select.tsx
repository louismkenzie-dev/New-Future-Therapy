"use client";

import * as React from "react";
import { Check, ChevronDown } from "lucide-react";
import {
  Root,
  Trigger,
  Value,
  Icon,
  Portal,
  Content,
  Viewport,
  Item,
  ItemText,
  ItemIndicator,
  type SelectProps,
  type SelectTriggerProps,
  type SelectContentProps,
  type SelectItemProps,
} from "@animate-ui/react/primitives/radix-ui/select";
import { cn, EXHALE } from "@/lib/utils";
import { fieldClasses } from "@/components/ui/input";

/* shadcn/ui Select on Animate UI: the list opens with a soft fade and rise,
   and the tick glides to the chosen option. Styled like the site's fields.
   Works in a normal <form>: pass `name` and the value is submitted. */

function Select(props: SelectProps) {
  return <Root data-slot="select" {...props} />;
}

function SelectTrigger({ className, children, ...props }: SelectTriggerProps) {
  return (
    <Trigger
      data-slot="select-trigger"
      className={cn(
        fieldClasses,
        "group flex items-center justify-between gap-2 text-left cursor-pointer data-[placeholder]:text-grey-mid data-[state=open]:border-sage data-[state=open]:ring-4 data-[state=open]:ring-sage-pale",
        className
      )}
      {...props}
    >
      {children}
      <Icon asChild>
        <ChevronDown
          size={18}
          aria-hidden="true"
          className="shrink-0 text-muted transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[state=open]:rotate-180 group-data-[state=open]:text-sage-dark"
        />
      </Icon>
    </Trigger>
  );
}

const SelectValue = Value;

function SelectContent({ className, children, position = "popper", ...props }: SelectContentProps) {
  return (
    <Portal>
      <Content
        data-slot="select-content"
        position={position}
        sideOffset={8}
        transition={{ duration: 0.4, ease: EXHALE }}
        exitTransition={{ duration: 0.2, ease: EXHALE }}
        className={cn(
          "z-[120] max-h-[min(22rem,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-grey-light bg-white p-1.5 shadow-lg",
          className
        )}
        {...props}
      >
        <Viewport data-lenis-prevent className="max-h-[inherit] overflow-y-auto">{children}</Viewport>
      </Content>
    </Portal>
  );
}

function SelectItem({ className, children, ...props }: SelectItemProps) {
  return (
    <Item
      data-slot="select-item"
      className={cn(
        "relative flex min-h-11 w-full cursor-pointer select-none items-center rounded-lg py-2 pl-3 pr-9 font-body text-sm text-charcoal outline-none! transition-colors duration-200 data-[highlighted]:bg-sage-pale data-[highlighted]:text-sage-dark data-[state=checked]:font-medium",
        className
      )}
      {...props}
    >
      <ItemText>{children}</ItemText>
      <span className="absolute right-3 flex size-4 items-center justify-center text-sage-dark">
        <ItemIndicator>
          <Check size={16} strokeWidth={2.5} aria-hidden="true" />
        </ItemIndicator>
      </span>
    </Item>
  );
}

export { Select, SelectTrigger, SelectValue, SelectContent, SelectItem };
