"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";

export function QrisQrPreview({
  qrisString,
  fallbackImageUrl,
  size = 180,
}: {
  qrisString?: string | null;
  fallbackImageUrl?: string | null;
  size?: number;
}) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    const raw = qrisString?.trim();
    if (!raw) {
      const id = window.setTimeout(() => {
        if (active) {
          setDataUrl(null);
          setError(false);
        }
      }, 0);
      return () => {
        active = false;
        window.clearTimeout(id);
      };
    }

    QRCode.toDataURL(raw, {
      width: size * 2,
      margin: 2,
      color: { dark: "#1f1611", light: "#ffffff" },
      errorCorrectionLevel: "M",
    })
      .then((url) => {
        if (!active) return;
        setDataUrl(url);
        setError(false);
      })
      .catch(() => {
        if (!active) return;
        setDataUrl(null);
        setError(true);
      });

    return () => {
      active = false;
    };
  }, [qrisString, size]);

  if (dataUrl) {
    return (
      <div className="inline-flex flex-col items-center gap-1.5 rounded-[6px] bg-white p-2.5 border border-[var(--line)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={dataUrl}
          alt="Kode QRIS Toko"
          style={{ width: size, height: size }}
          className="block rounded-[2px]"
        />
        <span className="text-[11px] font-medium text-neutral-600">
          Scan QRIS untuk membayar
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <p className="text-[13px] text-danger">
        QRIS string tidak dapat dirender menjadi kode QR. Periksa kembali isian string.
      </p>
    );
  }

  if (fallbackImageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={fallbackImageUrl}
        alt="Kode QRIS Toko"
        className="mx-auto max-h-44 object-contain rounded-[4px]"
      />
    );
  }

  return (
    <p className="text-[13px] text-muted">
      QRIS belum diatur. Isi QRIS string atau unggah gambar QRIS di menu Pengaturan Toko.
    </p>
  );
}
