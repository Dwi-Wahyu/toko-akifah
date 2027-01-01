# Backoffice Desktop Windows (Tauri v2) & API Integration

Dokumentasi ini merangkum arsitektur pemisahan backoffice desktop **TOKO AKIFAH**, migrasi validasi terpadu ke **`yup`**, dukungan autentikasi **Bearer token + CORS**, serta alur build installer Windows **`.msi`** melalui GitHub Actions.

---

## 1. Arsitektur Monorepo

Seluruh komponen tetap berada di satu repository (`toko-akifah`) agar kontrak tipe dan validasi tidak pernah meleset:

| Folder | Peran | Stack |
|---|---|---|
| `src/` | Storefront publik, PWA kasir web, dan REST API (`/api/*`) | Next.js 16 (App Router), React 19, Prisma 7, PostgreSQL, Cloudflare R2 |
| `packages/shared/` | Tipe bersama, skema validasi **`yup`**, dan helper format | TypeScript, `yup` (`safeValidate()`) |
| `desktop/` | Aplikasi backoffice & kasir POS desktop | Tauri v2, Vite 7, React 19, TypeScript, Tailwind v4, Recharts, `yup` |
| `.github/workflows/desktop-msi.yml` | Build installer native Windows `.msi` | GitHub Actions (`windows-latest`) |

> **Catatan printer:** Integrasi ESC/POS thermal printer langsung sengaja ditunda untuk tahap berikutnya; saat ini cetak struk menggunakan dialog `window.print()`.

---

## 2. Validasi Terpadu dengan `yup` (Menggantikan `zod`)

- Seluruh skema validasi bersama berada di [`packages/shared/src/validators.ts`](../packages/shared/src/validators.ts) dan diekspor bersama tipe serta formatter lewat [`packages/shared/src/index.ts`](../packages/shared/src/index.ts).
- Helper `safeValidate(schema, input)` membungkus `validateSync(..., { abortEarly: true, stripUnknown: true })` dan mengembalikan `{ success: true, data }` atau `{ success: false, error }`.
- `zod` telah dihapus sepenuhnya dari root `package.json`; seluruh route API di `src/app/api/*` dan form desktop memakai `yup`.
- `src/lib/validators.ts` dan `src/lib/format.ts` di aplikasi web hanya me-re-export dari `@shared/*`.

---

## 3. Autentikasi Bearer Token & CORS (Next.js 16)

Agar aplikasi desktop Tauri dapat mengakses API produksi lintas origin:

- **Bearer Auth ([`src/lib/auth.ts`](../src/lib/auth.ts)):**
  - Server memeriksa header `Authorization: Bearer <token>` terlebih dahulu, lalu jatuh ke cookie HTTP-only `akifah_session` untuk klien web/PWA.
  - `POST /api/auth/login` mengembalikan `{ token, user }` sehingga desktop dapat menyimpan token sesi secara lokal.
- **CORS Preflight ([`src/proxy.ts`](../src/proxy.ts)):**
  - Menggunakan konvensi Next.js 16 (`proxy.ts`, menggantikan `middleware.ts`) untuk path `/api/:path*`.
  - Origin Tauri yang diizinkan secara bawaan:
    - `http://tauri.localhost`
    - `https://tauri.localhost`
    - `tauri://localhost`
    - `http://localhost:1420`, `http://127.0.0.1:1420`, `http://localhost:5173`
    - Origin tambahan opsional melalui env `DESKTOP_ALLOWED_ORIGINS` (dipisah koma).
  - Menangani request `OPTIONS` dengan status `204`, header `Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS`, dan `Access-Control-Allow-Headers: Content-Type, Authorization`.

### Verifikasi Endpoint Live

```bash
BASE="https://toko-akifah.dwiwahyu.com"

# 1. Cek CORS preflight dari origin Tauri (harus 204 + Access-Control-Allow-Origin)
curl -si -X OPTIONS \
  -H "Origin: http://tauri.localhost" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: Content-Type, Authorization" \
  "${BASE}/api/auth/login" | grep -iE "^HTTP/|access-control-"

# 2. Login dan dapatkan Bearer token
curl -sS -X POST \
  -H "Content-Type: application/json" \
  -H "Origin: http://tauri.localhost" \
  -d '{"email":"<email>","password":"<password>"}' \
  "${BASE}/api/auth/login"

# 3. Akses /api/sync hanya dengan Authorization: Bearer <token> (tanpa cookie)
curl -sS -H "Authorization: Bearer <TOKEN>" \
  -H "Origin: http://tauri.localhost" \
  "${BASE}/api/sync"
```

