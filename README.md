# Yourfoodoo Pre-Order

Sistem Informasi Pemesanan Pre-Order Kue dan Manajemen Inventori Berbasis Web pada Toko Kue Yourfoodoo.
Proyek MK54 Project Sistem Informasi Terapan, Kelompok 4 (7A1), Semester Ganjil 2026/2027.

Rancangan yang menjadi acuan: **Tugas 5 — Rancangan Final** (salinannya di `docs/`).

## Tim dan kepemilikan modul

| Anggota | NIM | Modul | Branch | Tabel |
| --- | --- | --- | --- | --- |
| Muhammad Jiyad Al Islamy Putra Liony | 23083000162 | Katalog & Pemesanan | `feature/jiyad-katalog-pesanan` | kue, resep_kue, kuota_harian, pesanan, detail_pesanan |
| Adelio Raihan Aryasatya | 23083000152 | Pembayaran & Produksi | `feature/adelio-pembayaran-produksi` | pembayaran, riwayat_stok |
| Gerry Robbie AG | 23083000147 | Inventori & Pembelian | `feature/gerry-inventori-pembelian` | bahan_baku, supplier, pembelian_bahan, detail_pembelian |
| Willy Rafael F. Silalahi | 23083000168 | Akun, Keuangan & Laporan | `feature/willy-akun-laporan` | pengguna, pengeluaran_operasional, sesi |

## Stack (dikunci di Tugas 5)

Node.js 24 LTS · Next.js 16 (App Router) + React 19 + TypeScript 5 · Tailwind CSS 4 + shadcn/ui + Zod ·
Auth.js v5 · Drizzle ORM + drizzle-kit · PostgreSQL 18 di Neon (Free) · Netlify (Free) + Netlify Blobs.

Mengganti versi mayor atau stack harus seizin dosen pengampu.

<!-- [AI] prompt: "Perbarui README dengan Modul Tahap 2, pembagian pekerjaan kelompok, langkah menjalankan 06_sesi.sql dan 07_foto_kue.sql, serta akun uji per role, hapus ambilPenggunaSementara bila sudah tidak dipakai, lalu jalankan lint dan build dan buat template uji kosong." · Tugas 8 · Willy -->
Perubahan di Tugas 8: login email dan password memakai **session di server** (tabel `sesi`) dan `bcryptjs`, bukan Auth.js.
Login Google pelanggan dikerjakan di Tugas 9.

## Branch

- `main` — siap produksi; hanya menerima merge dari `dev`; setiap push memicu deploy Netlify.
- `dev` — integrasi; menerima pull request dari branch feature setelah direviu satu anggota lain.
- `feature/<nama>-<modul>` — pengembangan individu; hanya pemilik modul yang commit.

Aturan commit, penamaan, dan komentar AI ada di [CONTRIBUTING.md](CONTRIBUTING.md).

<!-- [AI] prompt: "Tulis AGENTS.md, docs/POLA-CRUD.md, dan README.md yang menjadi aturan bersama agar keempat modul dibangun dengan pola, tampilan, dan konvensi yang sama." -->

## Modul tahap 1 (Tugas 7)

Setiap anggota membangun satu fitur kelola data (daftar, tambah, ubah, hapus) di atas fondasi bersama.

| Modul tahap 1 | Halaman / rute | Penanggung jawab |
| --- | --- | --- |
| Kue & resep (W-11) | `/admin/kue`, `/admin/kue/baru`, `/admin/kue/[id]/ubah` | Muhammad Jiyad Al Islamy Putra Liony |
| Stok & penyesuaian (W-21) | `/dapur/stok`, `/dapur/stok/penyesuaian/baru`, `/dapur/stok/penyesuaian/[id]/ubah` | Adelio Raihan Aryasatya |
| Supplier (W-13) dan Bahan baku (W-12, kelola data) | `/admin/supplier`, `/admin/bahan` (masing-masing dengan `baru` dan `[id]/ubah`) | Gerry Robbie AG |
| Pengeluaran operasional (W-16) | `/admin/pengeluaran`, `/admin/pengeluaran/baru`, `/admin/pengeluaran/[id]/ubah` | Willy Rafael F. Silalahi |

