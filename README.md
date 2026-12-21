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

<!-- [AI] prompt: "Perbarui bagian menjalankan secara lokal di README menjadi langkah dari nol untuk Windows yang bisa diikuti orang lain apa adanya, berisi prasyarat dan versinya, clone, npm install, membuat basis data dengan skrip persiapan, mengisi .env.local, menjalankan aplikasi, akun uji per role, dan masalah umum beserta solusinya."
     Tugas 9 · Gerry -->
## Menjalankan secara lokal

Langkah di bawah untuk **Windows** dan ditulis untuk **PowerShell** (Start → ketik `PowerShell`).
Semua langkah sudah dicoba dari nol pada Windows 11 dengan PostgreSQL 18.6 dan Git 2.47.

### 1. Prasyarat

| Perangkat | Versi | Unduh | Cek di PowerShell |
| --- | --- | --- | --- |
| Node.js (sudah termasuk npm) | 24 LTS atau lebih baru (lihat `.nvmrc`) | <https://nodejs.org> | `node -v` |
| PostgreSQL | 18 | <https://www.postgresql.org/download/windows/> | `psql --version` |
| Git | versi terbaru | <https://git-scm.com/download/win> | `git --version` |

Saat memasang PostgreSQL, **catat password user `postgres`** yang kamu buat dan biarkan port `5432`.

**Menambahkan `psql` ke PATH.** Penginstal PostgreSQL tidak menambahkan `psql` ke PATH, sehingga perintah
`psql` dan `createdb` belum dikenali. Jalankan baris ini di jendela PowerShell yang akan dipakai
(berlaku sampai jendela itu ditutup, jadi ulangi setiap membuka PowerShell baru):

```powershell
$env:Path += ";C:\Program Files\PostgreSQL\18\bin"
psql --version
```

Agar permanen: Start → ketik **Edit environment variables for your account** → pilih `Path` → **Edit** →
**New** → isi `C:\Program Files\PostgreSQL\18\bin` → **OK**, lalu tutup dan buka lagi PowerShell.

### 2. Ambil kode dan pasang dependensi

```powershell
git clone https://github.com/willyrafaelfs/yourfoodoo-preorder.git
cd yourfoodoo-preorder
git switch dev
npm install
```

Versi terbaru selama pengerjaan ada di branch `dev` (`main` hanya berisi rilis).
Peringatan `npm warn install-scripts ... esbuild` dan `moderate severity vulnerabilities` saat `npm install`
boleh diabaikan; jangan jalankan `npm audit fix --force`.

### 3. Buat basis data dengan skrip persiapan

```powershell
createdb -U postgres yourfoodoo_dev
psql -U postgres -d yourfoodoo_dev -f db/siapkan-basis-data.sql
```

Setiap perintah meminta `Password for user postgres:`; ketik password dari langkah 1 (huruf tidak tampil saat
diketik), lalu Enter. Skrip `db/siapkan-basis-data.sql` menjalankan berurutan:

| Skrip | Isi |
| --- | --- |
| `00_reset.sql` | menghapus semua tabel (pesan `NOTICE ... does not exist, skipping` pada basis data baru itu normal) |
| `01` sampai `04` | tabel dan data awal Tugas 6 per modul |
| `06_sesi.sql` | tabel `sesi` untuk login |
| `07_foto_kue.sql` | kolom foto di tabel `kue` |
| `08_kuota_desember.sql` | kuota 15 pesanan per hari untuk 22 Desember 2026 sampai 10 Januari 2027 |

Berhasil bila baris terakhir berbunyi `== Selesai: basis data siap dipakai ==`. Skrip berhenti pada galat
pertama. Karena `00_reset.sql` menghapus semua tabel, menjalankan skrip ini lagi akan mengembalikan isi basis
data ke data awal. Bila basis data lamamu ingin disimpan, jalankan hanya skrip yang belum pernah dijalankan,
misalnya `psql -U postgres -d yourfoodoo_dev -f db/sql/08_kuota_desember.sql` (`06`, `07`, dan `08` aman
dijalankan ulang). `db/sql/05_uji_integritas.sql` tidak ikut karena berisi uji constraint yang sengaja gagal
dan menambah pesanan uji.

### 4. Isi `.env.local`

```powershell
Copy-Item .env.example .env.local
notepad .env.local
```

Ubah baris `DATABASE_URL` menjadi (ganti `PASSWORD_POSTGRES` dengan password dari langkah 1), lalu simpan:

