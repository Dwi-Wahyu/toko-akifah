# TOKO AKIFAH — POS & Storefront

Aplikasi **Point of Sale (POS)**, pencatatan belanja stok & beban operasional, stok opname dengan kartu stok, dashboard revenue, serta **landing page katalog produk dengan pemesanan langsung ke WhatsApp** untuk **TOKO AKIFAH** (Desa Tonrong Rijang, Kec. Baranti, Kab. Sidenreng Rappang, Sulawesi Selatan).

## Fitur Utama

- **Landing Page & Keranjang WhatsApp (`/`)**:
  - Menampilkan suasana toko, jam buka, lokasi Google Maps (`-3.8094139616844966, 119.76916398601881`), dan katalog produk aktif.
  - Status stok publik hanya menampilkan **Tersedia / Stok Menipis / Habis**.
  - Keranjang belanja multi-item (tersimpan di browser) untuk **Ambil di Toko**, lalu kirim ringkasan terformat ke WhatsApp toko (tanpa pengantaran).
- **Kasir POS (`/pos`)**:
  - Pencarian cepat nama/SKU, listener **USB Barcode Scanner**, dan **Scan Barcode Kamera** browser.
  - Metode pembayaran **Tunai** (hitung kembalian & tombol nominal cepat), **QRIS** (gambar QRIS statis), dan **Transfer Bank**.
  - Cetak **struk thermal 58mm/80mm** via browser dan kirim ringkasan struk ke WhatsApp.
- **Dashboard Revenue (`/admin`)** *(Owner)*:
  - Filter preset (Hari ini, 7 hari, Bulan ini) dan rentang kustom dengan custom `DatePicker`.
  - KPI Omzet, Estimasi Laba Kotor (moving average HPP), Belanja Stok, Beban Operasional, Estimasi Laba Bersih.
  - Grafik harian, produk terlaris, peringatan stok menipis, serta Export CSV.
- **Produk & Kategori (`/admin/products`, `/admin/categories`)**:
  - CRUD lengkap (Owner) + upload foto ke **Cloudflare R2** + toggle visibilitas landing page.
  - Kasir memiliki akses lihat sisa stok (read-only).
- **Belanja Stok & Pengeluaran (`/admin/purchases`)** *(Owner)*:
  - Catat belanja restok (supplier opsional, item, qty, harga beli, foto nota R2) — otomatis menambah stok dan menghitung ulang **HPP rata-rata tertimbang (moving average)**.
  - Catat pengeluaran operasional non-stok (listrik, plastik, transport, dll).
- **Stok Opname & Kartu Stok (`/admin/opname`)** *(Owner)*:
  - Input stok fisik per kategori atau semua produk, lihat selisih otomatis + alasan, terapkan penyesuaian stok sekaligus, serta pantau log mutasi stok.
- **Pengaturan Toko & Akun (`/admin/settings`)** *(Owner)*:
  - Edit nama toko, tagline, alamat, koordinat Maps, **nomor WhatsApp**, **jam buka dan tutup**, unggah **gambar QRIS** & foto hero ke R2, footer struk, dan kelola akun Owner/Kasir.
- **Backoffice Desktop Windows (`.msi`)**:
  - Aplikasi desktop **Tauri v2** di folder `desktop/` yang terhubung ke `/api/*` via **Bearer token** + CORS (`src/proxy.ts`), berbagi tipe & validasi **`yup`** dari `packages/shared/`.
  - Installer `.msi` dibangun otomatis di GitHub Actions `windows-latest` (`.github/workflows/desktop-msi.yml`).

## Dokumentasi Lengkap

Seluruh dokumentasi proyek tersimpan rapi di folder [`docs/`](./docs/README.md):
- [`docs/DESKTOP_BACKOFFICE.md`](./docs/DESKTOP_BACKOFFICE.md) — Tauri v2 desktop, migrasi `yup`, Bearer auth & CORS, dan build Windows `.msi`
- [`docs/BLUEPRINT.md`](./docs/BLUEPRINT.md) — Blueprint arsitektur & fitur
- [`docs/COLOR_PALETTE.md`](./docs/COLOR_PALETTE.md) — Sistem palet warna
- [`docs/PROPOSED_UPDATE_COLOR_PALETTE.md`](./docs/PROPOSED_UPDATE_COLOR_PALETTE.md) — Usulan pembaruan palet warna

## Setup Lokal

1. **Salin file environment**
   ```bash
   cp .env.example .env
   ```
   Isi `DATABASE_URL`, `DATABASE_URL_POOLED`, `SESSION_SECRET`, dan kredensial Cloudflare R2 (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL`).

2. **Push schema ke PostgreSQL & jalankan seed**
   ```bash
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```
   Akun awal seed diambil dari environment variables `.env`:
   - Owner: `SEED_OWNER_EMAIL` / `SEED_OWNER_PASSWORD`
   - Kasir: `SEED_KASIR_EMAIL` / `SEED_KASIR_PASSWORD`

3. **Jalankan server development**
   ```bash
   npm run dev
   ```

## Deploy ke Vercel

1. Hubungkan repository / folder `toko-akifah` sebagai Root Directory di Vercel.
2. Tambahkan integrasi **Prisma Postgres** (atau PostgreSQL lainnya) agar `DATABASE_URL` dan `DATABASE_URL_POOLED` terisi otomatis.
3. Tambahkan environment variables `SESSION_SECRET` dan kredensial **Cloudflare R2** di Vercel Project Settings.
4. Build Command default (`npm run build`) sudah menjalankan `prisma generate && next build`.
5. Setelah deploy pertama, jalankan `npx prisma db push && npm run db:seed` terhadap database produksi (gunakan direct `DATABASE_URL`).

## Komponen Input Custom

Seluruh input menggunakan komponen custom di `src/components/ui/` tanpa dropdown, kalender, checkbox, radio, toggle, number spinner, atau tombol file bawaan browser:
- `TextField`, `PasswordField`, `SearchField`, `TextAreaField`
- `CurrencyField`, `NumberStepper`
- `Select` (custom ARIA listbox dengan pencarian & navigasi keyboard)
- `DatePicker` (custom kalender Bahasa Indonesia)
- `Checkbox`, `RadioGroup`, `Switch`
- `FileDropzone` (upload drag-and-drop ke Cloudflare R2)
- `Modal`, `Drawer`, `ConfirmDialog`, `SegmentedTabs`, `Toast`
