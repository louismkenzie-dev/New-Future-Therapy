import * as React from "react";
import { cn } from "@/lib/utils";

/* shadcn/ui Card, NewFuture style: white on cream or sage-pale, 16px radius,
   1px grey-light border, shadow-sm, 24-32px padding. `interactive` adds the
   design system's gentle lift (500ms) and the sage-light border on hover.
   `tinted` is the sage-pale variant with a 50%-alpha sage-light border. */
function Card({
  className,
  interactive = false,
  tinted = false,
  ...props
}: React.ComponentProps<"div"> & { interactive?: boolean; tinted?: boolean }) {
  return (
    <div
      data-slot="card"
      className={cn(
        "relative rounded-2xl border shadow-sm",
        tinted ? "bg-sage-pale border-sage-light/50" : "bg-white border-grey-light",
        interactive &&
          "transition-[transform,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-2 hover:shadow-xl hover:border-sage-light motion-reduce:hover:translate-y-0",
        className
      )}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-header" className={cn("flex flex-col gap-1.5 p-6 md:p-8 pb-0 md:pb-0", className)} {...props} />;
}

function CardTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return (
    <h3
      data-slot="card-title"
      className={cn("font-heading text-xl font-medium text-charcoal leading-snug", className)}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="card-description" className={cn("font-body text-sm text-muted leading-relaxed", className)} {...props} />;
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn("p-6 md:p-8", className)} {...props} />;
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-footer" className={cn("flex items-center px-6 md:px-8 pb-6 md:pb-8", className)} {...props} />;
}

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter };
