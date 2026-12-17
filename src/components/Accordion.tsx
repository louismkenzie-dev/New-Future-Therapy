"use client";

import { motion } from "motion/react";
import {
  Accordion as AccordionRoot,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { EXHALE } from "@/lib/utils";

/* Question-and-answer list (programme page FAQs). Built on the shadcn/ui
   Accordion with Animate UI motion; same props as before, so callers are
   unchanged. One panel open at a time; each row rises in as it scrolls into
   view. */

interface AccordionItemData {
  id: string;
  title: string;
  summary: string;
  body: string;
}

interface AccordionProps {
  items: AccordionItemData[];
}

export default function Accordion({ items }: AccordionProps) {
  return (
    <AccordionRoot type="single" collapsible>
      {items.map((item, index) => (
        <motion.div
          key={item.id}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "0px 0px -60px 0px" }}
          transition={{ duration: 0.8, delay: index * 0.06, ease: EXHALE }}
        >
          <AccordionItem value={item.id}>
            <AccordionTrigger>
              <span className="flex-1 min-w-0">
                <span className="block font-heading text-xl md:text-2xl font-medium text-charcoal group-hover:text-sage-dark transition-colors duration-300">
                  {item.title}
                </span>
                <span className="block font-body text-sm text-muted mt-1 leading-relaxed group-data-[state=open]:hidden">
                  {item.summary}
                </span>
              </span>
            </AccordionTrigger>
            <AccordionContent>
              {item.body.split("\n\n").map((para, i) => (
                <p key={i} className="font-body text-base text-muted leading-relaxed mb-4 last:mb-0 max-w-3xl">
                  {para}
                </p>
              ))}
            </AccordionContent>
          </AccordionItem>
        </motion.div>
      ))}
    </AccordionRoot>
  );
}
