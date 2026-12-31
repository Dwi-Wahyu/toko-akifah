# Blueprint — TOKO AKIFAH POS & Storefront

Aplikasi **Point of Sale (POS)**, inventori, pembukuan belanja & opname, serta **katalog produk publik dengan pemesanan WhatsApp** untuk **TOKO AKIFAH** (Desa Tonrong Rijang, Kec. Baranti, Kab. Sidenreng Rappang, Sulawesi Selatan — `-3.8094139616844966, 119.76916398601881`).

---

## 1. Tech Stack

- **Framework**: Next.js 16 (App Router, TypeScript, Server Actions + Route Handlers)
- **UI & Styling**: Tailwind CSS v4 + CSS Design Tokens (`green-mat-chocolate` + `Figtree`)
- **Database**: PostgreSQL (Prisma Postgres / Vercel Postgres compatible) dengan **Prisma ORM 7.10.1** + `@prisma/adapter-pg`
- **Object Storage**: **Cloudflare R2** (via `@aws-sdk/client-s3`, kompatibel presigned/direct server upload)
- **Charts**: Recharts 3
- **Barcode Scanning**: USB HID Keyboard Scanner listener + Kamera browser (`@zxing/browser` / `BarcodeDetector` fallback)
- **Auth**: Custom HTTP-only signed session cookie + `scrypt` password hashing (Node crypto, zero external SaaS auth dependency, RBAC: `OWNER` | `KASIR`)
- **Validation**: Zod v4
- **Deploy Target**: Vercel

---

## 2. Design System (`design-taste-frontend` — `green-mat-chocolate`)

- **Palette** (90–95% neutral hangat, 1 aksen hijau natural, tanpa violet):
  - Ground utama: `#e5e1d8` (Bone)
  - Surface alternatif: `#dad5ca` (Stone Paper)
  - Surface elevated / input: `#f4f1ea` (Warm Chalk)
  - Ink utama: `#2a1d17` (Espresso Chocolate, rasio kontras ~12:1)
  - Muted text: `#5e4f45` (rasio kontras ≥ 5.5:1 pada ground)
  - Accent / Primary Action: `#456f3a` (Earthy Leaf Green — selaras dengan CTA WhatsApp, teks putih `#ffffff` kontras ~5.9:1)
  - Dark Inverse Band / Footer: `#2a1d17` dengan teks `#e5e1d8`
  - Status semantik: Danger `#9e2a2b`, Warning `#9a5d14`, Success `#456f3a`
- **Typography**: `Figtree` (`400`, `500`, `600`) — ramah, sangat terbaca untuk harga/angka kasir (`tabular-nums`), tracking ketat pada display heading.
- **Custom Input Rule**: Tidak ada native HTML `<select>`, `<input type="date">`, `<input type="checkbox">`, `<input type="radio">`, `<input type="number">` spinner, atau tombol `<input type="file">` bawaan browser. Seluruh kontrol form memakai komponen custom di `src/components/ui/`:
  - `Button`, `TextField`, `PasswordField`, `TextAreaField`, `SearchField`
  - `CurrencyField`, `NumberStepper`
  - `Select` (custom ARIA listbox + keyboard nav + search)
  - `DatePicker` (custom calendar popover Bahasa Indonesia, single & range mode)
  - `Checkbox`, `RadioGroup`, `Switch`
  - `FileDropzone` (custom drag-and-drop & preview → upload ke Cloudflare R2)
  - `SegmentedTabs`, `Modal`, `Drawer`, `ConfirmDialog`, `Toast`, `Badge`, `Pagination`

---

## 3. Arsitektur Fitur

### Publik (Landing Page & Katalog WA)
- **`/`** — Landing page modern Toko Akifah (`design-taste-frontend`, kind: `place`):
  - Hero editorial dengan foto etalase, nilai utama toko, jam buka (editable di Settings), dan CTA langsung ke Katalog & Google Maps Tonrong Rijang.
  - Katalog produk dengan filter kategori custom, pencarian, dan status stok (`Tersedia` / `Stok Menipis` / `Habis` — angka stok pasti disembunyikan).
  - **Keranjang WhatsApp** (drawer sisi kanan): multi-produk, atur jumlah, pilih `Ambil di Toko` atau `Antar`, isi nama/alamat/catatan, kirim ringkasan pesanan terformat rapi ke nomor WhatsApp Toko Akifah.
  - Info lokasi (`-3.8094139616844966, 119.76916398601881`), jam operasional, dan footer gelap hangat.

