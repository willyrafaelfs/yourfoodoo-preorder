<!-- [AI] prompt: "Tulis AGENTS.md, docs/POLA-CRUD.md, dan README.md yang menjadi aturan bersama agar keempat modul dibangun dengan pola, tampilan, dan konvensi yang sama." -->

# Aturan untuk AI agent — Yourfoodoo Pre-Order (Kelompok 4)

Berlaku untuk semua AI agent (Claude Code, Copilot, Codex, dsb.) yang bekerja di repo ini.
Aturan Git, pesan commit, tabel penamaan, dan fungsi integrasi antarmodul ada di
[CONTRIBUTING.md](CONTRIBUTING.md) — baca dan patuhi; isinya tidak disalin ulang di sini.
Pola satu fitur CRUD (daftar, tambah, ubah, hapus) ada di `docs/POLA-CRUD.md`.

## 1. Stack dan versi

| Bagian | Versi | Catatan |
| --- | --- | --- |
| Node.js | 24 LTS (`engines: >=24`, `.nvmrc`) | npm |
| Next.js | 16.5 App Router, Turbopack | `cacheComponents` sengaja **dimatikan** di `next.config.ts` |
| React | 19.3 | |
| TypeScript | 5 | alias `@/*` → `src/*` |
| Tailwind CSS | 4 | tema di `src/app/globals.css` |
| shadcn/ui | basis Radix (`asChild`), ikon lucide | komponen di `src/components/ui` |
| Zod | 4 | lihat catatan di bawah |
| Drizzle ORM + drizzle-kit | 0.45 / 0.31, driver `pg` | |
| PostgreSQL | 18 (lokal, `yourfoodoo_dev`) | belum dipasang di hosting |

Login email + password memakai session di server (tabel `sesi`), bukan Auth.js; lihat bagian 8. Login Google (Tugas 9 untuk pelanggan; revisi dosen juga untuk admin dan staf) memakai tabel `sesi` yang sama, tanpa Auth.js.

**Next.js 16** (bisa berbeda dari data latihmu):
- `params` dan `searchParams` pada page/layout adalah **Promise** → `const { id } = await params;`
- `middleware.ts` sudah diganti `proxy.ts` (`src/proxy.ts`, penyaring cookie sesi).
- Turbopack adalah bundler default untuk `dev` dan `build`.
- Form memakai Server Actions + `useActionState` (dari `react`) dan `useFormStatus` (dari `react-dom`). React 19 mengosongkan form setelah action selesai, jadi isian dikembalikan lewat `state.nilai` lalu dipasang ke `defaultValue`.
- `redirect()` bekerja dengan melempar error khusus → panggil **di luar** `try/catch`.
- Layout `admin` dan `dapur` memakai `export const dynamic = 'force-dynamic'`; jangan aktifkan `cacheComponents`.
- Saat ragu, baca dokumentasi resmi di `node_modules/next/dist/docs/`.

**Zod 4:**
- Pesan galat memakai `{ error: '...' }` (parameter `message` sudah usang).
- Galat per kolom: `z.flattenError(hasil.error).fieldErrors`.
- `Number("")` dan `z.coerce.number()` mengubah `""` menjadi `0`. Untuk angka wajib pakai `z.string().trim().min(1, { error: '...', abort: true }).transform((teks) => Number(teks)).pipe(z.number()...)`. (`.pipe(z.coerce.number())` dari string ditolak TypeScript di Zod 4.)

**Drizzle + pg:**
- `NUMERIC` dibaca sebagai **string** (`"13000.00"`). Jangan ubah skema menjadi number; tampilkan dengan `formatRupiah`/`formatAngka`, simpan dengan `String(angka)`.
- `DATE` dibaca sebagai string `"YYYY-MM-DD"`; `TIMESTAMPTZ` sebagai `Date`.
- Primary key memakai `GENERATED ALWAYS AS IDENTITY` → jangan mengisi kolom id saat insert.

## 2. Struktur folder

```
src/
  app/                         rute halaman (W-01 … W-22)
    (toko)/                    area pelanggan: /, /pesanan, /masuk, ...
    admin/                     area admin (layout sidebar)
    dapur/                     area staf dapur (mobile-first)
  modul/<modul>/
    queries.ts                 fungsi baca (ambil…)
    actions.ts                 Server Actions tulis ('use server')
    validasi.ts                skema Zod, dipakai browser dan server
    komponen/                  komponen khusus modul (form-…, tabel-…)
  lib/
    db/                        koneksi (index.ts), skema/ per modul, galat.ts
    util/                      format-rupiah, format-angka, waktu-wib, hasil-aksi
    aturan/                    kosong; aturan bisnis ada di modul masing-masing
    auth.ts                    sesi login, wajibPeran(), wajibPeranApi()
  components/
    ui/                        komponen shadcn (hasil CLI)
    umum/                      komponen bersama semua modul
    navigasi/                  menu admin dan dapur
```

