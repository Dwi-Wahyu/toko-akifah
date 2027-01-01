"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "./cn";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "subtle";
  size?: "sm" | "md" | "lg" | "icon";
  loading?: boolean;
  fullWidth?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      className,
      variant = "primary",
      size = "md",
      loading = false,
      fullWidth = false,
      disabled,
      type = "button",
      children,
      ...props
    },
    ref
  ) {
    const base =
      "inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap select-none rounded-[4px] transition-all duration-150 ease-out cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50 disabled:cursor-not-allowed active:translate-y-[1px]";

    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      primary:
        "bg-accent text-white hover:bg-accent-hover border border-transparent",
      secondary:
        "bg-elevated text-ink border border-[var(--line-strong)] hover:bg-surface",
      subtle:
        "bg-surface text-ink border border-[var(--line)] hover:bg-[var(--surface-hover)]",
      ghost:
        "bg-transparent text-ink border border-transparent hover:bg-[rgba(27,32,48,0.07)]",
      danger:
        "bg-danger text-white border border-transparent hover:brightness-90",
    };

    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "h-9 px-3 text-sm",
      md: "h-11 px-4 text-[15px]",
      lg: "h-12 px-6 text-base",
      icon: "h-10 w-10 p-0",
    };

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={cn(
          base,
          variants[variant],
          sizes[size],
          fullWidth && "w-full",
          className
        )}
        {...props}
      >
        {loading ? (
          <Loader2
            className="h-4.5 w-4.5 animate-spin shrink-0"
            aria-label="Memuat..."
          />
        ) : (
          children
        )}
      </button>
    );
  }
);
