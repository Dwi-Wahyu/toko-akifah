"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, LogIn } from "lucide-react";
import { Button, PasswordField, TextField } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal masuk.");
        setLoading(false);
        return;
      }

      if (data.user?.role === "KASIR") {
        router.push("/pos");
      } else {
        router.push("/admin");
      }
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg grid grid-cols-1 lg:grid-cols-12">
      {/* Left photo editorial column */}
      <div className="hidden lg:block lg:col-span-6 relative border-r border-[var(--line)] bg-surface overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/hero-store.jpg"
          alt="Etalase Toko Akifah"
          className="h-full w-full object-cover"
        />
      </div>

      {/* Right login column */}
      <div className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-12">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke toko
          </Link>
        </div>

        <main id="main-content" className="w-full max-w-md mx-auto py-12">
          <div className="flex items-center gap-2.5 mb-6">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-[var(--line-strong)] bg-elevated font-semibold text-sm text-accent">
              TA
            </span>
            <span className="text-lg font-semibold tracking-[-0.02em] text-ink">
              TOKO AKIFAH
            </span>
          </div>

          <h1 className="text-[30px] font-normal tracking-[-0.025em] text-ink leading-tight">
            Masuk backoffice
          </h1>
          <p className="mt-2 text-[15px] text-muted">
            Gunakan akun Owner atau Kasir untuk membuka layar transaksi, stok, dan laporan.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <TextField
              label="Email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@tokoakifah.local"
            />
            <PasswordField
              label="Kata sandi"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
            />

            {error && (
              <div
                role="alert"
                className="rounded-[4px] bg-[var(--danger-soft)] border border-danger/25 px-3.5 py-2.5 text-sm text-danger"
              >
                {error}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={loading}
            >
              <LogIn className="h-4 w-4" />
              Masuk
            </Button>
          </form>
        </main>

        <p className="text-[13px] text-muted text-center lg:text-left">
          Desa Tonrong Rijang, Kec. Baranti, Kab. Sidenreng Rappang
        </p>
      </div>
    </div>
  );
}
