"use client";

import React, { useState } from "react";
import {
  Download,
  ExternalLink,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  Badge,
  Button,
  CurrencyField,
  DatePicker,
  EmptyState,
  FileDropzone,
  Modal,
  NumberStepper,
  SegmentedTabs,
  Select,
  TextAreaField,
  TextField,
  useToast,
} from "@/components/ui";
import { formatDateID, formatDateInputValue, formatRupiah } from "@/lib/format";
import { useOfflineSync } from "@/components/pwa/OfflineSyncProvider";

export interface PurchaseProductOption {
  id: string;
  name: string;
  unit: string;
  costPrice: number;
  stock: number;
}

export interface PurchaseRow {
  id: string;
  purchaseNo: string;
  supplierName: string | null;
  totalAmount: number;
  note: string | null;
  receiptImageUrl: string | null;
  purchasedAt: string;
  userName: string;
  items: Array<{
    id: string;
    productName: string;
    unit: string;
    qty: number;
    unitCost: number;
    subtotal: number;
  }>;
}

export interface ExpenseRow {
  id: string;
  category: string;
  title: string;
  amount: number;
  note: string | null;
  receiptImageUrl: string | null;
  spentAt: string;
  userName: string;
}

const EXPENSE_CATEGORIES = [
  "Listrik & Air",
  "Plastik & Kemasan",
  "Transport / Bensin",
  "Kebersihan & Perawatan",
  "Gaji / Upah",
  "Internet / Pulsa",
  "Lainnya",
];