<!-- [AI] prompt: "Perbarui README dengan Modul Tahap 2, pembagian pekerjaan kelompok, langkah menjalankan 06_sesi.sql dan 07_foto_kue.sql, serta akun uji per role, hapus ambilPenggunaSementara bila sudah tidak dipakai, lalu jalankan lint dan build dan buat template uji kosong." · Tugas 8 · Willy -->
## Modul tahap 2 (Tugas 8)

| Modul tahap 2 | Halaman / rute | Penanggung jawab |
| --- | --- | --- |
| Kuota harian (W-10) | `/admin/kuota` | Muhammad Jiyad Al Islamy Putra Liony |
| Verifikasi pembayaran (W-09) | `/admin/verifikasi` | Adelio Raihan Aryasatya |
| Pembelian bahan dan penerimaan (W-14, W-15) | `/admin/pembelian` | Gerry Robbie AG |
| Akun staf (W-19) | `/admin/staf`, `/admin/staf/baru`, `/admin/staf/[id]/ubah` | Willy Rafael F. Silalahi |

## Pembagian pekerjaan kelompok (Tugas 8)

| Bagian | Isi | Penanggung jawab |
| --- | --- | --- |
| B.1 Autentikasi | Login, session di server, logout | Willy Rafael F. Silalahi |
| B.2 Hak akses berbasis role | `wajibPeran()`, `wajibPeranApi()`, `src/proxy.ts` | Willy Rafael F. Silalahi |
| B.3 Form dengan validasi server lengkap | Form PO pembelian bahan | Gerry Robbie AG |
| B.4 Unggah berkas | Foto kue | Muhammad Jiyad Al Islamy Putra Liony |
| B.5 Endpoint API JSON | Tagihan pesanan | Adelio Raihan Aryasatya |

Cara memakai `wajibPeran()` di halaman, Server Action, dan Route Handler ada di [CONTRIBUTING.md](CONTRIBUTING.md).

## Menjalankan secara lokal

Prasyarat: **Node.js 24 LTS** (lihat `.nvmrc`), **PostgreSQL 18** di laptop (atau branch Neon dev), dan **Git**.

1. Clone repo dan pasang dependensi:

   ```bash
   git clone git@github.com:willyrafaelfs/yourfoodoo-preorder.git
   cd yourfoodoo-preorder
   npm install
   ```

2. Buat database `yourfoodoo_dev`, lalu jalankan skrip **berurutan** `00` sampai `04`, kemudian `06`
   (pakai psql seperti di bawah, atau Query Tool pgAdmin dengan urutan yang sama):

   ```bash
   psql -U postgres -c "CREATE DATABASE yourfoodoo_dev"
   psql -U postgres -d yourfoodoo_dev -f db/sql/00_reset.sql
   psql -U postgres -d yourfoodoo_dev -f db/sql/01_akun_laporan.sql
   psql -U postgres -d yourfoodoo_dev -f db/sql/02_inventori_pembelian.sql
   psql -U postgres -d yourfoodoo_dev -f db/sql/03_katalog_pesanan.sql
   psql -U postgres -d yourfoodoo_dev -f db/sql/04_pembayaran_produksi.sql
   psql -U postgres -d yourfoodoo_dev -f db/sql/06_sesi.sql
   ```

   <!-- [AI] prompt: "Perbarui README dengan Modul Tahap 2, pembagian pekerjaan kelompok, langkah menjalankan 06_sesi.sql dan 07_foto_kue.sql, serta akun uji per role, hapus ambilPenggunaSementara bila sudah tidak dipakai, lalu jalankan lint dan build dan buat template uji kosong." · Tugas 8 · Willy -->
   Skrip Tugas 8 aman dijalankan ulang dan tidak menghapus data. Bila basis datamu sudah ada dari Tugas 7,
   cukup jalankan skrip ini, **jangan** ulangi `00_reset.sql` karena menghapus semua tabel:

   | Skrip | Isi | Pemilik |
   | --- | --- | --- |
   | `06_sesi.sql` | tabel `sesi` untuk login | Willy |
   | `07_foto_kue.sql` | kolom foto di tabel `kue` (menyusul bersama PR unggah foto) | Jiyad |

   `05_uji_integritas.sql` opsional, untuk menguji constraint.

