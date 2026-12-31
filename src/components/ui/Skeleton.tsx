import React from "react";
import { cn } from "./cn";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-[4px] bg-surface border border-[var(--line)]/60",
        className
      )}
    />
  );
}

export function TablePageSkeleton() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1400px]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--line)] pb-5">
        <div className="space-y-2">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <Skeleton className="h-11 w-36" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <Skeleton className="h-11 md:col-span-6" />
        <Skeleton className="h-11 md:col-span-3" />
        <Skeleton className="h-11 md:col-span-3" />
      </div>
      <div className="rounded-[6px] border border-[var(--line)] bg-elevated p-4 space-y-3">
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={i} className="h-11 w-full" />
        ))}
      </div>
    </div>
  );
}