## 3. Kepemilikan

| Anggota | Modul (folder `src/modul/…`) | Tabel milik | Rute Tugas 7 |
| --- | --- | --- | --- |
| Muhammad Jiyad Al Islamy Putra Liony | `katalog-pesanan` | kue, resep_kue, kuota_harian, pesanan, detail_pesanan | `/admin/kue`, `/admin/kue/baru`, `/admin/kue/[id]/ubah` |
| Adelio Raihan Aryasatya | `pembayaran-produksi` | pembayaran, riwayat_stok | `/dapur/stok`, `/dapur/stok/penyesuaian/baru`, `/dapur/stok/penyesuaian/[id]/ubah` |
| Gerry Robbie AG | `inventori-pembelian` | bahan_baku, supplier, pembelian_bahan, detail_pembelian | `/admin/supplier/...`, `/admin/bahan/...` |
| Willy Rafael F. Silalahi | `akun-laporan` | pengguna, pengeluaran_operasional | `/admin/pengeluaran`, `/admin/pengeluaran/baru`, `/admin/pengeluaran/[id]/ubah` |

- Agent **hanya boleh mengubah** folder modul milik anggota yang sedang dibantu dan folder rute halamannya.
- `src/lib/**`, `src/components/**`, semua `layout.tsx`, `globals.css`, `package.json`, dan file konfigurasi adalah **milik bersama**: berhenti dan minta izin sebelum mengubahnya.
- Menulis ke tabel milik modul lain hanya lewat fungsi integrasi di CONTRIBUTING.md.

## 4. Komentar prompt AI (wajib, ketentuan dosen)

Di atas **setiap** blok kode yang ditulis AI (fungsi, komponen, objek konfigurasi, konstanta, blok CSS), tulis kalimat prompt **persis** seperti yang diberikan, memakai tanda komentar bahasa file itu:

```ts
// [AI] prompt: "<kalimat prompt persis>"
```

File hasil generator (create-next-app, shadcn CLI, drizzle-kit pull) diberi satu baris di atas file, misalnya `// Dibuat oleh shadcn CLI (bukan AI).`; bagian yang lalu diubah AI tetap diberi komentar `[AI]`.

## 5. Larangan

- Membuat, mengubah, atau menghapus tabel/kolom/constraint. Basis data Tugas 6 adalah sumber kebenaran (ditambah skrip `db/sql/06`, `07`, dan `09`).
- Menjalankan drizzle-kit selain `pull` (`push`, `generate`, `migrate` dilarang).
- Menulis rahasia (password, URL basis data, kunci) ke file mana pun selain `.env.local`; membaca atau menampilkan isi `.env.local`.
- Data tulis tangan di kode: semua data (kue, bahan, supplier, harga, dsb.) dibaca dari basis data.
- Menggabungkan string untuk SQL. Pakai query builder Drizzle, atau template `sql` yang memakai parameter (`sql\`... ${nilai}\``).
- `git commit`, `git push`, `merge`, `rebase`, `reset` oleh agent tanpa diminta anggota pemilik.
- Menambah paket npm tanpa izin.

## 6. Gaya kode

- Sederhana dan bisa dijelaskan lisan tanpa AI. Hindari abstraksi generik (helper CRUD serba-bisa, factory, hook kustom yang tidak perlu).
- Join ditulis eksplisit agar mirip SQL Tugas 6:
  ```ts
  db.select({ ... }).from(bahanBaku).leftJoin(supplier, eq(bahanBaku.idSupplier, supplier.idSupplier))
  ```
  (`db.query` / relasi otomatis tidak dipakai.)
- Galat basis data diterjemahkan dengan `terjemahkanGalatDb()`; galat aturan bisnis dilempar sebagai `GalatAplikasi`.
- Komentar singkat berbahasa Indonesia yang menjelaskan **mengapa**, bukan mengulang kode.
- Penamaan mengikuti tabel di CONTRIBUTING.md (camelCase Indonesia, fungsi baca `ambil…`, boolean `sudah`/`ada`/`bisa`).

