"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, LogIn } from "lucide-react";
import { BrandWordmark, Button, PasswordField, TextField } from "@/components/ui";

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
    <div className="min-h-screen bg-bg flex flex-col items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-[820px] mb-4 flex items-center justify-start">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke toko
        </Link>
      </div>

      <main
        id="main-content"
        className="w-full max-w-[820px] flex flex-col-reverse md:flex-row items-center justify-center"
      >
        {/* Left floating login card */}
        <section className="relative z-10 w-full md:w-[410px] md:-mr-8 rounded-[10px] bg-elevated border border-[var(--line)] shadow-[0_20px_50px_rgba(27,32,48,0.12)] px-7 py-9 sm:px-9 sm:py-10">
          <div className="text-center mb-7">
            <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-ink inline-block">
              Masuk Backoffice
            </h1>
            <div className="mx-auto mt-1.5 h-[2px] w-16 rounded-full bg-accent" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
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

            <div className="pt-2 flex justify-center">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={loading}
                className="min-w-[160px]"
              >
                <LogIn className="h-4 w-4" />
                Masuk
              </Button>
            </div>
          </form>
        </section>

        {/* Right red welcome panel with layered organic gradient waves */}
        <aside className="relative w-full md:w-[420px] min-h-[260px] md:min-h-[470px] -mb-6 md:mb-0 rounded-[10px] overflow-hidden shadow-[0_24px_56px_rgba(27,32,48,0.24)] flex flex-col items-center justify-center px-8 py-12 text-center bg-gradient-to-br from-[#8c1d1d] via-[#b02a2a] to-[#741515]">
          <svg
            aria-hidden="true"
            viewBox="0 0 420 450"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <defs>
              <linearGradient id="webRedWave1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#d13b3b" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#7d1616" stopOpacity="0.95" />
              </linearGradient>
              <linearGradient id="webRedWave2" x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#c93636" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#691111" stopOpacity="0.95" />
              </linearGradient>
              <linearGradient id="webRedWave3" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#e04b4b" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#8c1d1d" stopOpacity="0.1" />
              </linearGradient>
              <filter id="webWaveShadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="8" stdDeviation="16" floodColor="#3b0808" floodOpacity="0.55" />
              </filter>
            </defs>

            {/* Sweeping top-right layered organic shape */}
            <path
              d="M150,-10 C210,85 160,175 265,205 C335,225 385,175 435,120 L435,-10 Z"
              fill="url(#webRedWave1)"
              filter="url(#webWaveShadow)"
            />
            {/* Secondary overlapping curve on right */}
            <path
              d="M435,155 C340,175 305,260 355,335 C380,372 410,388 435,392 Z"
              fill="url(#webRedWave3)"
              filter="url(#webWaveShadow)"
            />
            {/* Bottom-left sweeping organic wave */}
            <path
              d="M-15,310 C80,260 155,330 225,380 C275,415 335,410 435,375 L435,465 L-15,465 Z"
              fill="url(#webRedWave2)"
              filter="url(#webWaveShadow)"
            />
            {/* Subtle bottom depth curve */}
            <path
              d="M-15,395 C75,355 150,415 245,420 C310,424 365,400 435,365 L435,465 L-15,465 Z"
              fill="#5e0f0f"
              opacity="0.45"
            />
          </svg>

          <div className="relative z-10 flex flex-col items-center md:pl-6">
            <BrandWordmark size="lg" align="center" tone="onRed" />
          </div>
        </aside>
      </main>
    </div>
  );
}