---

## 4. Build Installer Windows `.msi` via GitHub Actions

WiX Toolset yang dipakai Tauri v2 untuk membuat installer **`.msi`** hanya tersedia di Windows dan tidak dapat di-cross-compile secara reliabel dari Linux. Oleh karena itu build `.msi` dijalankan secara native di runner **`windows-latest`** melalui [`.github/workflows/desktop-msi.yml`](../.github/workflows/desktop-msi.yml).

### Konfigurasi Penting (`desktop/src-tauri/tauri.conf.json`)
- `bundle.targets`: `["msi"]` (khusus installer `.msi`).
- `bundle.windows.webviewInstallMode`: `{ "type": "embedBootstrapper" }` agar otomatis memasang WebView2 pada Windows 10/11 yang belum memilikinya.
- `bundle.windows.wix.language`: `["en-US"]`.

### Perbaikan Standalone CI Build
Agar folder `desktop/` dapat di-build tanpa meng-install `node_modules` di root repository:

1. **Resolusi modul `yup` dari `desktop/node_modules`** (commit `0b1da22`):
   - Di `desktop/tsconfig.json`, tambahkan `"yup": ["./node_modules/yup"]` pada `compilerOptions.paths`.
   - Di `desktop/vite.config.ts`, tambahkan alias `yup: path.resolve(__dirname, "./node_modules/yup")`.
   - *Akar masalah sebelumnya:* TypeScript memeriksa `../packages/shared/src/validators.ts` lalu mencari `node_modules` ke atas menuju root repo, bukan ke `desktop/node_modules`.
2. **Isolasi konfigurasi PostCSS Vite** (commit `31c463c`):
   - Di `desktop/vite.config.ts`, tambahkan:
     ```ts
     css: {
       postcss: {
         plugins: [],
       },
     },
     ```
   - *Akar masalah sebelumnya:* Vite menelusuri direktori induk dan memuat `postcss.config.mjs` milik Next.js root yang membutuhkan `@tailwindcss/postcss`, padahal `desktop/` memakai plugin `@tailwindcss/vite`.

### Cara Trigger & Unduh Installer `.msi` dari Laptop Linux

```bash
# 1. Jalankan workflow build Windows MSI
gh workflow run desktop-msi.yml --repo Dwi-Wahyu/toko-akifah --ref main

# 2. Lihat daftar run terbaru
gh run list --repo Dwi-Wahyu/toko-akifah --workflow=desktop-msi.yml --limit 5

# 3. Pantau run sampai selesai
gh run watch <RUN_ID> --repo Dwi-Wahyu/toko-akifah --exit-status

# 4. Unduh artifact .msi ke lokal
gh run download <RUN_ID> --repo Dwi-Wahyu/toko-akifah --name toko-akifah-windows-msi --dir ./msi-output
```

Untuk mempublikasikan rilis otomatis ke halaman **GitHub Releases**, push tag berawalan `desktop-v*`:

```bash
git tag desktop-v1.0.0
git push origin desktop-v1.0.0
```

### Status Build Terverifikasi
- **Run sukses:** [`53149975276`](https://github.com/Dwi-Wahyu/toko-akifah/actions/runs/53149975276) (commit `31c463c`, durasi `5m48s`, runner `windows-latest`).
- **Artifact:** `toko-akifah-windows-msi` (~4,6 MB zip berisi installer `.msi`).

---

## 5. Development Desktop Lokal (Linux)

```bash
cd desktop
npm install
npm run dev       # Preview UI di http://127.0.0.1:1420
npm run build     # Typecheck (tsc --noEmit) + static bundle (dist/)
```

Default URL server di layar login mengarah ke `https://toko-akifah.dwiwahyu.com` dan dapat diubah langsung untuk pengujian terhadap server lokal.

---

## 6. Checklist Produksi

- **Cloudflare R2:** Pastikan `R2_BUCKET_NAME` dan `R2_PUBLIC_URL` terisi pada environment server agar unggah gambar (produk, nota, foto hero, dan gambar QRIS di `/admin/settings`) berfungsi.
- **Keamanan:** File `docs/DEPLOY_LOCAL.md`, `.env`, `credentials*`, dan skrip deploy selalu masuk `.gitignore` dan tidak pernah di-commit ke repository publik.
