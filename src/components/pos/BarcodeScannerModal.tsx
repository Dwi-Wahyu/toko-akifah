"use client";

import React, { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { CameraOff } from "lucide-react";
import { Button, Modal } from "@/components/ui";

export function BarcodeScannerModal({
  open,
  onClose,
  onDetected,
}: {
  open: boolean;
  onClose: () => void;
  onDetected: (code: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  const lastCodeRef = useRef<string>("");

  useEffect(() => {
    if (!open) return;

    let active = true;
    let controls: { stop: () => void } | null = null;
    lastCodeRef.current = "";

    const startScanner = async () => {
      try {
        setError("");
        const reader = new BrowserMultiFormatReader();
        if (!videoRef.current) return;

        controls = await reader.decodeFromVideoDevice(
          undefined,
          videoRef.current,
          (result) => {
            if (!active || !result) return;
            const code = result.getText().trim();
            if (code && code !== lastCodeRef.current) {
              lastCodeRef.current = code;
              onDetected(code);
              onClose();
            }
          }
        );
      } catch (err) {
        if (!active) return;
        console.error("Camera scanner error:", err);
        setError(
          "Kamera tidak dapat diakses. Pastikan izin kamera aktif dan halaman berjalan lewat HTTPS atau localhost."
        );
      }
    };

    void startScanner();

    return () => {
      active = false;
      try {
        controls?.stop();
      } catch {
        // ignore stop errors
      }
    };
  }, [open, onClose, onDetected]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Scan barcode dengan kamera"
      description="Arahkan kamera ke barcode produk. Pemindaian akan otomatis menambahkan barang ke keranjang."
      size="sm"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Tutup
        </Button>
      }
    >
      {error ? (
        <div className="rounded-[6px] border border-[var(--line)] bg-surface p-6 text-center space-y-2">
          <CameraOff className="h-7 w-7 text-danger mx-auto" />
          <p className="text-sm text-ink">{error}</p>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-[6px] bg-ink aspect-[4/3] border border-[var(--line-strong)]">
          <video
            ref={videoRef}
            className="h-full w-full object-cover"
            muted
            playsInline
          />
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="w-[72%] h-[42%] border-2 border-[#7fb3e8] rounded-[6px]" />
          </div>
        </div>
      )}
    </Modal>
  );
}
