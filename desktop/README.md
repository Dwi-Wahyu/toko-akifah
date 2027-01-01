# TOKO AKIFAH — Backoffice Desktop (Tauri v2)

Aplikasi desktop backoffice & kasir POS untuk **TOKO AKIFAH**, dibangun dengan **Tauri v2 + Vite + React 19 + TypeScript + Tailwind v4**, berbagi tipe & skema validasi **`yup`** dari `../packages/shared/`.

Terhubung langsung ke API Next.js produksi (`https://toko-akifah.dwiwahyu.com/api/*`) menggunakan autentikasi **Bearer token** (URL server bisa diubah di layar login).

## Kenapa Build `.msi` Lewat GitHub Actions (`windows-latest`)?

WiX Toolset (`candle.exe` / `light.exe`) yang dipakai Tauri v2 untuk membuat installer **`.msi`** hanya tersedia di Windows dan tidak dapat di-cross-compile secara reliabel dari Linux. Workflow `.github/workflows/desktop-msi.yml` menjalankan build native di runner **`windows-latest`** dan menyertakan **WebView2 `embedBootstrapper`** agar aplikasi pasti berjalan mulus bahkan di PC Windows 10 baru.

## Cara Build & Download `.msi` Langsung dari Laptop Linux

Pastikan perubahan sudah di-push ke GitHub, lalu jalankan:

```bash
# 1. Trigger build Windows MSI di GitHub Actions
gh workflow run desktop-msi.yml

# 2. Pantau sampai selesai
gh run watch

# 3. Download file installer .msi ke laptop Linux Anda
gh run download --name toko-akifah-windows-msi --dir ./msi-output
```

Atau buat tag rilis baru agar otomatis terbit di halaman **GitHub Releases**:

```bash
git tag desktop-v1.0.0
git push origin desktop-v1.0.0
```

## Development Lokal (Linux)

```bash
cd desktop
npm install
npm run dev       # Browser preview di http://127.0.0.1:1420
npm run build     # Typecheck + static production bundle (dist/)
```
