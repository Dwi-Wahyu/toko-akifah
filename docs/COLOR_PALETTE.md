# Color Palette — TOKO AKIFAH

Dokumentasi palet warna resmi yang digunakan pada aplikasi **TOKO AKIFAH** (Web Next.js, Desktop Tauri, PWA, dan halaman offline).

- **Nama palet:** `red-blue-white` *(Merah, Biru & Putih)*
- **Sumber utama:**
  - Web: [`src/app/globals.css`](src/app/globals.css)
  - Desktop: [`desktop/src/index.css`](desktop/src/index.css)
  - PWA & Meta: [`src/app/manifest.ts`](src/app/manifest.ts), [`src/app/layout.tsx`](src/app/layout.tsx), [`public/offline.html`](public/offline.html)

> **Pemetaan 3 bar logo (merah · biru · putih):**
> - **Biru** → aksen utama (`--accent`), CTA, focus ring, bar *Omzet*.
> - **Merah** → brand mark & semantik bahaya (`--danger`), aksi hapus, error, stok habis.
> - **Putih tulang** → background, surface, elevated card (`--bg`, `--surface`, `--surface-elevated`).

---

## 1. Warna Dasar & Permukaan (Light Theme)

Digunakan sebagai latar halaman, kartu, surface bertingkat, tipografi, dan garis pemisah utama.

| Peran | CSS Variable | Tailwind Token | Nilai | Kegunaan |
| :--- | :--- | :--- | :--- | :--- |
| Background | `--bg` | `bg-bg` / `--color-bg` | `#f1f0ee` | Latar belakang utama halaman, modal, drawer |
| Surface | `--surface` | `bg-surface` / `--color-surface` | `#e4e3e0` | Area sekunder, tombol sekunder |
| Surface Elevated | `--surface-elevated` | `bg-elevated` / `--color-elevated` | `#fbfbf9` | Kartu terangkat, popover dropdown, `DatePicker`, tooltip grafik |
| Surface Hover | `--surface-hover` | — | `#d8d7d3` | State hover pada surface/kontrol |
| Ink (Teks Utama) | `--ink` | `text-ink` / `--color-ink` | `#1b2030` | Teks utama, judul, angka penting |
| Muted (Teks Sekunder) | `--muted` | `text-muted` / `--color-muted` | `#565a66` | Label, deskripsi, teks pendukung, axis grafik |
| Line | `--line` | `border-line` / `--color-line` | `rgba(27, 32, 48, 0.14)` | Garis pemisah/border halus |
| Line Strong | `--line-strong` | — | `rgba(27, 32, 48, 0.28)` | Border tegas pada modal, drawer, dropdown, `DatePicker` |

---

## 2. Warna Aksen Utama (Brand Accent — Biru)

Digunakan untuk aksi utama (CTA), fokus, status aktif, dan indikator omzet.

| Peran | CSS Variable | Tailwind Token | Nilai | Kegunaan |
| :--- | :--- | :--- | :--- | :--- |
| Accent | `--accent` | `bg-accent` / `--color-accent` | `#2456a6` | Tombol utama, focus ring, bar *Omzet* pada grafik |
| Accent Hover | `--accent-hover` | `bg-accent-hover` / `--color-accent-hover` | `#1a3f7d` | State hover/aktif tombol utama |
| Accent Soft | `--accent-soft` | — | `rgba(36, 86, 166, 0.12)` | Latar halus badge/highlight bernuansa biru |
| Accent Ink | `--accent-ink` | — | `#ffffff` | Teks/ikon di atas latar `--accent` |

---

## 3. Tema Terbalik (Inverted / Dark Surface)

Digunakan untuk bagian kontras gelap seperti blok informasi/footer, toast gelap, atau elemen bernuansa biru-arang tua.

| Peran | CSS Variable | Tailwind Token | Nilai | Kegunaan |
| :--- | :--- | :--- | :--- | :--- |
| Inverted Background | `--inv-bg` | `bg-inv-bg` / `--color-inv-bg` | `#1b2030` | Latar bagian gelap |
| Inverted Surface | `--inv-surface` | `bg-inv-surface` / `--color-inv-surface` | `#262c3e` | Permukaan kartu di dalam area gelap |
| Inverted Ink | `--inv-ink` | `text-inv-ink` / `--color-inv-ink` | `#f1f0ee` | Teks utama di atas latar gelap |
| Inverted Muted | `--inv-muted` | — | `#b4b8c4` | Teks sekunder di atas latar gelap |
| Inverted Line | `--inv-line` | — | `rgba(241, 240, 238, 0.16)` | Border/garis pemisah di atas latar gelap |

---

## 4. Warna Semantik (Status)

Digunakan untuk peringatan stok, error validasi, aksi destruktif, dan beban operasional.

