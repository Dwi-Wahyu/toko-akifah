"use client";

import React from "react";
import { cn } from "./cn";

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "success" | "warning" | "danger" | "dark";
  className?: string;
}) {
  const tones = {
    neutral: "bg-surface text-ink border-[var(--line)]",
    success: "bg-accent-soft text-accent border-accent/25",
    warning: "bg-[var(--warning-soft)] text-warning border-warning/25",
    danger: "bg-[var(--danger-soft)] text-danger border-danger/25",
    dark: "bg-inv-bg text-inv-ink border-transparent",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded-[4px] border text-[12px] font-medium whitespace-nowrap",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function SegmentedTabs<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; count?: number }[];
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn(
        "inline-flex flex-wrap gap-1 p-1 rounded-[6px] bg-surface border border-[var(--line)]",
        className
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "px-3.5 h-9 rounded-[4px] text-sm font-medium transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5",
              active
                ? "bg-elevated text-ink shadow-xs border border-[var(--line)]"
                : "text-muted hover:text-ink border border-transparent"
            )}
          >
            {opt.label}
            {opt.count !== undefined && (
              <span
                className={cn(
                  "text-[12px] tabular-nums px-1.5 py-0.2 rounded-[3px]",
                  active ? "bg-accent-soft text-accent" : "bg-bg/80 text-muted"
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-[8px] border border-dashed border-[var(--line-strong)] bg-elevated/50">
      <div className="h-11 w-11 rounded-full bg-surface flex items-center justify-center text-muted mb-3">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      <p className="text-sm text-muted max-w-sm mt-1">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
