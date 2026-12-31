"use client";

import React, { useState } from "react";
import { Plus, Save, UserPlus } from "lucide-react";
import {
  Badge,
  Button,
  FileDropzone,
  Modal,
  NumberStepper,
  PasswordField,
  SegmentedTabs,
  Select,
  Switch,
  TextAreaField,
  TextField,
  useToast,
} from "@/components/ui";
import { formatDateID, formatOpeningHours } from "@/lib/format";
import { QrisQrPreview } from "@/components/ui/QrisQrPreview";

const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const h = String(Math.floor(i / 2)).padStart(2, "0");
  const m = i % 2 === 0 ? "00" : "30";
  const val = `${h}:${m}`;
  return { value: val, label: `${h}.${m} WITA` };
});

export interface SettingsForm {
  storeName: string;
  tagline: string;
  address: string;
  regency: string;
  province: string;
  latitude: number;
  longitude: number;
  whatsappNumber: string;
  openingTime: string;
  closingTime: string;
  openingHours: string;
  heroImageUrl: string | null;
  qrisString: string | null;
  qrisImageUrl: string | null;
  bankInfo: string | null;
  receiptFooter: string;
  lowStockThreshold: number;
}

export interface UserRow {
  id: string;
  name: string;
  email: string;
  role: "OWNER" | "KASIR";
  isActive: boolean;
  createdAt: string;
}

