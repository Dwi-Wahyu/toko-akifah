"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { FieldWrapper } from "./TextField";
import { cn } from "./cn";

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  placeholder?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  clearable?: boolean;
  disabled?: boolean;
  className?: string;
  size?: "sm" | "md";
  ariaLabel?: string;
}

export function Select({
  value,
  onChange,
  options,
  label,
  hint,
  error,
  required,
  placeholder = "Pilih opsi...",
  searchable = false,
  searchPlaceholder = "Cari opsi...",
  clearable = false,
  disabled = false,
  className,
  size = "md",
  ariaLabel,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const id = React.useId();

  const selected = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.description?.toLowerCase().includes(q)
    );
  }, [options, query]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setQuery("");
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleOutside);
      if (searchable) {
        setTimeout(() => searchRef.current?.focus(), 20);
      }
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open, searchable]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === "Escape") {
      setOpen(false);
      setQuery("");
      return;
    }
    if (!open && (e.key === "Enter" || e.key === " " || e.key === "ArrowDown")) {
      e.preventDefault();
      setOpen(true);
      setActiveIndex(Math.max(0, filtered.findIndex((o) => o.value === value)));
      return;
    }
    if (!open) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => Math.min(filtered.length - 1, prev + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(0, prev - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filtered[activeIndex];
      if (target && !target.disabled) {
        onChange(target.value);
        setOpen(false);
        setQuery("");
      }
    }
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
      <div ref={containerRef} className="relative w-full" onKeyDown={handleKeyDown}>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={`${id}-listbox`}
          aria-label={ariaLabel || label || placeholder}
          disabled={disabled}
          onClick={() => {
            if (disabled) return;
            setOpen((prev) => !prev);
            setQuery("");
          }}
          className={cn(
            "flex items-center justify-between gap-2 w-full rounded-[4px] bg-elevated border px-3 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60 disabled:cursor-not-allowed",
            size === "sm" ? "h-9 text-sm" : "h-11 text-[15px]",
            error
              ? "border-danger"
              : open
                ? "border-accent ring-1 ring-accent"
                : "border-[var(--line-strong)] hover:border-ink/50"
          )}
        >
          <span
            className={cn(
              "truncate",
              selected ? "text-ink font-normal" : "text-muted/80"
            )}
          >
            {selected ? selected.label : placeholder}
          </span>
          <span className="flex items-center gap-1 shrink-0">
            {clearable && selected && !disabled && (
              <span
                role="button"
                tabIndex={-1}
                aria-label="Hapus pilihan"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange("");
                }}
                className="p-0.5 text-muted hover:text-ink rounded-[4px]"
              >
                <X className="h-3.5 w-3.5" />
              </span>
            )}
            <ChevronDown
              className={cn(
                "h-4 w-4 text-muted transition-transform duration-150",
                open && "rotate-180"
              )}
            />
          </span>
        </button>

        {open && (
          <div className="absolute z-50 mt-1.5 w-full rounded-[6px] bg-elevated border border-[var(--line-strong)] shadow-[0_12px_30px_rgba(27,32,48,0.12)] overflow-hidden">
            {searchable && (
              <div className="flex items-center gap-2 px-3 py-2 border-b border-[var(--line)] bg-bg/60">
                <Search className="h-3.5 w-3.5 text-muted shrink-0" />
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(0);
                  }}
                  placeholder={searchPlaceholder}
                  className="w-full bg-transparent text-sm text-ink placeholder:text-muted/70 focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Bersihkan pencarian"
                    className="text-muted hover:text-ink cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}

            <ul
              id={`${id}-listbox`}
              role="listbox"
              className="max-h-60 overflow-y-auto py-1"
            >
              {filtered.length === 0 ? (
                <li className="px-3 py-4 text-center text-sm text-muted">
                  Tidak ada opsi yang cocok.
                </li>
              ) : (
                filtered.map((opt, idx) => {
                  const isSelected = opt.value === value;
                  const isActive = idx === activeIndex;
                  return (
                    <li
                      key={opt.value}
                      role="option"
                      aria-selected={isSelected}
                      aria-disabled={opt.disabled}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        if (opt.disabled) return;
                        onChange(opt.value);
                        setOpen(false);
                        setQuery("");
                      }}
                      className={cn(
                        "flex items-center justify-between gap-2 px-3 py-2.5 text-sm cursor-pointer transition-colors",
                        opt.disabled && "opacity-45 cursor-not-allowed",
                        isActive && !opt.disabled && "bg-surface",
                        isSelected && "text-accent font-medium"
                      )}
                    >
                      <div className="min-w-0">
                        <div className="truncate">{opt.label}</div>
                        {opt.description && (
                          <div className="text-[12px] text-muted truncate">
                            {opt.description}
                          </div>
                        )}
                      </div>
                      {isSelected && <Check className="h-4 w-4 text-accent shrink-0" />}
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        )}
      </div>
    </FieldWrapper>
  );
}
