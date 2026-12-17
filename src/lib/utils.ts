import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/* shadcn/ui's class helper: joins classes and lets later Tailwind classes
   win over earlier ones (so a component's defaults can be overridden). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/* The "slow exhale" ease from the design system. Use it for every tween. */
export const EXHALE: [number, number, number, number] = [0.22, 1, 0.36, 1];