export function SettingsClient({
  initialSettings,
  initialUsers,
  currentUserId,
}: {
  initialSettings: SettingsForm;
  initialUsers: UserRow[];
  currentUserId: string;
}) {
  const { showToast } = useToast();
  const [tab, setTab] = useState<"STORE" | "USERS">("STORE");
  const [form, setForm] = useState<SettingsForm>(initialSettings);
  const [saving, setSaving] = useState(false);

  const [users, setUsers] = useState<UserRow[]>(initialUsers);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<"OWNER" | "KASIR">("KASIR");

  const saveSettings = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan pengaturan.");
      showToast("Pengaturan toko berhasil disimpan.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menyimpan pengaturan.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const createUser = async () => {
    if (!newName.trim() || !newEmail.trim() || newPassword.length < 6) {
      showToast("Lengkapi nama, email, dan kata sandi (min 6 karakter).", "error");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          email: newEmail.trim(),
          password: newPassword,
          role: newRole,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menambah akun.");
      setUsers((prev) => [...prev, json.user]);
      setUserModalOpen(false);
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      setNewRole("KASIR");
      showToast("Akun baru berhasil dibuat.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menambah akun.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleUserActive = async (u: UserRow) => {
    try {
      const res = await fetch(`/api/users/${u.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !u.isActive }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memperbarui akun.");
      setUsers((prev) => prev.map((x) => (x.id === u.id ? json.user : x)));
      showToast(
        json.user.isActive ? "Akun diaktifkan." : "Akun dinonaktifkan.",
        "success"
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal memperbarui akun.",
        "error"
      );
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1100px]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--line)] pb-5">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-ink">
            Pengaturan Toko &amp; Akun
          </h1>
          <p className="text-sm text-muted mt-1">
            Atur identitas landing page, nomor WhatsApp pemesanan, QRIS statis, foto toko, serta akun kasir.
          </p>
        </div>

        {tab === "STORE" ? (
          <Button variant="primary" loading={saving} onClick={saveSettings}>
            <Save className="h-4 w-4" />
            Simpan pengaturan
          </Button>
        ) : (
          <Button variant="primary" onClick={() => setUserModalOpen(true)}>
            <UserPlus className="h-4 w-4" />
            Tambah akun
          </Button>
        )}
      </div>

      <SegmentedTabs
        value={tab}
        onChange={setTab}
        options={[
          { value: "STORE", label: "Identitas & Pembayaran" },
          { value: "USERS", label: "Akun Owner & Kasir", count: users.length },
        ]}
      />

      {tab === "STORE" ? (
        <div className="rounded-[6px] border border-[var(--line)] bg-elevated p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextField
              label="Nama toko"
              value={form.storeName}
              onChange={(e) => setForm((f) => ({ ...f, storeName: e.target.value }))}
            />
            <TextField
              label="Nomor WhatsApp pemesanan"
              hint="Format 62812... atau 0812..."
              value={form.whatsappNumber}
              onChange={(e) =>
                setForm((f) => ({ ...f, whatsappNumber: e.target.value }))
              }
            />
          </div>

          <TextAreaField
            label="Deskripsi singkat / tagline landing page"
            rows={2}
            value={form.tagline}
            onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <TextField
              label="Desa / Kecamatan"
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            />
            <TextField
              label="Kabupaten"
              value={form.regency}
              onChange={(e) => setForm((f) => ({ ...f, regency: e.target.value }))}
            />
            <TextField
              label="Provinsi"
              value={form.province}
              onChange={(e) => setForm((f) => ({ ...f, province: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              label="Jam buka"
              searchable
              value={form.openingTime}
              onChange={(val) =>
                setForm((f) => ({
                  ...f,
                  openingTime: val,
                  openingHours: formatOpeningHours(val, f.closingTime),
                }))
              }
              options={TIME_OPTIONS}
            />
            <Select
              label="Jam tutup"
              searchable
              value={form.closingTime}
              onChange={(val) =>
                setForm((f) => ({
                  ...f,
                  closingTime: val,
                  openingHours: formatOpeningHours(f.openingTime, val),
                }))
              }
              options={TIME_OPTIONS}
            />
          </div>

          <p className="text-[13px] text-muted -mt-2">
            Tampilan publik:{" "}
            <strong className="text-ink">
              {formatOpeningHours(form.openingTime, form.closingTime)}
            </strong>
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextField
              label="Latitude Google Maps"
              value={String(form.latitude)}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  latitude: parseFloat(e.target.value) || 0,
                }))
              }
            />
            <TextField
              label="Longitude Google Maps"
              value={String(form.longitude)}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  longitude: parseFloat(e.target.value) || 0,
                }))
              }
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[var(--line)]">
            <div className="space-y-3">
              <TextAreaField
                label="QRIS String (EMV payload)"
                rows={4}
                hint="Tempel string QRIS statis toko Anda (diawali 000201...). Kode QR akan tampil otomatis di kasir POS."
                value={form.qrisString || ""}
                onChange={(e) =>
                  setForm((f) => ({ ...f, qrisString: e.target.value }))
                }
                placeholder="00020101021126..."
              />
            </div>
            <div className="flex flex-col items-start gap-2">
              <span className="text-[13px] font-medium text-ink">
                Pratinjau QRIS aktif
              </span>
              <div className="w-full rounded-[6px] border border-[var(--line)] bg-bg/60 p-4 flex items-center justify-center min-h-[168px]">
                <QrisQrPreview
                  qrisString={form.qrisString}
                  fallbackImageUrl={form.qrisImageUrl}
                  size={150}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[var(--line)]">
            <FileDropzone
              label="Foto etalase / hero landing page (R2)"
              folder="store"
              value={form.heroImageUrl}
              onChange={(url) => setForm((f) => ({ ...f, heroImageUrl: url }))}
            />
            <FileDropzone
              label="Gambar QRIS cadangan (opsional, R2)"
              hint="Dipakai jika QRIS string di atas belum diisi."
              folder="qris"
              aspect="square"
              value={form.qrisImageUrl}
              onChange={(url) => setForm((f) => ({ ...f, qrisImageUrl: url }))}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[var(--line)]">
            <TextAreaField
              label="Info rekening Transfer Bank"
              rows={2}
              value={form.bankInfo || ""}
              onChange={(e) => setForm((f) => ({ ...f, bankInfo: e.target.value }))}
            />
            <TextAreaField
              label="Pesan penutup struk thermal"
              rows={2}
              value={form.receiptFooter}
              onChange={(e) =>
                setForm((f) => ({ ...f, receiptFooter: e.target.value }))
              }
            />
          </div>

          <div className="pt-2">
            <NumberStepper
              label="Batas default stok menipis"
              value={form.lowStockThreshold}
              min={0}
              max={999}
              onChange={(val) =>
                setForm((f) => ({ ...f, lowStockThreshold: val }))
              }
            />
          </div>
        </div>
      ) : (
        <div className="rounded-[6px] border border-[var(--line)] bg-elevated overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface border-b border-[var(--line)] text-left text-[12px] text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Nama</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Peran</th>
                  <th className="px-4 py-3 font-medium">Dibuat</th>
                  <th className="px-4 py-3 font-medium text-right">Status Aktif</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-bg/45">
                    <td className="px-4 py-3 font-medium text-ink">{u.name}</td>
                    <td className="px-4 py-3 text-muted">{u.email}</td>
                    <td className="px-4 py-3">
                      <Badge tone={u.role === "OWNER" ? "success" : "neutral"}>
                        {u.role === "OWNER" ? "Owner" : "Kasir"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-muted whitespace-nowrap">
                      {formatDateID(u.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end">
                        <div className="w-24">
                          <Switch
                            label={u.isActive ? "Aktif" : "Off"}
                            checked={u.isActive}
                            disabled={u.id === currentUserId}
                            onChange={() => void toggleUserActive(u)}
                          />
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title="Tambah akun pengguna"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setUserModalOpen(false)}>
              Batal
            </Button>
            <Button variant="primary" loading={saving} onClick={createUser}>
              <Plus className="h-4 w-4" />
              Buat akun
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <TextField
            label="Nama lengkap"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Mis. Kasir Pagi"
          />
          <TextField
            label="Email"
            type="email"
            required
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="kasir2@tokoakifah.local"
          />
          <PasswordField
            label="Kata sandi"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Minimal 6 karakter"
          />
          <Select
            label="Peran akses"
            value={newRole}
            onChange={(val) => setNewRole(val as "OWNER" | "KASIR")}
            options={[
              {
                value: "KASIR",
                label: "Kasir",
                description: "Akses POS, lihat stok, riwayat hari ini",
              },
              {
                value: "OWNER",
                label: "Owner",
                description: "Akses penuh dashboard, belanja, opname & pengaturan",
              },
            ]}
          />
        </div>
      </Modal>
    </div>
  );
}
