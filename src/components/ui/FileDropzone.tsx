"use client";

import React, { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import { FieldWrapper } from "./TextField";
import { cn } from "./cn";

export interface FileDropzoneProps {
  value?: string | null;
  onChange: (url: string | null) => void;
  folder: "products" | "receipts" | "store" | "qris";
  label?: string;
  hint?: string;
  error?: string;
  className?: string;
  aspect?: "square" | "wide";
}

export function FileDropzone({
  value,
  onChange,
  folder,
  label,
  hint = "Format JPG, PNG, atau WebP. Maks 5 MB.",
  error: externalError,
  className,
  aspect = "wide",
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const error = externalError || localError;

  const uploadFile = async (file: File) => {
    setLocalError(null);
    if (!file.type.startsWith("image/")) {
      setLocalError("Hanya file gambar yang diperbolehkan.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setLocalError("Ukuran gambar maksimal 5 MB.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", folder);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mengunggah gambar.");
      }
      onChange(data.url);
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : "Gagal mengunggah gambar."
      );
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const openPicker = () => {
    if (!uploading) inputRef.current?.click();
  };

  return (
    <FieldWrapper label={label} hint={hint} error={error || undefined} className={className}>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void uploadFile(file);
        }}
      />

      {value ? (
        <div
          className={cn(
            "relative overflow-hidden rounded-[6px] border border-[var(--line-strong)] bg-surface group",
            aspect === "square" ? "aspect-square max-w-[200px]" : "aspect-[16/10]"
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value}
            alt="Pratinjau gambar"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-ink/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={openPicker}
              disabled={uploading}
              className="h-9 px-3 rounded-[4px] bg-elevated text-ink text-sm font-medium flex items-center gap-1.5 cursor-pointer hover:bg-white"
            >
              <Upload className="h-3.5 w-3.5" />
              Ganti
            </button>
            <button
              type="button"
              onClick={() => onChange(null)}
              aria-label="Hapus gambar"
              className="h-9 w-9 rounded-[4px] bg-danger text-white flex items-center justify-center cursor-pointer hover:brightness-90"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={openPicker}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) void uploadFile(file);
          }}
          disabled={uploading}
          className={cn(
            "flex flex-col items-center justify-center gap-2 w-full rounded-[6px] border border-dashed px-4 py-6 text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
            dragging
              ? "border-accent bg-accent-soft"
              : "border-[var(--line-strong)] bg-elevated hover:bg-surface/80",
            aspect === "square" ? "aspect-square max-w-[200px]" : "min-h-[132px]"
          )}
        >
          {uploading ? (
            <>
              <Loader2 className="h-6 w-6 text-accent animate-spin" />
              <span className="text-sm font-medium text-ink">
                Mengunggah ke Cloudflare R2...
              </span>
            </>
          ) : (
            <>
              <span className="h-10 w-10 rounded-full bg-surface flex items-center justify-center text-ink">
                <ImagePlus className="h-5 w-5" />
              </span>
              <span className="text-sm font-medium text-ink">
                Klik atau seret foto ke sini
              </span>
              <span className="text-[12px] text-muted">
                Otomatis tersimpan di bucket R2
              </span>
            </>
          )}
        </button>
      )}
    </FieldWrapper>
  );
}
