import * as React from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/* shadcn/ui Button, restyled to the NewFuture design system: always a pill,
   14px DM Sans, colour shifts on hover (no press or scale-down effect), and
   a 44px-high target so it is easy to tap at any age. */
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-body text-sm font-medium transition-colors duration-300 cursor-pointer disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-sage [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_.lucide-arrow-right]:transition-transform [&_.lucide-arrow-right]:duration-500 [&_.lucide-arrow-right]:ease-[cubic-bezier(0.22,1,0.36,1)] hover:[&_.lucide-arrow-right]:translate-x-1",
  {
    variants: {
      variant: {
        /* Primary: sage-dark, the only green dark enough for small text. */
        default: "bg-sage-dark text-cream hover:bg-charcoal",
        /* Secondary: outline on cream, fills pale on hover. */
        outline:
          "border border-grey-light bg-white text-charcoal hover:border-sage-light hover:bg-sage-pale hover:text-sage-dark",
        ghost: "text-muted hover:bg-sage-pale hover:text-sage-dark",
        /* On dark bands (footer, quote bands). */
        onDark: "bg-cream text-sage-dark hover:bg-sage-pale",
        link: "text-sage-dark underline-offset-4 hover:underline",
        /* Light pill on charcoal bands. */
        onCharcoal: "bg-sage-light text-charcoal hover:bg-cream",
        /* Outline on dark bands. */
        outlineOnDark: "border border-cream/40 text-cream hover:bg-cream hover:text-sage-dark",
      },
      size: {
        default: "min-h-11 px-6 py-2.5",
        sm: "min-h-10 px-4 py-2",
        lg: "min-h-12 px-8 py-3",
        icon: "size-11",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Button, buttonVariants };
