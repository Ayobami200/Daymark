"use client";

import * as React from "react";
import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends React.ComponentPropsWithoutRef<typeof BaseButton> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--accent-forest)] text-white hover:bg-[var(--accent-forest-hover)] shadow-xs",
  secondary:
    "bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)]/70 hover:bg-[var(--border-soft)] shadow-xs",
  ghost:
    "bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]",
  danger:
    "bg-[var(--status-danger)] text-white hover:opacity-90 shadow-xs",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-8 px-3.5 py-1.5 text-xs rounded-lg",
  md: "min-h-10 px-4 py-2 text-sm rounded-lg",
  lg: "min-h-11 px-5 py-2.5 text-base rounded-xl",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => (
    <BaseButton
      ref={ref}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-medium transition-all active:scale-[0.99]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-forest)]",
        "disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    />
  )
);
Button.displayName = "Button";
