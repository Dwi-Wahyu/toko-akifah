"use client";

import React, { useMemo, useState } from "react";
import { Barcode, Keyboard, RefreshCw } from "lucide-react";
import { encodeBarcode, generateEan13Barcode } from "@shared/barcode";
import { Button } from "./Button";
import { TextField } from "./TextField";
import { cn } from "./cn";

export interface BarcodeFieldProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  existingBarcodes?: Array<string | null | undefined>;
  className?: string;
}

export function BarcodeField({
  label = "Barcode",
  value,
  onChange,
  existingBarcodes,
  className,
}: BarcodeFieldProps) {
  const [manualOpen, setManualOpen] = useState(false);

  const encoded = useMemo(() => encodeBarcode(value), [value]);

  const handleGenerate = () => {
    const next = generateEan13Barcode(existingBarcodes);
    onChange(next);
  };

  return (
    <div className={cn("flex flex-col gap-1.5 w-full", className)}>
      <div className="flex items-center justify-between gap-2">
        <label className="text-[13px] font-medium text-ink select-none">
          {label}
        </label>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleGenerate}
            className="h-7 px-2.5 text-[12px]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Generate
          </Button>
          <Button
            type="button"
            variant={manualOpen ? "primary" : "subtle"}
            size="sm"
            onClick={() => setManualOpen((prev) => !prev)}
            className="h-7 px-2.5 text-[12px]"
          >
            <Keyboard className="h-3.5 w-3.5" />
            {manualOpen ? "Tutup manual" : "Isi manual"}
          </Button>
        </div>
      </div>

      {manualOpen && (
        <TextField
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Scan atau ketik kode barcode..."
          clearable={Boolean(value)}
          onClear={() => onChange("")}
        />
      )}

      {encoded ? (
        <div className="rounded-[6px] border border-[var(--line-strong)] bg-white px-4 py-3 flex flex-col items-center justify-center gap-1">
          <svg
            viewBox={`0 0 ${encoded.totalWidth + 16} 56`}
            className="w-full max-w-[260px] h-[56px]"
            role="img"
            aria-label={`Barcode ${encoded.value}`}
            shapeRendering="crispEdges"
          >
            <rect
              x={0}
              y={0}
              width={encoded.totalWidth + 16}
              height={56}
              fill="#FFFFFF"
            />
            {encoded.bars.map((bar, idx) => (
              <rect
                key={`${bar.x}-${idx}`}
                x={bar.x + 8}
                y={4}
                width={bar.width}
                height={encoded.format === "EAN13" && bar.tall ? 50 : 44}
                fill="#111111"
              />
            ))}
          </svg>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[13px] font-semibold tracking-[0.14em] text-[#111111] tabular-nums">
              {encoded.value}
            </span>
            <span className="text-[10px] font-medium uppercase tracking-wide text-[#666666] bg-[#F3F4F6] px-1.5 py-0.5 rounded">
              {encoded.format}
            </span>
          </div>
        </div>
      ) : (
        <div className="rounded-[6px] border border-dashed border-[var(--line-strong)] bg-surface/60 px-4 py-3 flex items-center justify-center gap-2 text-[13px] text-muted min-h-[68px]">
          <Barcode className="h-4 w-4 shrink-0" />
          <span>Belum ada barcode. Klik Generate untuk membuat otomatis.</span>
        </div>
      )}
    </div>
  );
}
