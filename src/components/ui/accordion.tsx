"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import {
  Root,
  Item,
  Header,
  Trigger,
  Content,
  type AccordionItemProps,
  type AccordionTriggerProps,
  type AccordionContentProps,
} from "@animate-ui/react/primitives/radix-ui/accordion";
import { cn, EXHALE } from "@/lib/utils";

/* shadcn/ui Accordion on Animate UI: panels breathe open (height + fade on
   the slow-exhale ease), chevron turns. Keyboard and screen readers get
   Radix's full accordion behaviour. */

const Accordion = Root;

function AccordionItem({ className, ...props }: AccordionItemProps) {
  return <Item data-slot="accordion-item" className={cn("border-b border-grey-light last:border-b-0", className)} {...props} />;
}

function AccordionTrigger({ className, children, ...props }: AccordionTriggerProps) {
  return (
    <Header className="flex">
      <Trigger
        data-slot="accordion-trigger"
        className={cn(
          "group flex flex-1 items-start justify-between gap-4 py-6 text-left cursor-pointer outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sage rounded-sm",
          className
        )}
        {...props}
      >
        {children}
        <span className="mt-1 inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-grey-light text-sage-dark transition-colors duration-500 group-hover:border-sage-light group-hover:bg-sage-pale group-data-[state=open]:bg-sage-dark group-data-[state=open]:border-sage-dark group-data-[state=open]:text-cream">
          <ChevronDown
            size={16}
            aria-hidden="true"
            className="transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[state=open]:rotate-180"
          />
        </span>
      </Trigger>
    </Header>
  );
}

function AccordionContent({ className, children, ...props }: AccordionContentProps) {
  return (
    <Content
      data-slot="accordion-content"
      transition={{ duration: 0.6, ease: EXHALE }}
      exitTransition={{ duration: 0.35, ease: EXHALE }}
      className="overflow-hidden"
      {...props}
    >
      <div className={cn("pb-6", className)}>{children}</div>
    </Content>
  );
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