### Backoffice Kasir & Admin (`/admin` + `/pos` + `/login`)
- **Role `KASIR`**:
  - `/pos` — Layar Kasir cepat (pencarian nama/SKU, listener USB barcode scanner, modal scanner kamera, keranjang transaksi, pembayaran **Tunai** dengan hitung kembalian & nominal cepat, **QRIS** dengan preview QRIS statis, **Transfer Bank**).
  - Output struk: **Cetak Thermal 58mm/80mm** via browser (`@media print`) + **Kirim ringkasan struk ke WhatsApp**.
  - `/admin/transactions` — Riwayat transaksi hari ini & cetak ulang / kirim ulang WA.
  - `/admin/products` — Lihat daftar produk & sisa stok (read-only untuk Kasir).
- **Role `OWNER` (akses penuh)**:
  - `/admin` — Dashboard Revenue: filter rentang tanggal (Hari ini, 7 hari, Bulan ini, Custom `DatePicker`), KPI omzet, estimasi laba kotor (moving average HPP), belanja stok, pengeluaran operasional, jumlah transaksi, grafik Recharts omzet vs belanja/beban, produk terlaris, alert stok menipis, dan **Export CSV** + cetak ringkasan.
  - `/admin/products` & `/admin/categories` — CRUD lengkap produk (satuan tunggal, SKU/barcode, harga jual, harga modal, stok awal, min stok, foto produk ke R2, toggle tampil di landing page & aktif) dan kategori.
  - `/admin/purchases` — Tab **Belanja Stok** (supplier opsional, item + qty + harga beli → otomatis update stok & **HPP moving average**, upload foto nota ke R2) + Tab **Pengeluaran Operasional** (listrik, plastik, bensin, dll + foto bukti opsional).
  - `/admin/opname` — **Stok Opname batch per sesi/kategori** (input stok fisik → hitung selisih otomatis → isi alasan → terapkan ke stok secara atomik) + **Kartu Stok / Riwayat Mutasi Stok** (masuk belanja, keluar terjual, penyesuaian opname).
  - `/admin/transactions` — Seluruh riwayat transaksi dengan filter tanggal, metode bayar, pencarian kode struk, detail item, cetak/WA, dan Export CSV.
  - `/admin/settings` — Pengaturan toko (nama, tagline, alamat, koordinat Maps, nomor WA, jam buka, upload foto hero & QRIS statis ke R2, footer struk thermal) + Manajemen akun `OWNER` & `KASIR`.

---

## 4. Environment Variables (`.env.example`)

```env
DATABASE_URL="postgresql://user:pass@host:5432/toko_akifah?sslmode=require"
DATABASE_URL_POOLED="postgresql://user:pass@host-pooler:5432/toko_akifah?sslmode=require"
SESSION_SECRET="replace-with-32-byte-random-hex"

# Cloudflare R2
R2_ACCOUNT_ID=""
R2_ACCESS_KEY_ID=""
R2_SECRET_ACCESS_KEY=""
R2_BUCKET_NAME=""
R2_PUBLIC_URL=""

# Optional default store WA (can be overridden in Settings DB)
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

---

## 5. Rencana Struktur Folder

```text
toko-akifah/
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
├── prisma.config.ts
├── public/images/
└── src/
    ├── app/
    │   ├── layout.tsx
    │   ├── globals.css
    │   ├── page.tsx                  # Landing Page + Katalog WA
    │   ├── login/page.tsx
    │   ├── pos/page.tsx              # Backoffice Kasir (POS)
    │   ├── admin/                    # Dashboard, Products, Categories, Purchases, Opname, Transactions, Settings
    │   └── api/                      # Auth, Upload R2, Export CSV, Products, Transactions, etc.
    ├── components/
    │   ├── ui/                       # 100% custom form & UI controls
    │   ├── storefront/               # Hero, Catalog, WaCartDrawer, Footer
    │   ├── pos/                      # PosClient, BarcodeScannerModal, ReceiptModal
    │   └── admin/                    # Sidebar, DashboardCharts, CRUD managers
    └── lib/
        ├── prisma.ts                 # Prisma 7 + @prisma/adapter-pg singleton
        ├── auth.ts                   # scrypt + HMAC signed session cookies + RBAC guards
        ├── r2.ts                     # Cloudflare R2 S3 client helpers
        ├── format.ts                 # Rupiah, tanggal WITA, WhatsApp message formatter
        ├── csv.ts                    # Safe CSV export helper
        └── validators.ts             # Zod schemas
```