export function PurchasesClient({
  products,
  initialPurchases,
  initialExpenses,
}: {
  products: PurchaseProductOption[];
  initialPurchases: PurchaseRow[];
  initialExpenses: ExpenseRow[];
}) {
  const { showToast } = useToast();
  const { enqueue } = useOfflineSync();
  const [tab, setTab] = useState<"PURCHASE" | "EXPENSE">("PURCHASE");
  const [purchases, setPurchases] = useState<PurchaseRow[]>(initialPurchases);
  const [expenses, setExpenses] = useState<ExpenseRow[]>(initialExpenses);

  // Purchase modal state
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [supplierName, setSupplierName] = useState("");
  const [purchasedAt, setPurchasedAt] = useState(formatDateInputValue(new Date()));
  const [purchaseNote, setPurchaseNote] = useState("");
  const [purchaseReceipt, setPurchaseReceipt] = useState<string | null>(null);
  const [purchaseItems, setPurchaseItems] = useState<
    Array<{ productId: string; qty: number; unitCost: number }>
  >([]);
  const [saving, setSaving] = useState(false);

  // Expense modal state
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [expCategory, setExpCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [expTitle, setExpTitle] = useState("");
  const [expAmount, setExpAmount] = useState(0);
  const [expDate, setExpDate] = useState(formatDateInputValue(new Date()));
  const [expNote, setExpNote] = useState("");
  const [expReceipt, setExpReceipt] = useState<string | null>(null);

  const productMap = new Map(products.map((p) => [p.id, p]));

  const openPurchaseModal = () => {
    setSupplierName("");
    setPurchasedAt(formatDateInputValue(new Date()));
    setPurchaseNote("");
    setPurchaseReceipt(null);
    const first = products[0];
    setPurchaseItems(
      first ? [{ productId: first.id, qty: 1, unitCost: first.costPrice }] : []
    );
    setPurchaseOpen(true);
  };

  const addPurchaseRow = () => {
    const first = products[0];
    if (!first) return;
    setPurchaseItems((prev) => [
      ...prev,
      { productId: first.id, qty: 1, unitCost: first.costPrice },
    ]);
  };

  const savePurchase = async () => {
    if (purchaseItems.length === 0) {
      showToast("Tambahkan minimal satu barang belanja.", "error");
      return;
    }
    setSaving(true);
    const payload = {
      supplierName: supplierName.trim() || null,
      purchasedAt,
      note: purchaseNote.trim() || null,
      receiptImageUrl: purchaseReceipt,
      items: purchaseItems,
    };

    try {
      if (!navigator.onLine) {
        throw new TypeError("Offline");
      }
      const res = await fetch("/api/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan belanja.");
      const p = json.purchase;
      setPurchases((prev) => [
        {
          id: p.id,
          purchaseNo: p.purchaseNo,
          supplierName: p.supplierName,
          totalAmount: p.totalAmount,
          note: p.note,
          receiptImageUrl: p.receiptImageUrl,
          purchasedAt: p.purchasedAt,
          userName: p.user?.name || "-",
          items: p.items,
        },
        ...prev,
      ]);
      setPurchaseOpen(false);
      showToast(
        "Belanja stok disimpan. Stok & HPP rata-rata otomatis diperbarui.",
        "success"
      );
    } catch (err) {
      if (err instanceof TypeError || !navigator.onLine) {
        const refNo = `OFF-BLJ-${Date.now().toString().slice(-6)}`;
        const totalAmt = purchaseItems.reduce((s, i) => s + i.qty * i.unitCost, 0);
        await enqueue({
          type: "PURCHASE",
          refNo,
          label: supplierName.trim()
            ? `Belanja dari ${supplierName.trim()} (${purchaseItems.length} item)`
            : `Belanja stok (${purchaseItems.length} item)`,
          amount: totalAmt,
          endpoint: "/api/purchases",
          method: "POST",
          payload,
        });
        setPurchaseOpen(false);
        showToast(
          `Belanja ${refNo} tersimpan di antrean offline. Sinkronisasi saat online.`,
          "info"
        );
      } else {
        showToast(
          err instanceof Error ? err.message : "Gagal menyimpan belanja.",
          "error"
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const saveExpense = async () => {
    if (!expTitle.trim() || expAmount <= 0) {
      showToast("Judul dan nominal pengeluaran wajib diisi.", "error");
      return;
    }
    setSaving(true);
    const expPayload = {
      category: expCategory,
      title: expTitle.trim(),
      amount: expAmount,
      spentAt: expDate,
      note: expNote.trim() || null,
      receiptImageUrl: expReceipt,
    };

    try {
      if (!navigator.onLine) {
        throw new TypeError("Offline");
      }
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(expPayload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan pengeluaran.");
      const e = json.expense;
      setExpenses((prev) => [
        {
          id: e.id,
          category: e.category,
          title: e.title,
          amount: e.amount,
          note: e.note,
          receiptImageUrl: e.receiptImageUrl,
          spentAt: e.spentAt,
          userName: e.user?.name || "-",
        },
        ...prev,
      ]);
      setExpenseOpen(false);
      setExpTitle("");
      setExpAmount(0);
      setExpNote("");
      setExpReceipt(null);
      showToast("Pengeluaran operasional dicatat.", "success");
    } catch (err) {
      if (err instanceof TypeError || !navigator.onLine) {
        const refNo = `OFF-BBN-${Date.now().toString().slice(-6)}`;
        await enqueue({
          type: "EXPENSE",
          refNo,
          label: `${expCategory}: ${expTitle.trim()}`,
          amount: expAmount,
          endpoint: "/api/expenses",
          method: "POST",
          payload: expPayload,
        });
        setExpenseOpen(false);
        setExpTitle("");
        setExpAmount(0);
        setExpNote("");
        setExpReceipt(null);
        showToast(
          `Pengeluaran ${refNo} tersimpan di antrean offline. Sinkronisasi saat online.`,
          "info"
        );
      } else {
        showToast(
          err instanceof Error ? err.message : "Gagal menyimpan pengeluaran.",
          "error"
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const deleteExpense = async (id: string) => {
    try {
      const res = await fetch(`/api/expenses?id=${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus pengeluaran.");
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      showToast("Pengeluaran dihapus.", "success");
    } catch {
      showToast("Gagal menghapus pengeluaran.", "error");
    }
  };

  const purchaseTotal = purchaseItems.reduce(
    (sum, i) => sum + i.qty * i.unitCost,
    0
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1400px]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--line)] pb-5">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-ink">
            Belanja &amp; Pengeluaran
          </h1>
          <p className="text-sm text-muted mt-1">
            Catat restok barang (otomatis hitung ulang HPP rata-rata) dan beban operasional toko.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/api/export?type=${tab === "PURCHASE" ? "purchases" : "expenses"}`}
          >
            <Button variant="secondary" size="sm">
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </a>
          {tab === "PURCHASE" ? (
            <Button variant="primary" onClick={openPurchaseModal}>
              <Plus className="h-4 w-4" />
              Catat belanja stok
            </Button>
          ) : (
            <Button variant="primary" onClick={() => setExpenseOpen(true)}>
              <Plus className="h-4 w-4" />
              Catat pengeluaran
            </Button>
          )}
        </div>
      </div>

      <SegmentedTabs
        value={tab}
        onChange={setTab}
        options={[
          { value: "PURCHASE", label: "Belanja Stok", count: purchases.length },
          { value: "EXPENSE", label: "Pengeluaran Operasional", count: expenses.length },
        ]}
      />

      {tab === "PURCHASE" ? (
        purchases.length === 0 ? (
          <EmptyState
            icon={<Wallet className="h-5 w-5" />}
            title="Belum ada catatan belanja stok"
            description="Catat pembelian barang dari agen/supplier agar stok dan HPP otomatis akurat."
            action={
              <Button variant="primary" onClick={openPurchaseModal}>
                Catat belanja pertama
              </Button>
            }
          />
        ) : (
          <div className="rounded-[6px] border border-[var(--line)] bg-elevated overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-surface border-b border-[var(--line)] text-left text-[12px] text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">No Belanja</th>
                    <th className="px-4 py-3 font-medium">Tanggal</th>
                    <th className="px-4 py-3 font-medium">Supplier</th>
                    <th className="px-4 py-3 font-medium">Rincian Item</th>
                    <th className="px-4 py-3 font-medium text-right">Total</th>
                    <th className="px-4 py-3 font-medium text-center">Nota</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {purchases.map((p) => (
                    <tr key={p.id} className="hover:bg-bg/45 align-top">
                      <td className="px-4 py-3 font-medium text-ink whitespace-nowrap tabular-nums">
                        {p.purchaseNo}
                      </td>
                      <td className="px-4 py-3 text-muted whitespace-nowrap">
                        {formatDateID(p.purchasedAt)}
                      </td>
                      <td className="px-4 py-3 text-ink whitespace-nowrap">
                        {p.supplierName || "—"}
                      </td>
                      <td className="px-4 py-3 text-muted">
                        <ul className="space-y-0.5 text-[13px]">
                          {p.items.map((it) => (
                            <li key={it.id} className="tabular-nums">
                              {it.productName} &mdash; {it.qty} {it.unit} @{" "}
                              {formatRupiah(it.unitCost)}
                            </li>
                          ))}
                        </ul>
                        {p.note && (
                          <p className="text-[12px] text-muted/80 mt-1 italic">
                            {p.note}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-ink tabular-nums whitespace-nowrap">
                        {formatRupiah(p.totalAmount)}
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        {p.receiptImageUrl ? (
                          <a
                            href={p.receiptImageUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[13px] font-medium text-accent hover:underline"
                          >
                            Lihat <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="text-[12px] text-muted">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : expenses.length === 0 ? (
        <EmptyState
          icon={<Wallet className="h-5 w-5" />}
          title="Belum ada pengeluaran operasional"
          description="Catat biaya listrik, plastik kresek, bensin, atau keperluan operasional lainnya."
          action={
            <Button variant="primary" onClick={() => setExpenseOpen(true)}>
              Catat pengeluaran
            </Button>
          }
        />
      ) : (
        <div className="rounded-[6px] border border-[var(--line)] bg-elevated overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface border-b border-[var(--line)] text-left text-[12px] text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Tanggal</th>
                  <th className="px-4 py-3 font-medium">Kategori</th>
                  <th className="px-4 py-3 font-medium">Keterangan</th>
                  <th className="px-4 py-3 font-medium text-right">Nominal</th>
                  <th className="px-4 py-3 font-medium text-center">Bukti</th>
                  <th className="px-4 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {expenses.map((e) => (
                  <tr key={e.id} className="hover:bg-bg/45">
                    <td className="px-4 py-3 text-muted whitespace-nowrap">
                      {formatDateID(e.spentAt)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge tone="neutral">{e.category}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{e.title}</p>
                      {e.note && <p className="text-[12px] text-muted">{e.note}</p>}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-ink tabular-nums whitespace-nowrap">
                      {formatRupiah(e.amount)}
                    </td>
                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      {e.receiptImageUrl ? (
                        <a
                          href={e.receiptImageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[13px] font-medium text-accent hover:underline"
                        >
                          Lihat <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-[12px] text-muted">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Hapus ${e.title}`}
                        onClick={() => void deleteExpense(e.id)}
                      >
                        <Trash2 className="h-4 w-4 text-danger" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Belanja Stok */}
      <Modal
        open={purchaseOpen}
        onClose={() => setPurchaseOpen(false)}
        title="Catat belanja stok"
        description="Stok produk bertambah & harga modal dihitung ulang secara rata-rata tertimbang."
        size="xl"
        footer={
          <div className="flex flex-wrap items-center justify-between gap-3 w-full">
            <p className="text-sm text-muted">
              Total belanja:{" "}
              <strong className="text-lg text-ink tabular-nums">
                {formatRupiah(purchaseTotal)}
              </strong>
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setPurchaseOpen(false)}>
                Batal
              </Button>
              <Button variant="primary" loading={saving} onClick={savePurchase}>
                Simpan belanja
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextField
              label="Nama supplier / agen (opsional)"
              value={supplierName}
              onChange={(e) => setSupplierName(e.target.value)}
              placeholder="Mis. Agen Sembako Baranti"
            />
            <DatePicker
              label="Tanggal belanja"
              value={purchasedAt}
              onChange={setPurchasedAt}
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-ink">
                Daftar barang yang dibeli
              </span>
              <Button variant="subtle" size="sm" onClick={addPurchaseRow}>
                <Plus className="h-3.5 w-3.5" />
                Tambah baris
              </Button>
            </div>

            {purchaseItems.map((row, idx) => {
              const prod = productMap.get(row.productId);
              return (
                <div
                  key={idx}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end p-3 rounded-[6px] bg-surface/60 border border-[var(--line)]"
                >
                  <div className="md:col-span-5">
                    <Select
                      label="Produk"
                      searchable
                      value={row.productId}
                      onChange={(val) => {
                        const chosen = productMap.get(val);
                        setPurchaseItems((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? {
                                  ...item,
                                  productId: val,
                                  unitCost: chosen ? chosen.costPrice : item.unitCost,
                                }
                              : item
                          )
                        );
                      }}
                      options={products.map((p) => ({
                        value: p.id,
                        label: p.name,
                        description: `Stok ${p.stock} ${p.unit} · Modal ${formatRupiah(p.costPrice)}`,
                      }))}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <NumberStepper
                      label={`Qty${prod ? ` (${prod.unit})` : ""}`}
                      value={row.qty}
                      min={1}
                      onChange={(qty) =>
                        setPurchaseItems((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, qty } : item))
                        )
                      }
                    />
                  </div>
                  <div className="md:col-span-4">
                    <CurrencyField
                      label="Harga beli satuan"
                      value={row.unitCost}
                      onChange={(unitCost) =>
                        setPurchaseItems((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, unitCost } : item
                          )
                        )
                      }
                    />
                  </div>
                  <div className="md:col-span-1 flex justify-end">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Hapus baris"
                      disabled={purchaseItems.length <= 1}
                      onClick={() =>
                        setPurchaseItems((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                    >
                      <Trash2 className="h-4 w-4 text-danger" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextAreaField
              label="Catatan (opsional)"
              value={purchaseNote}
              onChange={(e) => setPurchaseNote(e.target.value)}
              rows={3}
            />
            <FileDropzone
              label="Foto nota belanja (opsional, R2)"
              folder="receipts"
              value={purchaseReceipt}
              onChange={setPurchaseReceipt}
            />
          </div>
        </div>
      </Modal>

      {/* Modal Pengeluaran Operasional */}
      <Modal
        open={expenseOpen}
        onClose={() => setExpenseOpen(false)}
        title="Catat pengeluaran operasional"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setExpenseOpen(false)}>
              Batal
            </Button>
            <Button variant="primary" loading={saving} onClick={saveExpense}>
              Simpan pengeluaran
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select
            label="Kategori beban"
            value={expCategory}
            onChange={setExpCategory}
            options={EXPENSE_CATEGORIES.map((c) => ({ value: c, label: c }))}
          />
          <TextField
            label="Keterangan / judul"
            required
            value={expTitle}
            onChange={(e) => setExpTitle(e.target.value)}
            placeholder="Mis. Token listrik toko / beli plastik kresek"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CurrencyField
              label="Nominal"
              required
              value={expAmount}
              onChange={setExpAmount}
            />
            <DatePicker
              label="Tanggal pengeluaran"
              value={expDate}
              onChange={setExpDate}
              align="right"
            />
          </div>
          <TextAreaField
            label="Catatan (opsional)"
            value={expNote}
            onChange={(e) => setExpNote(e.target.value)}
            rows={2}
          />
          <FileDropzone
            label="Foto bukti / kuitansi (opsional, R2)"
            folder="receipts"
            value={expReceipt}
            onChange={setExpReceipt}
          />
        </div>
      </Modal>
    </div>
  );
}