3. Salin contoh konfigurasi lalu isi `DATABASE_URL` dengan password PostgreSQL-mu sendiri.
   File `.env.local` tidak pernah di-commit.

   ```bash
   cp .env.example .env.local
   # DATABASE_URL=postgresql://postgres:PASSWORD@localhost:5432/yourfoodoo_dev
   ```

4. Jalankan aplikasi:

   ```bash
   npm run dev
   ```

5. Buka <http://localhost:3000/masuk> dan masuk sebagai admin (lihat [Akun uji](#akun-uji)). Di Dashboard, kartu
   **Cek koneksi basis data** harus menampilkan jumlah baris ke-13 tabel Tugas 6
   (misalnya pengguna 9, kue 5, bahan_baku 14, riwayat_stok 95). Bila muncul
   "Basis data tidak dapat dihubungi", periksa PostgreSQL dan `DATABASE_URL`.

<!-- [AI] prompt: "Perbarui README dengan Modul Tahap 2, pembagian pekerjaan kelompok, langkah menjalankan 06_sesi.sql dan 07_foto_kue.sql, serta akun uji per role, hapus ambilPenggunaSementara bila sudah tidak dipakai, lalu jalankan lint dan build dan buat template uji kosong." · Tugas 8 · Willy -->
### Akun uji

| Role | Email | Halaman setelah masuk | Hak akses |
| --- | --- | --- | --- |
| Admin | `tian.sakara@yourfoodoo.id` | `/admin` | semua halaman `/admin`, melihat `/dapur` |
| Staf dapur | `dewi.dapur@yourfoodoo.id`, `rahma.dapur@yourfoodoo.id` | `/dapur` | `/dapur`; membuka `/admin` diarahkan ke `/tidak-berhak` |
| Pelanggan | login Google | menyusul di Tugas 9 | belum bisa masuk |

Password pengembangan untuk admin dan staf tertulis di komentar data awal `db/sql/01_akun_laporan.sql`.
Password itu hanya untuk basis data lokal dan wajib diganti sebelum produksi.

Perintah lain: `npm run lint`, `npm run build`, `npm run db:studio` (melihat isi tabel).
Basis data hanya diubah lewat skrip `db/sql/`; drizzle-kit hanya dipakai untuk `pull`.

## Struktur kode dan padanan MVC

Next.js tidak memakai folder MVC, tetapi perannya tetap bisa dipetakan:

| MVC | Di proyek ini |
| --- | --- |
| Route | folder `src/app/...` (nama folder = URL, misalnya `src/app/admin/pengeluaran/baru/page.tsx`) |
| Controller | `src/modul/<modul>/actions.ts` (Server Actions untuk tambah, ubah, hapus) + Server Component `page.tsx` yang memanggil query |
| Model | skema Drizzle `src/lib/db/skema/` + `src/modul/<modul>/queries.ts` |
| View | komponen di `src/modul/<modul>/komponen/` dan JSX halaman, memakai komponen bersama di `src/components/umum/` |

Folder bersama: `src/lib/db` (koneksi, skema per modul, penerjemah galat), `src/lib/util` (format rupiah,
angka, tanggal WIB), `src/components/ui` (shadcn/ui), `src/components/umum`, dan `src/components/navigasi`.
Perubahan pada folder bersama, layout, dan `package.json` dibicarakan dulu dengan tim.
