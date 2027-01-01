"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { CloudOff, RefreshCw, Trash2, Wifi, WifiOff } from "lucide-react";
import {
  addOutbox,
  listOutbox,
  pullAllSnapshots,
  removeOutbox,
  updateOutboxError,
  type OutboxRecord,
} from "@/lib/offline-store";
import { formatDateID, formatRupiah } from "@/lib/format";
import { Badge, Button, Modal, useToast } from "@/components/ui";

interface OfflineSyncContextValue {
  isOnline: boolean;
  outbox: OutboxRecord[];
  syncing: boolean;
  lastSyncedAt: string | null;
  enqueue: (
    record: Omit<OutboxRecord, "localId" | "createdAt" | "lastError">
  ) => Promise<OutboxRecord>;
  syncAll: () => Promise<{ synced: number; failed: number }>;
  removePending: (localId: string) => Promise<void>;
  refreshSnapshots: (force?: boolean) => Promise<void>;
  openQueueModal: () => void;
}

const OfflineSyncContext = createContext<OfflineSyncContextValue>({
  isOnline: true,
  outbox: [],
  syncing: false,
  lastSyncedAt: null,
  enqueue: async () => {
    throw new Error("OfflineSyncProvider belum terpasang.");
  },
  syncAll: async () => ({ synced: 0, failed: 0 }),
  removePending: async () => {},
  refreshSnapshots: async () => {},
  openQueueModal: () => {},
});

const TYPE_LABEL: Record<OutboxRecord["type"], string> = {
  POS_TRANSACTION: "Transaksi POS",
  PURCHASE: "Belanja Stok",
  EXPENSE: "Pengeluaran",
  OPNAME: "Stok Opname",
};

