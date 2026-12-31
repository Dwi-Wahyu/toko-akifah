"use client";

import React from "react";
import { Check } from "lucide-react";
import { cn } from "./cn";

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

export function Checkbox({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className,
}: CheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "group flex items-start gap-2.5 text-left cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[4px] disabled:opacity-55 disabled:cursor-not-allowed",
        className
      )}
    >
      <span
        className={cn(
          "mt-0.5 h-5 w-5 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors duration-150",
          checked
            ? "bg-accent border-accent text-white"
            : "bg-elevated border-[var(--line-strong)] group-hover:border-ink/60"
        )}
      >
        {checked && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
      </span>
      <span className="flex flex-col">
        <span className="text-[14px] font-medium text-ink leading-snug">{label}</span>
        {description && (
          <span className="text-[13px] text-muted leading-snug mt-0.5">
            {description}
          </span>
        )}
      </span>
    </button>
  );
}

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className,
}: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "flex items-center justify-between gap-4 w-full text-left cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[4px] disabled:opacity-55 disabled:cursor-not-allowed",
        className
      )}
    >
      <span className="flex flex-col min-w-0">
        <span className="text-[14px] font-medium text-ink leading-snug">{label}</span>
        {description && (
          <span className="text-[13px] text-muted leading-snug mt-0.5">
            {description}
          </span>
        )}
      </span>
      <span
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-150",
          checked
            ? "bg-accent border-accent"
            : "bg-surface border-[var(--line-strong)]"
        )}
      >
        <span
          className={cn(
            "inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-150",
            checked ? "translate-x-6" : "translate-x-1"
          )}
        />
      </span>
    </button>
  );
}

export interface RadioOption<T extends string> {
  value: T;
  label: string;
  description?: string;
}

export interface RadioGroupProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: RadioOption<T>[];
  label?: string;
  orientation?: "horizontal" | "vertical";
  className?: string;
}

export function RadioGroup<T extends string>({
  value,
  onChange,
  options,
  label,
  orientation = "horizontal",
  className,
}: RadioGroupProps<T>) {
  return (
    <div className={cn("flex flex-col gap-2 w-full", className)} role="radiogroup" aria-label={label}>
      {label && (
        <span className="text-[13px] font-medium text-ink select-none">{label}</span>
      )}
      <div
        className={cn(
          "grid gap-2",
          orientation === "horizontal"
            ? options.length === 2
              ? "grid-cols-2"
              : "grid-cols-1 sm:grid-cols-3"
            : "grid-cols-1"
        )}
      >
        {options.map((opt) => {
          const selected = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(opt.value)}
              className={cn(
                "flex items-start gap-2.5 px-3 py-2.5 rounded-[4px] border text-left transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                selected
                  ? "bg-accent-soft border-accent text-ink"
                  : "bg-elevated border-[var(--line-strong)] text-ink hover:bg-surface"
              )}
            >
              <span
                className={cn(
                  "mt-0.5 h-4 w-4 rounded-full border flex items-center justify-center shrink-0",
                  selected ? "border-accent" : "border-ink/40"
                )}
              >
                {selected && <span className="h-2 w-2 rounded-full bg-accent" />}
              </span>
              <span className="flex flex-col min-w-0">
                <span className="text-[14px] font-medium leading-tight">
                  {opt.label}
                </span>
                {opt.description && (
                  <span className="text-[12px] text-muted leading-snug mt-0.5">
                    {opt.description}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
