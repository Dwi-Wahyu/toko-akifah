import React from "react";
import { Skeleton } from "@/components/ui/Skeleton";

export default function PosLoading() {
  return (
    <div className="h-[calc(100vh-56px)] lg:h-screen flex flex-col lg:flex-row overflow-hidden">
      <div className="flex-1 p-4 md:p-6 space-y-4 overflow-hidden">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-7 w-32" />
            <Skeleton className="h-4 w-64 max-w-full" />
          </div>
          <Skeleton className="h-9 w-28" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_200px] gap-2.5">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5 pt-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-[6px] border border-[var(--line)] bg-elevated p-3 space-y-2.5">
              <Skeleton className="aspect-[4/3] w-full" />
              <Skeleton className="h-3.5 w-16" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-5 w-1/2" />
            </div>
          ))}
        </div>
      </div>
      <div className="hidden lg:flex w-[370px] xl:w-[400px] border-l border-[var(--line)] bg-elevated p-4 flex-col justify-between">
        <div className="space-y-3">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    </div>
  );
}
