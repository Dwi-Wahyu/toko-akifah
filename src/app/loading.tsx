import React from "react";
import { Skeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div className="min-h-screen bg-bg">
      <div className="h-[72px] border-b border-[var(--line)]">
        <div className="wrap h-full flex items-center justify-between">
          <Skeleton className="h-6 w-36" />
          <div className="flex gap-4">
            <Skeleton className="hidden md:block h-5 w-16" />
            <Skeleton className="hidden md:block h-5 w-16" />
            <Skeleton className="h-10 w-28" />
          </div>
        </div>
      </div>
      <Skeleton className="h-[520px] w-full rounded-none" />
      <div className="wrap py-16 space-y-6">
        <div className="flex justify-between gap-4">
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-11 w-72" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="space-y-3 border border-[var(--line)] bg-elevated p-3">
              <Skeleton className="aspect-[4/3] w-full" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-8 w-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
