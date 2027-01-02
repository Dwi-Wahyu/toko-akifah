"use client";

import React, { useMemo, useState } from "react";
import { Download, Package, Pencil, Plus, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  ConfirmDialog,
  CurrencyField,
  EmptyState,
  FileDropzone,
  Modal,
  NumberStepper,
  SearchField,
  Select,
  Switch,
  TextAreaField,
  TextField,
  useToast,
} from "@/components/ui";
import { formatRupiah, stockStatusInfo } from "@/lib/format";

export interface ProductRow {
  id: string;
  name: string;
  sku: string | null;
  barcode: string | null;
  categoryId: string;
  categoryName: string;
  unit: string;
  costPrice: number;
  sellPrice: number;
  stock: number;
  minStock: number;
  imageUrl: string | null;
  description: string | null;
  isActive: boolean;
  showOnLanding: boolean;
}

export interface SimpleCategory {
  id: string;
  name: string;
}

const EMPTY_FORM = {
  name: "",
  sku: "",
  barcode: "",
  categoryId: "",
  unit: "pcs",
  costPrice: 0,
  sellPrice: 0,
  stock: 0,
  minStock: 5,
  imageUrl: null as string | null,
  description: "",
  isActive: true,
  showOnLanding: true,
};

export function ProductsClient({
  isOwner,
  initialProducts,
  categories,
}: {
  isOwner: boolean;
  initialProducts: ProductRow[];
  categories: SimpleCategory[];
}) {
  const { showToast } = useToast();
  const [products, setProducts] = useState<ProductRow[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [stockFilter, setStockFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProductRow | null>(null);
  const [deleting, setDeleting] = useState<ProductRow | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q) ||
        p.barcode?.toLowerCase().includes(q);
      const matchCat = categoryFilter === "ALL" || p.categoryId === categoryFilter;
      const status = stockStatusInfo(p.stock, p.minStock).key;
      const matchStock =
        stockFilter === "ALL" ||
        (stockFilter === "LOW" && (status === "LOW" || status === "OUT")) ||
        (stockFilter === "OUT" && status === "OUT") ||
        (stockFilter === "OK" && status === "OK");
      return matchQ && matchCat && matchStock;
    });
  }, [products, search, categoryFilter, stockFilter]);

  const refresh = async () => {
    const res = await fetch("/api/products");
    const json = await res.json();
    if (res.ok && json.products) {
      setProducts(
        json.products.map(
          (p: Omit<ProductRow, "categoryName"> & { category: { name: string } }) => ({
            ...p,
            categoryName: p.category.name,
          })
        )
      );
    }
  };

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0]?.id || "",
    });
    setModalOpen(true);
  };

  const openEdit = (p: ProductRow) => {
    setEditing(p);
    setForm({
      name: p.name,
      sku: p.sku || "",
      barcode: p.barcode || "",
      categoryId: p.categoryId,
      unit: p.unit,
      costPrice: p.costPrice,
      sellPrice: p.sellPrice,
      stock: p.stock,
      minStock: p.minStock,
      imageUrl: p.imageUrl,
      description: p.description || "",
      isActive: p.isActive,
      showOnLanding: p.showOnLanding,
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.categoryId || form.sellPrice <= 0) {
      showToast("Nama, kategori, dan harga jual wajib diisi.", "error");
      return;
    }
    setSaving(true);
    try {
      const url = editing ? `/api/products/${editing.id}` : "/api/products";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          name: form.name.trim(),
          sku: form.sku.trim() || null,
          barcode: form.barcode.trim() || null,
          unit: form.unit.trim() || "pcs",
          description: form.description.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan produk.");
      await refresh();
      setModalOpen(false);
      showToast(editing ? "Produk diperbarui." : "Produk baru ditambahkan.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menyimpan produk.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/products/${deleting.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menghapus produk.");
      await refresh();
      setDeleting(null);
      showToast(json.message || "Produk dihapus.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menghapus produk.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const unitOptions = [
    { value: "pcs", label: "pcs" },
    { value: "bungkus", label: "bungkus" },
    { value: "botol", label: "botol" },
    { value: "kotak", label: "kotak" },
    { value: "kaleng", label: "kaleng" },
    { value: "karung", label: "karung" },
    { value: "rak", label: "rak" },
    { value: "galon", label: "galon" },
    { value: "kg", label: "kg" },
    { value: "liter", label: "liter" },
    { value: "pack", label: "pack" },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1400px]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--line)] pb-5">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-ink">
            Produk &amp; Stok
          </h1>
          <p className="text-sm text-muted mt-1">
            {isOwner
              ? "Kelola harga jual, harga modal, stok minimum, barcode, dan visibilitas landing page."
              : "Daftar produk dan sisa stok aktual di toko."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isOwner && (
            <>
              <a href="/api/export?type=products">
                <Button variant="secondary" size="sm">
                  <Download className="h-4 w-4" />
                  Export CSV
                </Button>
              </a>
              <Button variant="primary" onClick={openCreate}>
                <Plus className="h-4 w-4" />
                Tambah produk
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div className="md:col-span-5">
          <SearchField
            label="Cari produk"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch("")}
            placeholder="Nama produk, SKU, atau barcode..."
          />
        </div>
        <div className="md:col-span-4">
          <Select
            label="Kategori"
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={[
              { value: "ALL", label: "Semua kategori" },
              ...categories.map((c) => ({ value: c.id, label: c.name })),
            ]}
          />
        </div>
        <div className="md:col-span-3">
          <Select
            label="Status stok"
            value={stockFilter}
            onChange={setStockFilter}
            options={[
              { value: "ALL", label: "Semua status" },
              { value: "OK", label: "Tersedia aman" },
              { value: "LOW", label: "Menipis / Habis" },
              { value: "OUT", label: "Habis saja" },
            ]}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Package className="h-5 w-5" />}
          title="Belum ada produk yang sesuai"
          description="Coba ubah filter pencarian atau tambahkan produk baru."
          action={
            isOwner ? (
              <Button variant="primary" onClick={openCreate}>
                Tambah produk
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="rounded-[6px] border border-[var(--line)] bg-elevated overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface border-b border-[var(--line)] text-left text-[12px] text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Produk</th>
                  <th className="px-4 py-3 font-medium">Kategori</th>
                  <th className="px-4 py-3 font-medium hidden lg:table-cell">SKU / Barcode</th>
                  {isOwner && (
                    <th className="px-4 py-3 font-medium text-right">Modal (HPP)</th>
                  )}
                  <th className="px-4 py-3 font-medium text-right">Harga Jual</th>
                  <th className="px-4 py-3 font-medium text-center">Stok</th>
                  <th className="px-4 py-3 font-medium text-center hidden md:table-cell">Publik</th>
                  {isOwner && (
                    <th className="px-4 py-3 font-medium text-right">Aksi</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {filtered.map((p) => {
                  const status = stockStatusInfo(p.stock, p.minStock);
                  return (
                    <tr key={p.id} className="hover:bg-bg/45">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-[4px] bg-surface border border-[var(--line)] overflow-hidden shrink-0 flex items-center justify-center">
                            {p.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={p.imageUrl}
                                alt={p.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package className="h-4 w-4 text-muted/60" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-ink truncate max-w-[260px]">
                              {p.name}
                            </p>
                            {!p.isActive && (
                              <span className="text-[11px] text-danger">Nonaktif</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted whitespace-nowrap">
                        {p.categoryName}
                      </td>
                      <td className="px-4 py-3 text-muted text-[12px] tabular-nums hidden lg:table-cell">
                        <div>{p.sku || "—"}</div>
                        <div className="text-muted/75">{p.barcode || ""}</div>
                      </td>
                      {isOwner && (
                        <td className="px-4 py-3 text-right tabular-nums text-muted whitespace-nowrap">
                          {formatRupiah(p.costPrice)}
                        </td>
                      )}
                      <td className="px-4 py-3 text-right tabular-nums font-semibold text-ink whitespace-nowrap">
                        {formatRupiah(p.sellPrice)}
                        <span className="text-[11px] font-normal text-muted">
                          /{p.unit}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <Badge
                          tone={
                            status.key === "OK"
                              ? "success"
                              : status.key === "LOW"
                                ? "warning"
                                : "danger"
                          }
                        >
                          {p.stock} {p.unit}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-center hidden md:table-cell">
                        <span className="text-[12px] text-muted">
                          {p.showOnLanding && p.isActive ? "Tampil" : "Tersembunyi"}
                        </span>
                      </td>
                      {isOwner && (
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex gap-1">
                            <Button
                              variant="subtle"
                              size="sm"
                              onClick={() => openEdit(p)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Ubah
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Hapus ${p.name}`}
                              onClick={() => setDeleting(p)}
                            >
                              <Trash2 className="h-4 w-4 text-danger" />
                            </Button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Ubah produk" : "Tambah produk baru"}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button variant="primary" loading={saving} onClick={handleSave}>
              Simpan produk
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <TextField
              label="Nama produk"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Mis. Beras Pulen Sidrap 5 kg"
            />
          </div>

          <Select
            label="Kategori"
            required
            searchable
            value={form.categoryId}
            onChange={(val) => setForm((f) => ({ ...f, categoryId: val }))}
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
          />

          <Select
            label="Satuan tunggal"
            required
            searchable
            value={form.unit}
            onChange={(val) => setForm((f) => ({ ...f, unit: val }))}
            options={unitOptions}
          />

          <TextField
            label="SKU (opsional)"
            value={form.sku}
            onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
            placeholder="Mis. SMB-001"
          />

          <TextField
            label="Barcode (opsional)"
            value={form.barcode}
            onChange={(e) => setForm((f) => ({ ...f, barcode: e.target.value }))}
            placeholder="Scan atau ketik EAN/UPC"
          />

          <CurrencyField
            label="Harga modal / HPP"
            value={form.costPrice}
            onChange={(val) => setForm((f) => ({ ...f, costPrice: val }))}
            hint="Otomatis diperbarui rata-rata saat belanja stok."
          />

          <CurrencyField
            label="Harga jual"
            required
            value={form.sellPrice}
            onChange={(val) => setForm((f) => ({ ...f, sellPrice: val }))}
          />

          <NumberStepper
            label="Stok saat ini"
            value={form.stock}
            min={0}
            onChange={(val) => setForm((f) => ({ ...f, stock: val }))}
          />

          <NumberStepper
            label="Batas stok menipis"
            value={form.minStock}
            min={0}
            onChange={(val) => setForm((f) => ({ ...f, minStock: val }))}
          />

          <div className="md:col-span-2">
            <FileDropzone
              label="Foto produk (opsional, Cloudflare R2)"
              folder="products"
              value={form.imageUrl}
              onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
            />
          </div>

          <div className="md:col-span-2">
            <TextAreaField
              label="Deskripsi singkat (opsional)"
              rows={2}
              value={form.description}
              onChange={(e) =>
                setForm((f) => ({ ...f, description: e.target.value }))
              }
            />
          </div>

          <div className="md:col-span-2 space-y-3 pt-2 border-t border-[var(--line)]">
            <Switch
              checked={form.isActive}
              onChange={(val) => setForm((f) => ({ ...f, isActive: val }))}
              label="Produk aktif"
              description="Produk nonaktif disembunyikan dari layar kasir POS."
            />
            <Switch
              checked={form.showOnLanding}
              onChange={(val) => setForm((f) => ({ ...f, showOnLanding: val }))}
              label="Tampilkan di landing page publik"
              description="Pembeli bisa melihat harga dan memesan via WhatsApp."
            />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Hapus produk?"
        description={`Produk "${deleting?.name}" akan dihapus. Jika sudah memiliki riwayat transaksi, produk akan dinonaktifkan agar laporan tetap akurat.`}
        confirmLabel="Ya, hapus"
        danger
        loading={saving}
      />
    </div>
  );
}
