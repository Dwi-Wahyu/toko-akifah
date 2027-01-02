"use client";

import React from "react";
import { Minus, Plus } from "lucide-react";
import { FieldWrapper } from "./TextField";
import { cn } from "./cn";

export interface NumberStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  hint?: string;
  error?: string;
  size?: "sm" | "md";
  fullWidth?: boolean;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function NumberStepper({
  value,
  onChange,
  min = 0,
  max = 999999,
  step = 1,
  label,
  hint,
  error,
  size = "md",
  fullWidth = false,
  disabled = false,
  className,
  ariaLabel,
}: NumberStepperProps) {
  const clamp = (n: number) => Math.max(min, Math.min(max, n));

  const handleTextChange = (raw: string) => {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      onChange(min);
      return;
    }
    onChange(clamp(parseInt(cleaned, 10)));
  };

  const hClass = size === "sm" ? "h-8" : "h-11";
  const btnClass = size === "sm" ? "w-8 h-8" : "w-10 h-11";

  const control = (
    <div
      className={cn(
        fullWidth ? "flex w-full" : "inline-flex",
        "items-center rounded-[4px] bg-elevated border border-[var(--line-strong)] overflow-hidden focus-within:border-accent focus-within:ring-1 focus-within:ring-accent",
        hClass,
        disabled && "opacity-55 pointer-events-none",
        className
      )}
      role="group"
      aria-label={ariaLabel || label || "Pengatur jumlah"}
    >
      <button
        type="button"
        onClick={() => onChange(clamp(value - step))}
        disabled={disabled || value <= min}
        aria-label="Kurangi"
        className={cn(
          btnClass,
          "flex items-center justify-center text-ink hover:bg-surface disabled:opacity-35 transition-colors cursor-pointer shrink-0 border-r border-[var(--line)]"
        )}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <input
        type="text"
        inputMode="numeric"
        value={String(value)}
        onChange={(e) => handleTextChange(e.target.value)}
        aria-label={ariaLabel || label || "Nilai"}
        className={cn(
          "bg-transparent text-center font-medium text-ink tabular-nums focus:outline-none",
          fullWidth ? "flex-1 min-w-0" : size === "sm" ? "w-10" : "w-14",
          size === "sm" ? "text-sm" : "text-[15px]"
        )}
      />
      <button
        type="button"
        onClick={() => onChange(clamp(value + step))}
        disabled={disabled || value >= max}
        aria-label="Tambah"
        className={cn(
          btnClass,
          "flex items-center justify-center text-ink hover:bg-surface disabled:opacity-35 transition-colors cursor-pointer shrink-0 border-l border-[var(--line)]"
        )}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );

  if (!label && !hint && !error) return control;

  return (
    <FieldWrapper label={label} hint={hint} error={error}>
      {control}
    </FieldWrapper>
  );
}

export interface CurrencyFieldProps {
  value: number;
  onChange: (value: number) => void;
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  quickAmounts?: number[];
}

export function CurrencyField({
  value,
  onChange,
  label,
  hint,
  error,
  required,
  disabled,
  placeholder = "0",
  className,
  quickAmounts,
}: CurrencyFieldProps) {
  const id = React.useId();
  const formatted = value > 0 ? new Intl.NumberFormat("id-ID").format(value) : "";

  const handleChange = (raw: string) => {
    const digits = raw.replace(/\D/g, "");
    onChange(digits ? parseInt(digits, 10) : 0);
  };

  return (
    <FieldWrapper
      label={label}
      hint={hint}
      error={error}
      required={required}
      htmlFor={id}
      className={className}
    >
      <div
        className={cn(
          "flex items-center h-11 rounded-[4px] bg-elevated border px-3 gap-2 transition-colors",
          error
            ? "border-danger"
            : "border-[var(--line-strong)] focus-within:border-accent focus-within:ring-1 focus-within:ring-accent",
          disabled && "opacity-60 bg-surface"
        )}
      >
        <span className="text-sm font-medium text-muted select-none">Rp</span>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          disabled={disabled}
          value={formatted}
          onChange={(e) => handleChange(e.target.value)}
          placeholder={placeholder}
          className="w-full h-full bg-transparent text-[15px] font-medium text-ink tabular-nums placeholder:text-muted/60 focus:outline-none"
        />
      </div>
      {quickAmounts && quickAmounts.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {quickAmounts.map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => onChange(amt)}
              className={cn(
                "px-2.5 py-1 text-[13px] font-medium tabular-nums rounded-[4px] border transition-colors cursor-pointer",
                value === amt
                  ? "bg-accent text-white border-accent"
                  : "bg-surface text-ink border-[var(--line)] hover:bg-[var(--surface-hover)]"
              )}
            >
              Rp {new Intl.NumberFormat("id-ID").format(amt)}
            </button>
          ))}
        </div>
      )}
    </FieldWrapper>
  );
}