export function OfflineSyncProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { showToast } = useToast();
  const [isOnline, setIsOnline] = useState(true);
  const [outbox, setOutbox] = useState<OutboxRecord[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [queueOpen, setQueueOpen] = useState(false);

  const loadQueue = useCallback(async () => {
    const rows = await listOutbox();
    setOutbox(rows);
  }, []);

  const refreshSnapshots = useCallback(async (force = false) => {
    if (typeof navigator !== "undefined" && !navigator.onLine) return;

    // Throttle background refreshes to once every 2 minutes to avoid bursting serverless DB
    const THROTTLE_KEY = "akifah_last_bg_sync";
    const NOW = Date.now();
    if (!force) {
      try {
        const last = Number(window.sessionStorage.getItem(THROTTLE_KEY) || "0");
        if (NOW - last < 120_000) return;
      } catch {
        // ignore storage errors
      }
    }

    try {
      window.sessionStorage.setItem(THROTTLE_KEY, String(NOW));
    } catch {
      // ignore storage errors
    }

    await pullAllSnapshots();
    if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: "WARM_PAGES" });
    }
    setLastSyncedAt(new Date().toISOString());
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setIsOnline(navigator.onLine);
      void loadQueue();
      if (navigator.onLine) {
        void refreshSnapshots();
      }
    }, 0);

    const onOnline = () => {
      setIsOnline(true);
      showToast("Koneksi kembali online. Klik Sinkronisasi untuk memperbarui semua data.", "info");
    };
    const onOffline = () => {
      setIsOnline(false);
      showToast("Mode offline aktif. Data lokal & antrean tetap aman tersimpan.", "info");
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [loadQueue, refreshSnapshots, showToast]);

  const enqueue = useCallback(
    async (
      record: Omit<OutboxRecord, "localId" | "createdAt" | "lastError">
    ): Promise<OutboxRecord> => {
      const full: OutboxRecord = {
        ...record,
        localId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        createdAt: new Date().toISOString(),
        lastError: null,
      };
      await addOutbox(full);
      await loadQueue();
      return full;
    },
    [loadQueue]
  );

  const removePending = useCallback(
    async (localId: string) => {
      await removeOutbox(localId);
      await loadQueue();
    },
    [loadQueue]
  );

  const syncAll = useCallback(async () => {
    if (!navigator.onLine) {
      showToast("Masih offline. Sambungkan internet untuk sinkronisasi.", "error");
      return { synced: 0, failed: 0 };
    }

    setSyncing(true);
    let synced = 0;
    let failed = 0;

    try {
      const current = await listOutbox();
      // Sync oldest first so stock movements stay chronological
      const ordered = [...current].sort((a, b) =>
        a.createdAt.localeCompare(b.createdAt)
      );

      for (const item of ordered) {
        try {
          const res = await fetch(item.endpoint, {
            method: item.method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(item.payload),
          });
          const json = await res.json().catch(() => ({}));
          if (!res.ok) {
            await updateOutboxError(
              item.localId,
              (json as { error?: string }).error || "Gagal disinkronkan ke server."
            );
            failed++;
          } else {
            await removeOutbox(item.localId);
            synced++;
          }
        } catch {
          await updateOutboxError(
            item.localId,
            "Koneksi terputus saat sinkronisasi."
          );
          failed++;
        }
      }

      await loadQueue();
      await pullAllSnapshots();
      if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({ type: "WARM_PAGES" });
      }
      setLastSyncedAt(new Date().toISOString());

      if (synced > 0 && failed === 0) {
        showToast(
          `${synced} data berhasil disinkronkan & cache lokal diperbarui.`,
          "success"
        );
        setQueueOpen(false);
      } else if (synced > 0 && failed > 0) {
        showToast(
          `${synced} berhasil, ${failed} gagal disinkronkan. Periksa antrean.`,
          "info"
        );
      } else if (failed > 0) {
        showToast(`${failed} data gagal disinkronkan. Periksa antrean.`, "error");
      } else {
        showToast("Semua data lokal sudah tersinkron dengan server.", "success");
      }
    } finally {
      setSyncing(false);
    }

    return { synced, failed };
  }, [loadQueue, showToast]);

  return (
    <OfflineSyncContext.Provider
      value={{
        isOnline,
        outbox,
        syncing,
        lastSyncedAt,
        enqueue,
        syncAll,
        removePending,
        refreshSnapshots,
        openQueueModal: () => setQueueOpen(true),
      }}
    >
      {children}

      <Modal
        open={queueOpen}
        onClose={() => setQueueOpen(false)}
        title="Antrean Sinkronisasi Lokal"
        description={`${outbox.length} data menunggu dikirim ke server`}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setQueueOpen(false)}>
              Tutup
            </Button>
            <Button
              variant="primary"
              loading={syncing}
              disabled={!isOnline}
              onClick={() => void syncAll()}
            >
              <RefreshCw className="h-4 w-4" />
              Sinkronisasi semua
            </Button>
          </>
        }
      >
        <div className="mb-3 flex items-center justify-between rounded-[4px] border border-[var(--line)] bg-surface px-3 py-2 text-[13px]">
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
          {lastSyncedAt && (
            <span className="text-[12px] text-muted tabular-nums">
              Terakhir sinkron: {formatDateID(lastSyncedAt, true)}
            </span>
          )}
        </div>

        {outbox.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted flex flex-col items-center gap-2">
            <CloudOff className="h-6 w-6 text-muted/60" />
            <span>Tidak ada antrean offline. Semua data sudah tersinkron.</span>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {outbox.map((rec) => (
              <li key={rec.localId} className="py-3 first:pt-0 space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-ink tabular-nums">
                        {rec.refNo}
                      </span>
                      <Badge tone="warning">{TYPE_LABEL[rec.type]}</Badge>
                    </div>
                    <p className="text-[13px] text-muted truncate mt-0.5">
                      {rec.label}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Hapus antrean ${rec.refNo}`}
                    onClick={() => void removePending(rec.localId)}
                    className="p-1.5 text-muted hover:text-danger rounded-[4px] cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex items-center justify-between text-[12px] text-muted tabular-nums">
                  <span>{formatDateID(rec.createdAt, true)}</span>
                  {rec.amount !== undefined && (
                    <span className="font-semibold text-ink">
                      {formatRupiah(rec.amount)}
                    </span>
                  )}
                </div>
                {rec.lastError && (
                  <p className="text-[12px] text-danger">{rec.lastError}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </OfflineSyncContext.Provider>
  );
}

export function useOfflineSync() {
  return useContext(OfflineSyncContext);
}
