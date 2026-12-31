"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "./cn";

type ToastKind = "success" | "error" | "info";

interface ToastItem {
  id: string;
  kind: ToastKind;
  message: string;
}

interface ToastContextValue {
  showToast: (message: string, kind?: ToastKind) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {},
});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const remove = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, kind: ToastKind = "success") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, kind, message }]);
      setTimeout(() => remove(id), 3800);
    },
    [remove]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-[6px] border shadow-[0_10px_28px_rgba(42,29,23,0.18)] text-sm font-medium",
              t.kind === "success" && "bg-inv-bg text-inv-ink border-inv-line",
              t.kind === "error" && "bg-danger text-white border-transparent",
              t.kind === "info" && "bg-elevated text-ink border-[var(--line-strong)]"
            )}
          >
            {t.kind === "success" && (
              <CheckCircle2 className="h-4.5 w-4.5 text-[#8fd17f] shrink-0 mt-0.5" />
            )}
            {t.kind === "error" && (
              <AlertCircle className="h-4.5 w-4.5 text-white shrink-0 mt-0.5" />
            )}
            {t.kind === "info" && (
              <Info className="h-4.5 w-4.5 text-accent shrink-0 mt-0.5" />
            )}
            <span className="flex-1 leading-snug">{t.message}</span>
            <button
              type="button"
              onClick={() => remove(t.id)}
              aria-label="Tutup notifikasi"
              className="opacity-70 hover:opacity-100 cursor-pointer shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