```
DATABASE_URL=postgresql://postgres:PASSWORD_POSTGRES@localhost:5432/yourfoodoo_dev
```

Bila password mengandung karakter `@ # / : % ?`, tulis dalam kode URL: `@` → `%40`, `#` → `%23`,
`/` → `%2F`, `:` → `%3A`, `%` → `%25`, `?` → `%3F`. Baris lain boleh dibiarkan kosong untuk mencoba admin
dan dapur: `AUTH_SECRET`, `AUTH_GOOGLE_ID`, dan `AUTH_GOOGLE_SECRET` untuk login Google pelanggan, sedangkan
`NOMOR_WA_TOKO` dan `REKENING_TOKO` untuk halaman tagihan pelanggan. File `.env.local` tidak pernah di-commit.

### 5. Jalankan aplikasi

```powershell
npm run dev
```

Tunggu sampai muncul `✓ Ready`, lalu buka <http://localhost:3000/masuk>. Hentikan aplikasi dengan `Ctrl+C`.

### 6. Periksa hasilnya

Masuk sebagai admin (lihat [Akun uji](#akun-uji)). Di Dashboard, kartu **Cek koneksi basis data** harus
menampilkan jumlah baris ke-13 tabel, antara lain pengguna 9, kue 5, bahan_baku 14, kuota_harian 29, dan
riwayat_stok 95.

### Akun uji

| Role | Email | Halaman setelah masuk | Hak akses |
| --- | --- | --- | --- |
| Admin | `tian.sakara@yourfoodoo.id` | `/admin` | semua halaman `/admin`, melihat `/dapur` |
| Staf dapur | `dewi.dapur@yourfoodoo.id`, `rahma.dapur@yourfoodoo.id` | `/dapur` | `/dapur`; membuka `/admin` diarahkan ke `/tidak-berhak` |
| Pelanggan | akun Google yang terdaftar sebagai *test user* di Google Cloud Console | `/` | halaman pelanggan; akun pelanggan dibuat otomatis saat pertama login |

Password akun admin dan staf **tidak disimpan di repo**; password itu ada di berkas akun uji yang dikumpulkan
terpisah. Login pelanggan membutuhkan `AUTH_GOOGLE_ID` dan `AUTH_GOOGLE_SECRET` di `.env.local` dan aktif
setelah fitur login Google (Putaran 2) masuk ke `dev`.

### Masalah umum

| Gejala | Penyebab | Solusi |
| --- | --- | --- |
| `⚠ Port 3000 is in use by process 1234, using available port 3001 instead.` | `npm run dev` lama atau aplikasi lain masih memakai port 3000 | Hentikan proses lama: `netstat -ano \| findstr :3000` untuk melihat PID (angka terakhir), lalu `taskkill /PID 1234 /T /F`, lalu `npm run dev` lagi. Login Google hanya bekerja di port 3000. |
| `psql : The term 'psql' is not recognized ...` (juga untuk `createdb`) | folder `bin` PostgreSQL belum ada di PATH | Jalankan `$env:Path += ";C:\Program Files\PostgreSQL\18\bin"` atau tambahkan secara permanen (langkah 1). |
| `FATAL: password authentication failed for user "postgres"` saat `createdb` atau `psql` | password yang diketik salah | Ketik password user `postgres` yang dibuat saat memasang PostgreSQL. |
| Halaman masuk menampilkan **Terjadi kesalahan pada server. Silakan coba lagi.** | `DATABASE_URL` keliru; penyebab pastinya tertulis di terminal `npm run dev`: `password authentication failed` (password salah), `database "..." does not exist` (nama basis data salah), atau `ECONNREFUSED` (port salah atau PostgreSQL tidak berjalan) | Perbaiki `DATABASE_URL` di `.env.local` (perhatikan kode URL untuk karakter khusus), lalu hentikan dengan `Ctrl+C` dan jalankan lagi `npm run dev`. |
| Tombol Google menampilkan **Login Google belum bisa dipakai** dan terminal mencatat `AUTH_GOOGLE_ID atau AUTH_GOOGLE_SECRET belum diisi di .env.local` | kredensial Google OAuth belum diisi | Isi `AUTH_GOOGLE_ID` dan `AUTH_GOOGLE_SECRET` di `.env.local`, lalu jalankan ulang `npm run dev`. |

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