## 7. Tampilan

- Seluruh teks UI berbahasa Indonesia, kalimat biasa (bukan HURUF BESAR semua).
- Pakai komponen di `src/components/umum` (`JudulHalaman`, `PesanHalaman`, `KolomForm`, `Pilihan`, `TombolSimpan`, `TombolHapus`, `BadgeStatusAktif`, `BarisKosong`, `DialogDetail`) dan `src/components/ui`; jangan membuat ulang per modul.
- Warna hanya lewat token tema (`bg-primary`, `text-muted-foreground`, `text-destructive`, `bg-sukses-latar`, ...), bukan kode warna di komponen.
- Uang dengan `formatRupiah`, jumlah bahan dengan `formatAngka`, tanggal dengan `formatTanggal`, waktu dengan `formatWaktu`, hari ini dengan `hariIniWIB()`.
- Halaman dapur dirancang untuk HP (tombol besar); halaman admin harus tetap rapi di layar HP.

<!-- [AI] prompt: "Buat wajibPeran dan wajibPeranApi sesuai kontrak, proxy.ts yang menyaring /admin dan /dapur tanpa cookie sesi, halaman /tidak-berhak, tombol keluar dan nama pengguna di layout, lalu pasang wajibPeran di setiap halaman dan aksi modul Pengeluaran." · Tugas 8 · Willy -->
## 8. Autentikasi dan hak akses

Sesi disimpan di tabel `sesi`; cookie `yf_sesi` hanya berisi token acak. Semua fungsi ada di `src/lib/auth.ts`.

| Tempat | Fungsi | Bila gagal |
| --- | --- | --- |
| **Setiap** `page.tsx` di `/admin` dan `/dapur` | `await wajibPeran('admin')` | redirect ke `/masuk` atau `/tidak-berhak` |
| **Setiap** Server Action | `await wajibPeran('admin')` | sama |
| Route Handler (`route.ts`) | `await wajibPeranApi('admin')` | Response JSON 401 atau 403 |
| Layout (hanya menampilkan nama) | `await ambilPenggunaMasuk()` | `null` |
| Halaman/aksi pelanggan tanpa syarat profil (`/pesanan`, invoice) | `await wajibPeran('pelanggan')` | redirect ke `/masuk` atau `/tidak-berhak` |
| Halaman/aksi pelanggan yang butuh no_hp dan alamat (`/checkout`, unggah bukti) | `await wajibPelangganLengkap('/checkout')` | sama, atau ke `/profil?lanjut=...` bila profil belum lengkap |

<!-- [AI] prompt: "Perbarui README dengan variabel lingkungan Google OAuth, cara membuat OAuth Client untuk localhost, akun uji pelanggan, dan bagian Putaran integrasi berisi lima putaran beserta integratornya, lalu jalankan lint dan build."
     Tugas 9 · Willy -->
<!-- [AI] prompt: "Siapkan basis data yourfoodoo_uji dari nol dengan skrip persiapan, jalankan tsc, lint, dan build, lalu perbarui README, AGENTS.md, dan CONTRIBUTING.md hanya di bagian yang tidak lagi sesuai dengan sistem, dan tulis daftar uji revisi di docs/uji/revisi-dosen.md dengan kolom hasil kosong."
     Revisi dosen · Willy -->
Login Google (`src/app/api/auth/google/**`) dipakai semua peran; akun yang dibuat otomatis selalu pelanggan.
Bukti transfer dibuka hanya lewat `/api/bukti/[kunci]` (admin atau pelanggan pemiliknya), bukan `/api/foto` yang publik.
Galat di Route Handler dicatat dengan `catatGalat(konteks, e)` dari `src/lib/log.ts`, bukan `console.error`.

- Panggil di baris **paling atas**, sebelum membaca data dan **di luar `try/catch`** (`redirect()` melempar error khusus).
- `src/proxy.ts` dan layout **bukan** pengaman: proxy hanya melihat ada tidaknya cookie, dan layout tidak dijalankan ulang saat berpindah halaman.
- Kolom seperti `dicatat_oleh` diisi dari hasil `wajibPeran()`, bukan dari form.

Hak akses: `/admin/**` hanya `admin`. `/dapur` dan `/dapur/stok` boleh `admin` dan `staf_dapur`.
Aksi catat, ubah, dan hapus penyesuaian stok hanya `staf_dapur`. Contoh kode ada di [CONTRIBUTING.md](CONTRIBUTING.md).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
