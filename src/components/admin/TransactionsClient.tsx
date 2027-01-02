"use client";

import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Eye, Receipt as ReceiptIcon } from "lucide-react";
import {
  Badge,
  Button,
  DateRangePicker,
  EmptyState,
  SearchField,
  Select,
  getCurrentMonthRange,
  useToast,
} from "@/components/ui";
import {
  ReceiptModal,
  type ReceiptTransaction,
} from "@/components/pos/ReceiptModal";
import {
  formatDateID,
  formatRupiah,
  paymentMethodLabel,
} from "@/lib/format";
import { readSnapshot, saveSnapshot } from "@/lib/offline-store";

interface TransactionRow extends ReceiptTransaction {
  totalCost: number;
}

export function TransactionsClient({
  isOwner,
  storeName,
  storeAddress,
  receiptFooter,
}: {
  isOwner: boolean;
  storeName: string;
  storeAddress: string;
  receiptFooter: string;
}) {
  const { showToast } = useToast();
  const [rows, setRows] = useState<TransactionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [dateRange, setDateRange] = useState(() => getCurrentMonthRange());
  const { from, to } = dateRange;
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState<ReceiptTransaction | null>(null);

  useEffect(() => {
    let active = true;
    const fetchRows = async () => {
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("q", search.trim());
        if (paymentMethod) params.set("paymentMethod", paymentMethod);
        if (from) params.set("from", from);
        if (to) params.set("to", to);
        const res = await fetch(`/api/transactions?${params.toString()}`);
        const json = await res.json();
        if (!active) return;
        if (!res.ok) throw new Error(json.error || "Gagal memuat transaksi.");
        setRows(json.transactions || []);
        await saveSnapshot("transactions", json);
      } catch (err) {
        if (!active) return;
        const cached = await readSnapshot<{ transactions?: TransactionRow[] }>(
          "transactions"
        );
        if (cached?.data?.transactions) {
          setRows(cached.data.transactions);
        } else {
          showToast(
            err instanceof Error ? err.message : "Gagal memuat transaksi.",
            "error"
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchRows();
    return () => {
      active = false;
    };
  }, [search, paymentMethod, from, to, showToast]);

  const totalRevenue = rows.reduce((s, r) => s + r.totalAmount, 0);
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * pageSize;
  const paginated = rows.slice(pageStart, pageStart + pageSize);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1400px]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--line)] pb-5">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-ink">
            Riwayat Transaksi
          </h1>
          <p className="text-sm text-muted mt-1">
            {isOwner
              ? "Seluruh nota penjualan kasir, lengkap dengan cetak ulang & kirim WA."
              : "Daftar transaksi hari ini untuk dicetak ulang atau dikirim via WhatsApp."}
          </p>
        </div>

        {isOwner && (
          <a href={`/api/export?type=transactions&from=${from}&to=${to}`}>
            <Button variant="secondary" size="sm">
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </a>
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div className={isOwner ? "md:col-span-4" : "md:col-span-6"}>
          <SearchField
            label="Cari ID transaksi / pelanggan"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            onClear={() => {
              setSearch("");
              setPage(1);
            }}
            placeholder="No struk / ID transaksi / nama..."
          />
        </div>
        <div className="md:col-span-3">
          <Select
            label="Metode bayar"
            value={paymentMethod}
            onChange={(val) => {
              setPaymentMethod(val);
              setPage(1);
            }}
            placeholder="Semua metode"
            clearable
            options={[
              { value: "", label: "Semua metode" },
              { value: "CASH", label: "Tunai" },
              { value: "QRIS", label: "QRIS" },
              { value: "TRANSFER", label: "Transfer Bank" },
            ]}
          />
        </div>
        <div className={isOwner ? "md:col-span-4" : "md:col-span-3"}>
          <DateRangePicker
            label="Rentang tanggal"
            from={from}
            to={to}
            align="right"
            onChange={(range) => {
              setDateRange(range);
              setPage(1);
            }}
          />
        </div>
        {isOwner && (
          <div className="md:col-span-1">
            <Button
              variant="subtle"
              fullWidth
              onClick={() => {
                setDateRange(getCurrentMonthRange());
                setPaymentMethod("");
                setSearch("");
                setPage(1);
              }}
            >
              Reset
            </Button>
          </div>
        )}
      </div>

      {/* Summary strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-[6px] bg-surface border border-[var(--line)] text-sm">
        <span className="text-muted">
          Menampilkan <strong className="text-ink tabular-nums">{rows.length}</strong> transaksi
        </span>
        <span className="text-muted">
          Total penjualan:{" "}
          <strong className="text-ink tabular-nums text-base">
            {formatRupiah(totalRevenue)}
          </strong>
        </span>
      </div>

      {/* Table */}
      {loading ? (
        <div className="py-12 text-center text-sm text-muted">
          Memuat transaksi...
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<ReceiptIcon className="h-5 w-5" />}
          title="Belum ada transaksi"
          description="Transaksi yang disimpan melalui Kasir POS akan muncul di sini."
        />
      ) : (
        <div className="rounded-[6px] border border-[var(--line)] bg-elevated overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface border-b border-[var(--line)] text-left text-[12px] text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">No Struk</th>
                  <th className="px-4 py-3 font-medium">Waktu (WITA)</th>
                  <th className="px-4 py-3 font-medium">Kasir</th>
                  <th className="px-4 py-3 font-medium">Item</th>
                  <th className="px-4 py-3 font-medium">Metode</th>
                  <th className="px-4 py-3 font-medium text-right">Total</th>
                  {isOwner && (
                    <th className="px-4 py-3 font-medium text-right">Laba Kotor</th>
                  )}
                  <th className="px-4 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {paginated.map((tx) => (
                  <tr key={tx.id} className="hover:bg-bg/45">
                    <td className="px-4 py-3 font-medium text-ink whitespace-nowrap tabular-nums">
                      {tx.invoiceNo}
                    </td>
                    <td className="px-4 py-3 text-muted whitespace-nowrap tabular-nums">
                      {formatDateID(tx.createdAt, true)}
                    </td>
                    <td className="px-4 py-3 text-ink whitespace-nowrap">
                      {tx.cashier?.name || "-"}
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {tx.items.length} jenis ({tx.items.reduce((a, b) => a + b.qty, 0)} qty)
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge
                        tone={
                          tx.paymentMethod === "CASH"
                            ? "neutral"
                            : tx.paymentMethod === "QRIS"
                              ? "success"
                              : "dark"
                        }
                      >
                        {paymentMethodLabel(tx.paymentMethod)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-ink tabular-nums whitespace-nowrap">
                      {formatRupiah(tx.totalAmount)}
                    </td>
                    {isOwner && (
                      <td className="px-4 py-3 text-right text-accent font-medium tabular-nums whitespace-nowrap">
                        {formatRupiah(tx.totalAmount - tx.totalCost)}
                      </td>
                    )}
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <Button
                        variant="subtle"
                        size="sm"
                        onClick={() => setSelected(tx)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Struk
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-t border-[var(--line)] bg-surface/50 text-[13px] text-muted">
            <div className="flex flex-wrap items-center gap-3">
              <span className="tabular-nums">
                Menampilkan {pageStart + 1}–{Math.min(pageStart + pageSize, rows.length)} dari {rows.length} transaksi
              </span>
              <label className="inline-flex items-center gap-1.5">
                <span>Per halaman</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  aria-label="Jumlah transaksi per halaman"
                  className="h-8 rounded-[4px] border border-[var(--line-strong)] bg-elevated px-2 text-[13px] text-ink focus:outline-none focus:border-accent"
                >
                  {[10, 20, 50, 100].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </Button>
              <span className="px-2 tabular-nums text-ink font-medium">
                {currentPage} / {totalPages}
              </span>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}

      <ReceiptModal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        transaction={selected}
        storeName={storeName}
        storeAddress={storeAddress}
        receiptFooter={receiptFooter}
      />
    </div>
  );
}
