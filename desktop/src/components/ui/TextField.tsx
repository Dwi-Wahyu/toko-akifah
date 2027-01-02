"use client";

import React, { useState } from "react";
import { Eye, EyeOff, Search, X } from "lucide-react";
import { cn } from "./cn";

interface FieldWrapperProps {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  htmlFor?: string;
  className?: string;
  children: React.ReactNode;
}

export function FieldWrapper({
  label,
  hint,
  error,
  required,
  htmlFor,
  className,
  children,
}: FieldWrapperProps) {
  return (
    <div
      data-field-error={error ? "true" : undefined}
      className={cn("flex flex-col gap-1.5 w-full", className)}
    >
      {label && (
        <label
          htmlFor={htmlFor}
          className="text-[13px] font-medium text-ink flex items-center gap-1 select-none"
        >
          {label}
          {required && <span className="text-danger">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-[13px] text-danger leading-snug" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[13px] text-muted leading-snug">{hint}</p>
      ) : null}
    </div>
  );
}

export interface TextFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
  clearable?: boolean;
  onClear?: () => void;
  wrapperClassName?: string;
}

export const TextField = React.forwardRef<HTMLInputElement, TextFieldProps>(
  function TextField(
    {
      label,
      hint,
      error,
      required,
      id,
      leftIcon,
      rightSlot,
      clearable,
      onClear,
      value,
      className,
      wrapperClassName,
      disabled,
      ...props
    },
    ref
  ) {
    const generatedId = React.useId();
    const inputId = id || generatedId;
    const hasValue = value !== undefined && String(value).length > 0;

    return (
      <FieldWrapper
        label={label}
        hint={hint}
        error={error}
        required={required}
        htmlFor={inputId}
        className={wrapperClassName}
      >
        <div
          className={cn(
            "group flex items-center gap-2 h-11 w-full rounded-[4px] bg-elevated border px-3 transition-colors duration-150",
            error
              ? "border-danger focus-within:border-danger"
              : "border-[var(--line-strong)] hover:border-ink/50 focus-within:border-accent focus-within:ring-1 focus-within:ring-accent",
            disabled && "opacity-60 cursor-not-allowed bg-surface"
          )}
        >
          {leftIcon && (
            <span className="text-muted shrink-0 flex items-center">{leftIcon}</span>
          )}
          <input
            ref={ref}
            id={inputId}
            value={value}
            disabled={disabled}
            required={required}
            aria-invalid={Boolean(error)}
            className={cn(
              "w-full h-full bg-transparent text-[15px] text-ink placeholder:text-muted/75 focus:outline-none appearance-none disabled:cursor-not-allowed",
              className
            )}
            {...props}
          />
          {clearable && hasValue && !disabled && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Hapus teks"
              className="p-1 text-muted hover:text-ink rounded-[4px] cursor-pointer shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          {rightSlot && <div className="shrink-0 flex items-center">{rightSlot}</div>}
        </div>
      </FieldWrapper>
    );
  }
);

export const PasswordField = React.forwardRef<
  HTMLInputElement,
  Omit<TextFieldProps, "type" | "rightSlot">
>(function PasswordField(props, ref) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      ref={ref}
      type={visible ? "text" : "password"}
      rightSlot={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
          className="p-1.5 text-muted hover:text-ink rounded-[4px] cursor-pointer transition-colors"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      }
      {...props}
    />
  );
});

export const SearchField = React.forwardRef<
  HTMLInputElement,
  Omit<TextFieldProps, "leftIcon" | "type">
>(function SearchField({ value, onClear, placeholder = "Cari...", ...props }, ref) {
  return (
    <TextField
      ref={ref}
      type="text"
      role="searchbox"
      autoComplete="off"
      value={value}
      placeholder={placeholder}
      leftIcon={<Search className="h-4 w-4" />}
      clearable={Boolean(onClear)}
      onClear={onClear}
      {...props}
    />
  );
});

export interface TextAreaFieldProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  wrapperClassName?: string;
}

export const TextAreaField = React.forwardRef<
  HTMLTextAreaElement,
  TextAreaFieldProps
>(function TextAreaField(
  { label, hint, error, required, id, rows = 3, className, wrapperClassName, disabled, ...props },
  ref
) {
  const generatedId = React.useId();
  const areaId = id || generatedId;

  return (
    <FieldWrapper
      label={label}
      hint={hint}
      error={error}
      required={required}
      htmlFor={areaId}
      className={wrapperClassName}
    >
      <textarea
        ref={ref}
        id={areaId}
        rows={rows}
        disabled={disabled}
        required={required}
        aria-invalid={Boolean(error)}
        className={cn(
          "w-full rounded-[4px] bg-elevated border px-3 py-2.5 text-[15px] text-ink placeholder:text-muted/75 focus:outline-none transition-colors duration-150 resize-y appearance-none",
          error
            ? "border-danger focus:border-danger"
            : "border-[var(--line-strong)] hover:border-ink/50 focus:border-accent focus:ring-1 focus:ring-accent",
          disabled && "opacity-60 cursor-not-allowed bg-surface",
          className
        )}
        {...props}
      />
    </FieldWrapper>
  );
});
