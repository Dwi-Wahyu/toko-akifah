"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  ClipboardCheck,
  CloudOff,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Receipt,
  RefreshCw,
  Settings,
  ShoppingCart,
  Tags,
  Wallet,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import type { UserRole } from "@/generated/prisma/client";
import { Badge, Button, cn } from "@/components/ui";
import {
  OfflineSyncProvider,
  useOfflineSync,
} from "@/components/pwa/OfflineSyncProvider";

export interface ShellUser {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  ownerOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, ownerOnly: true },
  { href: "/pos", label: "Kasir POS", icon: ShoppingCart },
  { href: "/admin/transactions", label: "Transaksi", icon: Receipt },
  { href: "/admin/products", label: "Produk & Stok", icon: Package },
  { href: "/admin/categories", label: "Kategori", icon: Tags, ownerOnly: true },
  { href: "/admin/purchases", label: "Belanja & Beban", icon: Wallet, ownerOnly: true },
  { href: "/admin/opname", label: "Stok Opname", icon: ClipboardCheck, ownerOnly: true },
  { href: "/admin/settings", label: "Pengaturan", icon: Settings, ownerOnly: true },
];

export function AdminShell({
  user,
  storeName = "TOKO AKIFAH",
  children,
}: {
  user: ShellUser;
  storeName?: string;
  children: React.ReactNode;
}) {
  return (
    <OfflineSyncProvider>
      <AdminShellInner user={user} storeName={storeName}>
        {children}
      </AdminShellInner>
    </OfflineSyncProvider>
  );
}

function AdminShellInner({
  user,
  storeName = "TOKO AKIFAH",
  children,
}: {
  user: ShellUser;
  storeName?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { isOnline, outbox, syncing, syncAll, openQueueModal } = useOfflineSync();

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.ownerOnly || user.role === "OWNER"
  );

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const navContent = (
    <div className="flex flex-col h-full bg-surface border-r border-[var(--line)]">
      <div className="h-[64px] px-4 border-b border-[var(--line)] flex items-center justify-between gap-2 shrink-0">
        <Link href={user.role === "OWNER" ? "/admin" : "/pos"} className="flex items-center min-w-0">
          <span className="text-[16px] font-semibold tracking-[-0.02em] text-ink truncate">
            {storeName}
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Tutup navigasi"
          className="lg:hidden h-9 w-9 rounded-[4px] flex items-center justify-center text-muted hover:text-ink cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {visibleItems.map((item) => {
          const active =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center gap-2.5 px-3 h-10 rounded-[4px] text-[14px] font-medium transition-colors",
                active
                  ? "bg-elevated text-accent border border-[var(--line)]"
                  : "text-ink/80 hover:bg-bg/70 hover:text-ink border border-transparent"
              )}
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[var(--line)] space-y-2 shrink-0">
        {/* Global Offline Sync Widget */}
        <div className="rounded-[6px] bg-elevated border border-[var(--line)] p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[12px]">
            <span className="inline-flex items-center gap-1.5 font-medium text-ink">
              {isOnline ? (
                <>
                  <Wifi className="h-3.5 w-3.5 text-accent" /> Online
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5 text-warning" /> Offline
                </>
              )}
            </span>
            {outbox.length > 0 && (
              <button
                type="button"
                onClick={openQueueModal}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-warning hover:underline cursor-pointer tabular-nums"
              >
                <CloudOff className="h-3 w-3" />
                {outbox.length} antrean
              </button>
            )}
          </div>
          <Button
            variant={outbox.length > 0 ? "primary" : "subtle"}
            size="sm"
            fullWidth
            loading={syncing}
            disabled={!isOnline}
            onClick={() => void syncAll()}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Sinkronisasi
          </Button>
        </div>

        <Link
          href="/"
          target="_blank"
          className="flex items-center justify-between gap-2 px-3 h-9 rounded-[4px] text-[13px] font-medium text-muted hover:text-ink hover:bg-bg/60 transition-colors"
        >
          <span>Lihat landing page</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>

        <div className="rounded-[6px] bg-elevated border border-[var(--line)] p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-semibold text-ink truncate">
              {user.name}
            </p>
            <Badge tone={user.role === "OWNER" ? "success" : "neutral"}>
              {user.role === "OWNER" ? "Owner" : "Kasir"}
            </Badge>
          </div>
          <p className="text-[12px] text-muted truncate mt-0.5">{user.email}</p>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-2.5 flex items-center gap-1.5 text-[13px] font-medium text-danger hover:underline cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar akun
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-bg text-ink">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[240px] shrink-0 sticky top-0 h-screen">
        {navContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-ink/45 anim-overlay"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-[260px] max-w-[85vw] h-full z-10 anim-sidebar">
            {navContent}
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 h-[56px] bg-bg border-b border-[var(--line)] px-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Buka menu navigasi"
            className="h-9 w-9 rounded-[4px] border border-[var(--line-strong)] bg-elevated flex items-center justify-center text-ink cursor-pointer"
          >
            <Menu className="h-4.5 w-4.5" />
          </button>
          <span className="text-[15px] font-semibold tracking-[-0.01em] truncate">
            {storeName}
          </span>
          <Badge tone={user.role === "OWNER" ? "success" : "neutral"}>
            {user.role === "OWNER" ? "Owner" : "Kasir"}
          </Badge>
        </header>

        <main id="main-content" className="flex-1 min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