| Peran | CSS Variable | Tailwind Token | Nilai | Kegunaan |
| :--- | :--- | :--- | :--- | :--- |
| Danger | `--danger` | `text-danger` / `--color-danger` | `#b02a2a` | Error, aksi hapus, status stok habis, brand red |
| Danger Soft | `--danger-soft` | — | `rgba(176, 42, 42, 0.12)` | Latar halus badge/alert error |
| Warning | `--warning` | `text-warning` / `--color-warning` | `#a86a00` | Peringatan, stok menipis, bar *Beban Ops* pada grafik |
| Warning Soft | `--warning-soft` | — | `rgba(168, 106, 0, 0.13)` | Latar halus badge/alert peringatan |

---

## 5. Warna Tambahan di Komponen

Beberapa warna dipakai langsung pada komponen tertentu (tidak didefinisikan sebagai CSS variable):

| Nilai | Kegunaan | Lokasi |
| :--- | :--- | :--- |
| `#7fb3e8` | Ikon aksen terang di atas latar gelap / kamera (jam buka, centang sukses toast, bingkai scan barcode) | `StorefrontClient.tsx`, `Toast.tsx`, `BarcodeScannerModal.tsx` |
| `#1a1a1a` | Teks pratinjau struk thermal di layar (`bg-white`) | `ReceiptModal.tsx` |
| `#ffffff` / `#000000` | Latar & teks saat cetak struk thermal (`@media print`) | `globals.css`, `desktop/src/index.css` |
| `rgba(27, 32, 48, 0.07)` | Hover halus tombol ghost/transparan | `Button.tsx` |
| `rgba(27, 32, 48, 0.1)` | Garis grid putus-putus grafik Recharts | `DashboardClient.tsx`, `desktop/src/App.tsx` |
| `rgba(27, 32, 48, 0.2)` | Garis axis & border tooltip grafik Recharts | `DashboardClient.tsx` |
| `rgba(27, 32, 48, 0.22)` / `0.36` | Thumb scrollbar & state hover scrollbar | `globals.css` |
| `rgba(27, 32, 48, 0.12 – 0.28)` | Bayangan (box-shadow) modal, drawer, dropdown, toast, dan tombol mengambang | `Overlay.tsx`, `Select.tsx`, `DatePicker.tsx`, `Toast.tsx`, `PosClient.tsx`, `StorefrontClient.tsx` |

### Warna Seri Grafik Dashboard

Digunakan pada grafik batang perbandingan harian di Dashboard Admin & Desktop:

| Seri Data | Warna | Kode Hex |
| :--- | :--- | :--- |
| Omzet | Accent Blue | `#2456a6` |
| Belanja Stok | Blue-Ink | `#1b2030` |
| Beban Operasional | Warning Amber | `#a86a00` |

> Opsional: jika ingin menonjolkan bar merah pada logo di grafik, `Beban Operasional` boleh memakai `#b02a2a` *(danger)* — tetapi versi default di atas menjaga semantik warning tetap amber.

---

## 6. Konfigurasi PWA & Offline

| File | Properti | Nilai |
| :--- | :--- | :--- |
| `src/app/manifest.ts` | `background_color` | `#f1f0ee` |
| `src/app/manifest.ts` | `theme_color` | `#f1f0ee` |
| `src/app/layout.tsx` | `viewport.themeColor` | `#f1f0ee` |
| `public/offline.html` | `background` / `card` / `primary` / `secondary` | `#f1f0ee` / `#fbfbf9` / `#2456a6` / `#e4e3e0` |

---

## 7. Snippet CSS (`:root` & Tailwind v4 `@theme`)

```css
:root {
  /* Palette: red-blue-white (Merah, Biru & Putih) */
  --bg: #f1f0ee;
  --surface: #e4e3e0;
  --surface-elevated: #fbfbf9;
  --surface-hover: #d8d7d3;
  --ink: #1b2030;
  --muted: #565a66;
  --line: rgba(27, 32, 48, 0.14);
  --line-strong: rgba(27, 32, 48, 0.28);

  --accent: #2456a6;
  --accent-hover: #1a3f7d;
  --accent-soft: rgba(36, 86, 166, 0.12);
  --accent-ink: #ffffff;

  --inv-bg: #1b2030;
  --inv-surface: #262c3e;
  --inv-ink: #f1f0ee;
  --inv-muted: #b4b8c4;
  --inv-line: rgba(241, 240, 238, 0.16);

  --danger: #b02a2a;
  --danger-soft: rgba(176, 42, 42, 0.12);
  --warning: #a86a00;
  --warning-soft: rgba(168, 106, 0, 0.13);
}

@theme inline {
  --color-bg: var(--bg);
  --color-surface: var(--surface);
  --color-elevated: var(--surface-elevated);
  --color-ink: var(--ink);
  --color-muted: var(--muted);
  --color-line: var(--line);
  --color-accent: var(--accent);
  --color-accent-hover: var(--accent-hover);
  --color-inv-bg: var(--inv-bg);
  --color-inv-surface: var(--inv-surface);
  --color-inv-ink: var(--inv-ink);
  --color-danger: var(--danger);
  --color-warning: var(--warning);
}
