"use client";

import React, { useState } from "react";
import { Pencil, Plus, Tags, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  Modal,
  NumberStepper,
  TextAreaField,
  TextField,
  useToast,
} from "@/components/ui";
import { categorySchema, safeValidate, scrollToFirstFieldError } from "@/lib/validators";

export interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  productCount: number;
}

export function CategoriesClient({
  initialCategories,
}: {
  initialCategories: CategoryRow[];
}) {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<CategoryRow[]>(initialCategories);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [deleting, setDeleting] = useState<CategoryRow | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const openCreate = () => {
    setEditing(null);
    setFieldErrors({});
    setName("");
    setDescription("");
    setSortOrder(categories.length + 1);
    setModalOpen(true);
  };

  const openEdit = (cat: CategoryRow) => {
    setEditing(cat);
    setFieldErrors({});
    setName(cat.name);
    setDescription(cat.description || "");
    setSortOrder(cat.sortOrder);
    setModalOpen(true);
  };

  const refresh = async () => {
    const res = await fetch("/api/categories");
    const json = await res.json();
    if (res.ok && json.categories) {
      setCategories(
        json.categories.map(
          (c: {
            id: string;
            name: string;
            slug: string;
            description: string | null;
            sortOrder: number;
            _count: { products: number };
          }) => ({
            id: c.id,
            name: c.name,
            slug: c.slug,
            description: c.description,
            sortOrder: c.sortOrder,
            productCount: c._count.products,
          })
        )
      );
    }
  };

  const handleSave = async () => {
    const parsed = safeValidate(categorySchema, {
      name: name.trim(),
      description: description.trim() || null,
      sortOrder,
    });
    if (!parsed.success) {
      setFieldErrors(parsed.fieldErrors);
      scrollToFirstFieldError();
      return;
    }
    setFieldErrors({});
    setSaving(true);
    try {
      const url = editing ? `/api/categories/${editing.id}` : "/api/categories";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan kategori.");
      await refresh();
      setModalOpen(false);
      showToast(
        editing ? "Kategori diperbarui." : "Kategori ditambahkan.",
        "success"
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menyimpan kategori.",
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
      const res = await fetch(`/api/categories/${deleting.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menghapus kategori.");
      await refresh();
      setDeleting(null);
      showToast("Kategori dihapus.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menghapus kategori.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1100px]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--line)] pb-5">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-ink">
            Kategori Produk
          </h1>
          <p className="text-sm text-muted mt-1">
            Atur pengelompokan produk untuk katalog publik dan layar kasir.
          </p>
        </div>
        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Tambah kategori
        </Button>
      </div>

      {categories.length === 0 ? (
        <EmptyState
          icon={<Tags className="h-5 w-5" />}
          title="Belum ada kategori"
          description="Buat kategori pertama seperti Sembako, Minuman, atau Snack."
          action={
            <Button variant="primary" onClick={openCreate}>
              Tambah kategori
            </Button>
          }
        />
      ) : (
        <div className="rounded-[6px] border border-[var(--line)] bg-elevated overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface border-b border-[var(--line)] text-left text-[12px] text-muted">
              <tr>
                <th className="px-4 py-3 font-medium w-20">Urutan</th>
                <th className="px-4 py-3 font-medium">Nama</th>
                <th className="px-4 py-3 font-medium hidden md:table-cell">Deskripsi</th>
                <th className="px-4 py-3 font-medium text-center">Produk</th>
                <th className="px-4 py-3 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-bg/45">
                  <td className="px-4 py-3 tabular-nums text-muted">
                    {cat.sortOrder}
                  </td>
                  <td className="px-4 py-3 font-medium text-ink">{cat.name}</td>
                  <td className="px-4 py-3 text-muted hidden md:table-cell">
                    {cat.description || "—"}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <Badge tone="neutral">{cat.productCount}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex gap-1.5">
                      <Button
                        variant="subtle"
                        size="sm"
                        onClick={() => openEdit(cat)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Ubah
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Hapus ${cat.name}`}
                        onClick={() => setDeleting(cat)}
                      >
                        <Trash2 className="h-4 w-4 text-danger" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Ubah kategori" : "Tambah kategori"}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button variant="primary" loading={saving} onClick={handleSave}>
              Simpan
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <TextField
            label="Nama kategori"
            required
            error={fieldErrors.name}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (fieldErrors.name) {
                setFieldErrors((prev) => ({ ...prev, name: "" }));
              }
            }}
            placeholder="Mis. Sembako"
          />
          <TextAreaField
            label="Deskripsi singkat (opsional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
          />
          <NumberStepper
            label="Urutan tampil"
            value={sortOrder}
            min={0}
            max={999}
            onChange={setSortOrder}
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Hapus kategori?"
        description={`Kategori "${deleting?.name}" akan dihapus permanen.`}
        confirmLabel="Hapus"
        danger
        loading={saving}
      />
    </div>
  );
}
