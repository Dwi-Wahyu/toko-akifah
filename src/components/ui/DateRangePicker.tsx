"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { CalendarRange, ChevronLeft, ChevronRight } from "lucide-react";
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

function formatShort(str: string): string {
  const d = parseIsoDate(str);
  if (!d) return "";
  return `${d.getDate()} ${MONTHS_ID[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
}

export function getCurrentMonthRange(): { from: string; to: string } {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return { from: toIsoDate(start), to: toIsoDate(end) };
}

export interface DateRangePickerProps {
  from: string;
  to: string;
  onChange: (range: { from: string; to: string }) => void;
  label?: string;
  placeholder?: string;
  className?: string;
  align?: "left" | "right";
}

export function DateRangePicker({
  from,
  to,
  onChange,
  label,
  placeholder = "Pilih rentang tanggal",
  className,
  align = "right",
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [pickingEnd, setPickingEnd] = useState(false);
  const [draftFrom, setDraftFrom] = useState(from);
  const [draftTo, setDraftTo] = useState(to);

  const initialDate = parseIsoDate(from) ?? new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const ref = useRef<HTMLDivElement>(null);
  const id = React.useId();

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setPickingEnd(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    const items: Array<{ date: Date; inMonth: boolean }> = [];
    for (let i = firstDay - 1; i >= 0; i -= 1) {
      items.push({ date: new Date(viewYear, viewMonth, -i), inMonth: false });
    }
    for (let d = 1; d <= totalDays; d += 1) {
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

  const handleDayClick = (iso: string) => {
    if (!pickingEnd) {
      setDraftFrom(iso);
      setDraftTo("");
      setPickingEnd(true);
      return;
    }
    let nextFrom = draftFrom;
    let nextTo = iso;
    if (nextTo < nextFrom) {
      [nextFrom, nextTo] = [nextTo, nextFrom];
    }
    setDraftFrom(nextFrom);
    setDraftTo(nextTo);
    setPickingEnd(false);
    onChange({ from: nextFrom, to: nextTo });
    setOpen(false);
  };

  const applyPreset = (range: { from: string; to: string }) => {
    setDraftFrom(range.from);
    setDraftTo(range.to);
    setPickingEnd(false);
    onChange(range);
    setOpen(false);
  };

  const displayLabel =
    from && to
      ? from === to
        ? formatShort(from)
        : `${formatShort(from)} – ${formatShort(to)}`
      : from
        ? `Mulai ${formatShort(from)}`
        : to
          ? `Sampai ${formatShort(to)}`
          : "";

  const activeFrom = open ? draftFrom : from;
  const activeTo = open ? draftTo : to;

  return (
    <FieldWrapper label={label} htmlFor={id} className={className}>
      <div ref={ref} className="relative w-full">
        <button
          id={id}
          type="button"
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => {
            if (!open) {
              setDraftFrom(from);
              setDraftTo(to);
              setPickingEnd(false);
              const d = parseIsoDate(from) ?? new Date();
              setViewYear(d.getFullYear());
              setViewMonth(d.getMonth());
            }
            setOpen((o) => !o);
          }}
          className={cn(
            "flex items-center justify-between gap-2 h-11 w-full rounded-[4px] bg-elevated border px-3 text-[14px] text-left cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
            open
              ? "border-accent ring-1 ring-accent"
              : "border-[var(--line-strong)] hover:border-ink/50"
          )}
        >
          <span
            className={cn(
              "truncate tabular-nums",
              displayLabel ? "text-ink" : "text-muted/80"
            )}
          >
            {displayLabel || placeholder}
          </span>
          <CalendarRange className="h-4 w-4 text-muted shrink-0" />
        </button>

        {open && (
          <div
            role="dialog"
            aria-label="Pilih rentang tanggal"
            className={cn(
              "absolute z-50 mt-1.5 w-[312px] max-w-[92vw] rounded-[6px] bg-elevated border border-[var(--line-strong)] shadow-[0_14px_32px_rgba(27,32,48,0.14)] p-3",
              align === "right" ? "right-0" : "left-0"
            )}
          >
            <div className="mb-2 flex items-center justify-between text-[12px] text-muted px-1">
              <span>
                {pickingEnd
                  ? "Pilih tanggal akhir"
                  : "Pilih tanggal mulai"}
              </span>
              {activeFrom && (
                <span className="tabular-nums text-ink font-medium">
                  {formatShort(activeFrom)}
                  {activeTo ? ` – ${formatShort(activeTo)}` : " – ..."}
                </span>
              )}
            </div>

            <div className="flex items-center justify-between mb-2">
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
                const isStart = Boolean(activeFrom && iso === activeFrom);
                const isEnd = Boolean(activeTo && iso === activeTo);
                const inRange = Boolean(
                  activeFrom && activeTo && iso > activeFrom && iso < activeTo
                );
                const isToday = iso === todayIso;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => handleDayClick(iso)}
                    className={cn(
                      "h-8 w-full rounded-[4px] text-[13px] tabular-nums transition-colors cursor-pointer",
                      isStart || isEnd
                        ? "bg-accent text-white font-semibold"
                        : inRange
                          ? "bg-accent-soft text-accent font-medium"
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

            <div className="mt-3 pt-2.5 border-t border-[var(--line)] flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => applyPreset({ from: todayIso, to: todayIso })}
                className="px-2 py-1 rounded-[4px] text-[12px] bg-surface hover:bg-accent-soft hover:text-accent text-ink cursor-pointer transition-colors"
              >
                Hari ini
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  const start = new Date(now);
                  start.setDate(now.getDate() - 6);
                  applyPreset({ from: toIsoDate(start), to: toIsoDate(now) });
                }}
                className="px-2 py-1 rounded-[4px] text-[12px] bg-surface hover:bg-accent-soft hover:text-accent text-ink cursor-pointer transition-colors"
              >
                7 hari
              </button>
              <button
                type="button"
                onClick={() => applyPreset(getCurrentMonthRange())}
                className="px-2 py-1 rounded-[4px] text-[12px] bg-surface hover:bg-accent-soft hover:text-accent text-ink cursor-pointer transition-colors"
              >
                Bulan ini
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                  const end = new Date(now.getFullYear(), now.getMonth(), 0);
                  applyPreset({ from: toIsoDate(start), to: toIsoDate(end) });
                }}
                className="px-2 py-1 rounded-[4px] text-[12px] bg-surface hover:bg-accent-soft hover:text-accent text-ink cursor-pointer transition-colors"
              >
                Bulan lalu
              </button>
              <button
                type="button"
                onClick={() => applyPreset({ from: "", to: "" })}
                className="px-2 py-1 rounded-[4px] text-[12px] text-muted hover:text-ink cursor-pointer ml-auto"
              >
                Semua
              </button>
            </div>
          </div>
        )}
      </div>
    </FieldWrapper>
  );
}
