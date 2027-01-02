"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, ClipboardCheck, History } from "lucide-react";
import {
  Badge,
  Button,
  EmptyState,
  NumberStepper,
  SegmentedTabs,
  Select,
  TextAreaField,
  TextField,
  useToast,
} from "@/components/ui";
import { formatDateID, formatRupiah } from "@/lib/format";
import { useOfflineSync } from "@/components/pwa/OfflineSyncProvider";

export interface OpnameProduct {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  unit: string;
  stock: number;
  costPrice: number;
}

export interface OpnameHistoryRow {
  id: string;
  opnameNo: string;
  userName: string;
  categoryName: string | null;
  note: string | null;
  itemCount: number;
  totalDiffQty: number;
  totalDiffValue: number;
  createdAt: string;
  items: Array<{
    id: string;
    productName: string;
    unit: string;
    systemStock: number;
    actualStock: number;
    diffQty: number;
    reason: string | null;
  }>;
}

export interface MovementRow {
  id: string;
  productName: string;
  unit: string;
  userName: string | null;
  type: string;
  qtyChange: number;
  balanceAfter: number;
  referenceNo: string | null;
  note: string | null;
  createdAt: string;
}

function movementLabel(type: string) {
  switch (type) {
    case "PURCHASE":
      return { label: "Belanja", tone: "success" as const };
    case "SALE":
      return { label: "Terjual", tone: "dark" as const };
    case "OPNAME":
      return { label: "Opname", tone: "warning" as const };
    default:
      return { label: "Penyesuaian", tone: "neutral" as const };
  }
}

