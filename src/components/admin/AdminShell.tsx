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
  PanelLeftClose,
  PanelLeftOpen,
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
import { Badge, BrandWordmark, Button, cn } from "@/components/ui";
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
  storeName = "AKIFAH MART",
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
  storeName = "AKIFAH MART",
  children,
}: {
  user: ShellUser;
  storeName?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("akifah_sidebar_collapsed") === "1";
  });
  const { isOnline, outbox, syncing, syncAll, openQueueModal } = useOfflineSync();

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem("akifah_sidebar_collapsed", next ? "1" : "0");
      }
      return next;
    });
  };

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.ownerOnly || user.role === "OWNER"
  );

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const renderNavContent = (collapsed: boolean) => (
    <div className="flex flex-col h-full bg-surface border-r border-[var(--line)]">
      <div
        className={cn(
          "h-[68px] border-b border-[var(--line)] flex items-center shrink-0",
          collapsed ? "px-2 justify-center" : "px-4 justify-between gap-2"
        )}
      >
        {!collapsed && (
          <Link
            href={user.role === "OWNER" ? "/admin" : "/pos"}
            className="flex items-center min-w-0"
            aria-label={storeName}
          >
            <BrandWordmark size="md" align="center" />
          </Link>
        )}
        <button
          type="button"
          onClick={toggleSidebarCollapsed}
          aria-label={collapsed ? "Perluas sidebar" : "Minimalkan sidebar"}
          title={collapsed ? "Perluas sidebar" : "Minimalkan sidebar"}
          className="hidden lg:flex h-9 w-9 rounded-[4px] items-center justify-center text-muted hover:text-ink hover:bg-bg/70 cursor-pointer shrink-0 transition-colors"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4.5 w-4.5" />
          ) : (
            <PanelLeftClose className="h-4.5 w-4.5" />
          )}
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Tutup navigasi"
          className="lg:hidden h-9 w-9 rounded-[4px] flex items-center justify-center text-muted hover:text-ink cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className={cn("flex-1 overflow-y-auto space-y-1", collapsed ? "p-2" : "p-3")}>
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
              title={collapsed ? item.label : undefined}
              aria-label={collapsed ? item.label : undefined}
              className={cn(
                "flex items-center h-10 rounded-[4px] text-[14px] font-medium transition-colors",
                collapsed ? "justify-center px-0" : "gap-2.5 px-3",
                active
                  ? "bg-elevated text-accent border border-[var(--line)]"
                  : "text-ink/80 hover:bg-bg/70 hover:text-ink border border-transparent"
              )}
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className={cn("border-t border-[var(--line)] space-y-2 shrink-0", collapsed ? "p-2" : "p-3")}>
        {/* Global Offline Sync Widget */}
        {collapsed ? (
          <div className="flex flex-col items-center gap-1.5">
            <div
              title={isOnline ? "Online" : "Offline"}
              className="h-9 w-9 rounded-[4px] bg-elevated border border-[var(--line)] flex items-center justify-center"
            >
              {isOnline ? (
                <Wifi className="h-4 w-4 text-accent" />
              ) : (
                <WifiOff className="h-4 w-4 text-warning" />
              )}
            </div>
            <button
              type="button"
              onClick={() => void syncAll()}
              disabled={!isOnline || syncing}
              title="Sinkronisasi"
              aria-label="Sinkronisasi"
              className="h-9 w-9 rounded-[4px] bg-elevated border border-[var(--line)] flex items-center justify-center text-ink hover:bg-bg/70 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={cn("h-4 w-4", syncing && "animate-spin")} />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar akun"
              aria-label="Keluar akun"
              className="h-9 w-9 rounded-[4px] bg-elevated border border-[var(--line)] flex items-center justify-center text-danger hover:bg-bg/70 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <>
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
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-bg text-ink">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-200",
          sidebarCollapsed ? "w-[68px]" : "w-[240px]"
        )}
      >
        {renderNavContent(sidebarCollapsed)}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-ink/45 anim-overlay"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-[260px] max-w-[85vw] h-full z-10 anim-sidebar">
            {renderNavContent(false)}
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
          <BrandWordmark size="sm" />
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
