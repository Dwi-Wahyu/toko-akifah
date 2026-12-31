"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { FieldWrapper } from "./TextField";
import { cn } from "./cn";

const MONTHS_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const DAYS_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseIsoDate(str: string): Date | null {
  if (!str) return null;
  const parts = str.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function formatReadable(str: string): string {
  const d = parseIsoDate(str);
  if (!d) return "";
  return `${d.getDate()} ${MONTHS_ID[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
}

export interface DatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (value: string) => void;
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  align?: "left" | "right";
}

export function DatePicker({
  value,
  onChange,
  label,
  hint,
  error,
  required,
  placeholder = "Pilih tanggal",
  disabled = false,
  className,
  align = "left",
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const selectedDate = parseIsoDate(value) ?? new Date();
  const [viewYear, setViewYear] = useState(selectedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedDate.getMonth());
  const ref = useRef<HTMLDivElement>(null);
  const id = React.useId();

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    const items: Array<{ date: Date; inMonth: boolean }> = [];

    for (let i = firstDay - 1; i >= 0; i--) {
      items.push({ date: new Date(viewYear, viewMonth, -i), inMonth: false });
    }
    for (let d = 1; d <= totalDays; d++) {
      items.push({ date: new Date(viewYear, viewMonth, d), inMonth: true });
    }
    while (items.length < 42) {
      const nextDay = items.length - (firstDay + totalDays) + 1;
      items.push({
        date: new Date(viewYear, viewMonth + 1, nextDay),
        inMonth: false,
      });
    }
    return items;
  }, [viewYear, viewMonth]);

  const todayIso = toIsoDate(new Date());

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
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
      <div ref={ref} className="relative w-full">
        <button
          id={id}
          type="button"
          disabled={disabled}
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => {
            if (disabled) return;
            const d = parseIsoDate(value) ?? new Date();
            setViewYear(d.getFullYear());
            setViewMonth(d.getMonth());
            setOpen((o) => !o);
          }}
          className={cn(
            "flex items-center justify-between gap-2 h-11 w-full rounded-[4px] bg-elevated border px-3 text-[15px] text-left cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60",
            error
              ? "border-danger"
              : open
                ? "border-accent ring-1 ring-accent"
                : "border-[var(--line-strong)] hover:border-ink/50"
          )}
        >
          <span className={value ? "text-ink tabular-nums" : "text-muted/80"}>
            {value ? formatReadable(value) : placeholder}
          </span>
          <Calendar className="h-4 w-4 text-muted shrink-0" />
        </button>

        {open && (
          <div
            role="dialog"
            aria-label="Pilih tanggal"
            className={cn(
              "absolute z-50 mt-1.5 w-[290px] rounded-[6px] bg-elevated border border-[var(--line-strong)] shadow-[0_14px_32px_rgba(42,29,23,0.14)] p-3",
              align === "right" ? "right-0" : "left-0"
            )}
          >
            <div className="flex items-center justify-between mb-3">
              <button
                type="button"
                onClick={prevMonth}
                aria-label="Bulan sebelumnya"
                className="h-8 w-8 rounded-[4px] flex items-center justify-center text-ink hover:bg-surface cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-sm font-semibold text-ink">
                {MONTHS_ID[viewMonth]} {viewYear}
              </span>
              <button
                type="button"
                onClick={nextMonth}
                aria-label="Bulan berikutnya"
                className="h-8 w-8 rounded-[4px] flex items-center justify-center text-ink hover:bg-surface cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-0.5 mb-1">
              {DAYS_ID.map((day) => (
                <div
                  key={day}
                  className="text-center text-[11px] font-medium text-muted py-1"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-0.5">
              {cells.map(({ date, inMonth }) => {
                const iso = toIsoDate(date);
                const isSelected = iso === value;
                const isToday = iso === todayIso;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => {
                      onChange(iso);
                      setOpen(false);
                    }}
                    className={cn(
                      "h-8 w-full rounded-[4px] text-[13px] tabular-nums transition-colors cursor-pointer",
                      isSelected
                        ? "bg-accent text-white font-semibold"
                        : isToday
                          ? "border border-accent text-accent font-medium hover:bg-accent-soft"
                          : inMonth
                            ? "text-ink hover:bg-surface"
                            : "text-muted/45 hover:bg-surface/60"
                    )}
                  >
                    {date.getDate()}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-[var(--line)]">
              <button
                type="button"
                onClick={() => {
                  onChange(todayIso);
                  setOpen(false);
                }}
                className="text-[13px] font-medium text-accent hover:underline cursor-pointer"
              >
                Hari ini
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-[13px] text-muted hover:text-ink cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </div>
    </FieldWrapper>
  );
}
