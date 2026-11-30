import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs transition-colors", {
  variants: {
    variant: {
      default: "border-transparent bg-secondary text-secondary-foreground",
      gold: "border-gold/40 bg-gold/10 text-gold",
      outline: "border-border text-muted-foreground",
      warning: "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-300",
    },
  },
  defaultVariants: { variant: "default" },
});

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