export function OpnameClient({
  categories,
  initialProducts,
  initialOpnames,
  initialMovements,
}: {
  categories: Array<{ id: string; name: string }>;
  initialProducts: OpnameProduct[];
  initialOpnames: OpnameHistoryRow[];
  initialMovements: MovementRow[];
}) {
  const { showToast } = useToast();
  const { enqueue } = useOfflineSync();
  const [tab, setTab] = useState<"SESSION" | "HISTORY" | "LEDGER">("SESSION");
  const [products, setProducts] = useState<OpnameProduct[]>(initialProducts);
  const [opnames, setOpnames] = useState<OpnameHistoryRow[]>(initialOpnames);
  const [movements, setMovements] = useState<MovementRow[]>(initialMovements);

  const [categoryId, setCategoryId] = useState("ALL");
  const [sessionNote, setSessionNote] = useState("");
  const [actuals, setActuals] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const p of initialProducts) map[p.id] = p.stock;
    return map;
  });
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const visibleProducts = useMemo(
    () =>
      categoryId === "ALL"
        ? products
        : products.filter((p) => p.categoryId === categoryId),
    [products, categoryId]
  );

  const diffSummary = useMemo(() => {
    let changed = 0;
    let totalQtyDiff = 0;
    let totalValDiff = 0;
    for (const p of visibleProducts) {
      const actual = actuals[p.id] ?? p.stock;
      const diff = actual - p.stock;
      if (diff !== 0) {
        changed++;
        totalQtyDiff += diff;
        totalValDiff += diff * p.costPrice;
      }
    }
    return { changed, totalQtyDiff, totalValDiff };
  }, [visibleProducts, actuals]);

  const handleSaveSession = async () => {
    if (visibleProducts.length === 0) return;
    setSaving(true);
    const payload = {
      categoryId: categoryId === "ALL" ? null : categoryId,
      note: sessionNote.trim() || null,
      items: visibleProducts.map((p) => ({
        productId: p.id,
        actualStock: actuals[p.id] ?? p.stock,
        reason: reasons[p.id]?.trim() || null,
      })),
    };

    try {
      if (!navigator.onLine) {
        throw new TypeError("Offline");
      }
      const res = await fetch("/api/opname", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan opname.");

      // Update local products & reload history
      const nextMap = new Map(
        visibleProducts.map((p) => [p.id, actuals[p.id] ?? p.stock])
      );
      setProducts((prev) =>
        prev.map((p) =>
          nextMap.has(p.id) ? { ...p, stock: nextMap.get(p.id)! } : p
        )
      );
      setReasons({});
      setSessionNote("");

      const histRes = await fetch("/api/opname");
      const histJson = await histRes.json();
      if (histRes.ok) {
        setOpnames(
          (histJson.opnames || []).map(
            (o: {
              id: string;
              opnameNo: string;
              user: { name: string };
              category: { name: string } | null;
              note: string | null;
              itemCount: number;
              totalDiffQty: number;
              totalDiffValue: number;
              createdAt: string;
              items: OpnameHistoryRow["items"];
            }) => ({
              id: o.id,
              opnameNo: o.opnameNo,
              userName: o.user?.name || "-",
              categoryName: o.category?.name || null,
              note: o.note,
              itemCount: o.itemCount,
              totalDiffQty: o.totalDiffQty,
              totalDiffValue: o.totalDiffValue,
              createdAt: o.createdAt,
              items: o.items,
            })
          )
        );
        setMovements(
          (histJson.movements || []).map(
            (m: {
              id: string;
              product: { name: string; unit: string };
              user: { name: string } | null;
              type: string;
              qtyChange: number;
              balanceAfter: number;
              referenceNo: string | null;
              note: string | null;
              createdAt: string;
            }) => ({
              id: m.id,
              productName: m.product.name,
              unit: m.product.unit,
              userName: m.user?.name || null,
              type: m.type,
              qtyChange: m.qtyChange,
              balanceAfter: m.balanceAfter,
              referenceNo: m.referenceNo,
              note: m.note,
              createdAt: m.createdAt,
            })
          )
        );
      }

      setTab("HISTORY");
      showToast(
        `Stok opname ${json.opname.opnameNo} berhasil diterapkan.`,
        "success"
      );
    } catch (err) {
      if (err instanceof TypeError || !navigator.onLine) {
        const refNo = `OFF-OPN-${Date.now().toString().slice(-6)}`;
        await enqueue({
          type: "OPNAME",
          refNo,
          label: `Stok opname ${visibleProducts.length} produk`,
          endpoint: "/api/opname",
          method: "POST",
          payload,
        });
        showToast(
          `Sesi opname ${refNo} tersimpan di antrean offline. Sinkronisasi saat online.`,
          "info"
        );
      } else {
        showToast(
          err instanceof Error ? err.message : "Gagal menyimpan stok opname.",
          "error"
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1400px]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--line)] pb-5">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-ink">
            Stok Opname &amp; Kartu Stok
          </h1>
          <p className="text-sm text-muted mt-1">
            Cocokkan stok fisik di rak dengan stok sistem, catat alasan selisih, dan pantau riwayat mutasi barang.
          </p>
        </div>
      </div>

      <SegmentedTabs
        value={tab}
        onChange={setTab}
        options={[
          { value: "SESSION", label: "Sesi Opname Baru" },
          { value: "HISTORY", label: "Riwayat Opname", count: opnames.length },
          { value: "LEDGER", label: "Kartu Stok (Mutasi)", count: movements.length },
        ]}
      />

      {tab === "SESSION" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-4">
              <Select
                label="Filter kategori opname"
                value={categoryId}
                onChange={setCategoryId}
                options={[
                  { value: "ALL", label: "Semua produk aktif" },
                  ...categories.map((c) => ({ value: c.id, label: c.name })),
                ]}
              />
            </div>
            <div className="md:col-span-8">
              <TextAreaField
                label="Catatan sesi opname (opsional)"
                rows={1}
                value={sessionNote}
                onChange={(e) => setSessionNote(e.target.value)}
                placeholder="Mis. Opname rak sembako akhir bulan"
              />
            </div>
          </div>

          <div className="rounded-[6px] border border-[var(--line)] bg-elevated overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-surface border-b border-[var(--line)] text-left text-[12px] text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Produk</th>
                    <th className="px-4 py-3 font-medium text-center">Stok Sistem</th>
                    <th className="px-4 py-3 font-medium text-center">Stok Fisik</th>
                    <th className="px-4 py-3 font-medium text-center">Selisih</th>
                    <th className="px-4 py-3 font-medium">Alasan (bila selisih)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {visibleProducts.map((p) => {
                    const actual = actuals[p.id] ?? p.stock;
                    const diff = actual - p.stock;
                    return (
                      <tr key={p.id} className={diff !== 0 ? "bg-[var(--warning-soft)]/45" : ""}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-ink">{p.name}</p>
                          <p className="text-[12px] text-muted">{p.categoryName}</p>
                        </td>
                        <td className="px-4 py-3 text-center tabular-nums text-muted whitespace-nowrap">
                          {p.stock} {p.unit}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <NumberStepper
                            size="sm"
                            value={actual}
                            min={0}
                            ariaLabel={`Stok fisik ${p.name}`}
                            onChange={(val) =>
                              setActuals((prev) => ({ ...prev, [p.id]: val }))
                            }
                          />
                        </td>
                        <td className="px-4 py-3 text-center whitespace-nowrap">
                          {diff === 0 ? (
                            <span className="text-[13px] text-muted">Cocok</span>
                          ) : (
                            <Badge tone={diff < 0 ? "danger" : "success"}>
                              {diff > 0 ? `+${diff}` : diff} {p.unit}
                            </Badge>
                          )}
                        </td>
                        <td className="px-4 py-3 min-w-[220px]">
                          <TextField
                            value={reasons[p.id] || ""}
                            onChange={(e) =>
                              setReasons((prev) => ({
                                ...prev,
                                [p.id]: e.target.value,
                              }))
                            }
                            placeholder={
                              diff !== 0
                                ? "Mis. Kemasan rusak / salah catat"
                                : "Opsional"
                            }
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-[6px] bg-surface border border-[var(--line)]">
            <div className="text-sm text-muted space-y-0.5 tabular-nums">
              <p>
                <strong className="text-ink">{diffSummary.changed}</strong> dari{" "}
                {visibleProducts.length} produk mengalami selisih stok.
              </p>
              <p>
                Estimasi selisih nilai modal:{" "}
                <strong
                  className={
                    diffSummary.totalValDiff < 0
                      ? "text-danger"
                      : diffSummary.totalValDiff > 0
                        ? "text-accent"
                        : "text-ink"
                  }
                >
                  {formatRupiah(diffSummary.totalValDiff)}
                </strong>
              </p>
            </div>
          </div>
          <div className="fixed bottom-6 right-6 z-40">
            <Button
              variant="primary"
              size="lg"
              loading={saving}
              onClick={handleSaveSession}
              className="shadow-[0_12px_28px_rgba(27,32,48,0.22)]"
            >
              <CheckCircle2 className="h-4.5 w-4.5" />
              Simpan &amp; sesuaikan stok
            </Button>
          </div>
        </div>
      )}

      {tab === "HISTORY" && (
        opnames.length === 0 ? (
          <EmptyState
            icon={<ClipboardCheck className="h-5 w-5" />}
            title="Belum ada riwayat stok opname"
            description="Hasil sesi pengecekan stok fisik akan tercatat rapi di sini."
          />
        ) : (
          <div className="space-y-4">
            {opnames.map((o) => (
              <div
                key={o.id}
                className="rounded-[6px] border border-[var(--line)] bg-elevated overflow-hidden"
              >
                <div className="px-4 py-3 bg-surface border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-ink tabular-nums">{o.opnameNo}</p>
                    <p className="text-[12px] text-muted">
                      {formatDateID(o.createdAt, true)} WITA &middot; {o.userName}
                      {o.categoryName ? ` · ${o.categoryName}` : " · Semua produk"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 tabular-nums">
                    <Badge
                      tone={
                        o.totalDiffQty < 0
                          ? "danger"
                          : o.totalDiffQty > 0
                            ? "success"
                            : "neutral"
                      }
                    >
                      Selisih {o.totalDiffQty > 0 ? `+${o.totalDiffQty}` : o.totalDiffQty} qty
                    </Badge>
                    <span className="text-sm font-medium text-ink">
                      {formatRupiah(o.totalDiffValue)}
                    </span>
                  </div>
                </div>
                {o.note && (
                  <p className="px-4 py-2 text-[13px] text-muted border-b border-[var(--line)] italic">
                    {o.note}
                  </p>
                )}
                <div className="overflow-x-auto">
                  <table className="w-full text-[13px]">
                    <thead>
                      <tr className="border-b border-[var(--line)] text-left text-muted">
                        <th className="px-4 py-2 font-medium">Produk</th>
                        <th className="px-4 py-2 font-medium text-center">Sistem</th>
                        <th className="px-4 py-2 font-medium text-center">Fisik</th>
                        <th className="px-4 py-2 font-medium text-center">Selisih</th>
                        <th className="px-4 py-2 font-medium">Alasan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--line)]">
                      {o.items
                        .filter((it) => it.diffQty !== 0)
                        .map((it) => (
                          <tr key={it.id}>
                            <td className="px-4 py-2 font-medium text-ink">
                              {it.productName}
                            </td>
                            <td className="px-4 py-2 text-center tabular-nums text-muted">
                              {it.systemStock}
                            </td>
                            <td className="px-4 py-2 text-center tabular-nums text-ink">
                              {it.actualStock}
                            </td>
                            <td className="px-4 py-2 text-center tabular-nums font-medium">
                              {it.diffQty > 0 ? `+${it.diffQty}` : it.diffQty} {it.unit}
                            </td>
                            <td className="px-4 py-2 text-muted">{it.reason || "—"}</td>
                          </tr>
                        ))}
                      {o.items.every((it) => it.diffQty === 0) && (
                        <tr>
                          <td colSpan={5} className="px-4 py-3 text-center text-muted">
                            Semua {o.itemCount} produk cocok dengan stok sistem.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {tab === "LEDGER" && (
        movements.length === 0 ? (
          <EmptyState
            icon={<History className="h-5 w-5" />}
            title="Belum ada mutasi stok"
            description="Setiap transaksi penjualan, belanja stok, dan opname tercatat otomatis di kartu stok."
          />
        ) : (
          <div className="rounded-[6px] border border-[var(--line)] bg-elevated overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-surface border-b border-[var(--line)] text-left text-[12px] text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Waktu</th>
                    <th className="px-4 py-3 font-medium">Jenis</th>
                    <th className="px-4 py-3 font-medium">Produk</th>
                    <th className="px-4 py-3 font-medium text-right">Perubahan</th>
                    <th className="px-4 py-3 font-medium text-right">Sisa Akhir</th>
                    <th className="px-4 py-3 font-medium">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {movements.map((m) => {
                    const info = movementLabel(m.type);
                    return (
                      <tr key={m.id} className="hover:bg-bg/45">
                        <td className="px-4 py-2.5 text-muted whitespace-nowrap tabular-nums text-[13px]">
                          {formatDateID(m.createdAt, true)}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <Badge tone={info.tone}>{info.label}</Badge>
                        </td>
                        <td className="px-4 py-2.5 font-medium text-ink">
                          {m.productName}
                        </td>
                        <td
                          className={`px-4 py-2.5 text-right tabular-nums font-semibold whitespace-nowrap ${
                            m.qtyChange < 0 ? "text-danger" : "text-accent"
                          }`}
                        >
                          {m.qtyChange > 0 ? `+${m.qtyChange}` : m.qtyChange} {m.unit}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-ink whitespace-nowrap">
                          {m.balanceAfter} {m.unit}
                        </td>
                        <td className="px-4 py-2.5 text-muted text-[13px]">
                          {m.note || m.referenceNo || "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}
    </div>
  );
}
