# Yourfoodoo Pre-Order

Sistem Informasi Pemesanan Pre-Order Kue dan Manajemen Inventori Berbasis Web pada Toko Kue Yourfoodoo.
Proyek MK54 Project Sistem Informasi Terapan, Kelompok 4 (7A1), Semester Ganjil 2026/2027.

Rancangan yang menjadi acuan: **Tugas 5 — Rancangan Final** (dokumennya tidak disimpan di repositori ini).

## Tim dan kepemilikan modul

| Anggota | NIM | Modul | Branch | Tabel |
| --- | --- | --- | --- | --- |
| Muhammad Jiyad Al Islamy Putra Liony | 23083000162 | Katalog & Pemesanan | `feature/jiyad-katalog-pesanan` | kue, resep_kue, kuota_harian, pesanan, detail_pesanan |
| Adelio Raihan Aryasatya | 23083000152 | Pembayaran & Produksi | `feature/adelio-pembayaran-produksi` | pembayaran, riwayat_stok |
| Gerry Robbie AG | 23083000147 | Inventori & Pembelian | `feature/gerry-inventori-pembelian` | bahan_baku, supplier, pembelian_bahan, detail_pembelian |
| Willy Rafael F. Silalahi | 23083000168 | Akun, Keuangan & Laporan | `feature/willy-akun-laporan` | pengguna, pengeluaran_operasional, sesi |

<!-- [AI] prompt: "Perbarui README dengan Modul Tahap 2, pembagian pekerjaan kelompok, langkah menjalankan 06_sesi.sql dan 07_foto_kue.sql, serta akun uji per role, hapus ambilPenggunaSementara bila sudah tidak dipakai, lalu jalankan lint dan build dan buat template uji kosong." · Tugas 8 · Willy -->
<!-- [AI] prompt: "Perbarui README dengan variabel lingkungan Google OAuth, cara membuat OAuth Client untuk localhost, akun uji pelanggan, dan bagian Putaran integrasi berisi lima putaran beserta integratornya, lalu jalankan lint dan build."
     Tugas 9 · Willy -->
<!-- [AI] prompt: "Perbaiki bagian Stack dan Branch di README agar sesuai dengan kode sekarang, dengan membedakan rencana Tugas 5 dan yang benar-benar dipakai, lalu cocokkan setiap versi dengan package.json."
     Serah-terima · Willy -->
<!-- [AI] prompt: "Siapkan basis data yourfoodoo_uji dari nol dengan skrip persiapan, jalankan tsc, lint, dan build, lalu perbarui README, AGENTS.md, dan CONTRIBUTING.md hanya di bagian yang tidak lagi sesuai dengan sistem, dan tulis daftar uji revisi di docs/uji/revisi-dosen.md dengan kolom hasil kosong."
     Revisi dosen · Willy -->
## Teknologi yang dipakai

| Bagian | Teknologi dan versi |
| --- | --- |
| Runtime | Node.js 24 atau lebih baru (`engines` di `package.json`, `.nvmrc` berisi 24) |
| Aplikasi | Next.js 16.5 (App Router), React 19.3, TypeScript 5 |
| Tampilan | Tailwind CSS 4.3, shadcn/ui |
| Validasi | Zod 4 |
| Basis data | PostgreSQL 18 lokal, Drizzle ORM 0.45 dan drizzle-kit 0.31, driver `pg` 8 |
| Login | Google OAuth untuk semua peran; `bcryptjs` 3 untuk login email dan password admin dan staf; sesi di tabel `sesi` |
| Foto kue | Folder lokal `storage/unggahan/kue` |
| Bukti transfer | Folder lokal `storage/unggahan/bukti`, hanya bisa dibuka admin dan pelanggan pemiliknya |

Sebagian rencana di Tugas 5 berubah saat sistem dibangun:

| Rencana Tugas 5 | Kondisi akhir | Alasan |
| --- | --- | --- |
| Login dengan Auth.js v5 | Login ditulis sendiri: Google OAuth lewat `fetch` (Authorization Code + PKCE) untuk semua peran, ditambah email dan password (`bcryptjs`) untuk admin dan staf. Lihat [Login Google](#login-google). | Tugas 8 mensyaratkan sesi di server. Semua peran memakai tabel `sesi` yang sama, sehingga mekanisme sesinya hanya satu. |
| Foto di Netlify Blobs | Foto di `storage/unggahan/kue`; nama berkas dan metadatanya di tabel `kue` | Tugas 8 mensyaratkan foto disimpan di folder unggahan. |
| PostgreSQL 18 di Neon | PostgreSQL 18 di komputer lokal | Sistem dijalankan lokal, jadi basis data di internet belum diperlukan. |
| Aplikasi di Netlify | Aplikasi dijalankan di komputer lokal | Sistem belum dipasang di hosting. |

Mengganti versi mayor atau teknologi harus seizin dosen pengampu.

## Branch

- `main` — versi rilis; hanya menerima merge dari `dev`. Belum ada deploy otomatis.
- `dev` — integrasi; menerima pull request dari branch lain setelah direviu satu anggota lain.
- `feature/<nama>-<modul>` — pengembangan per modul, dinamai menurut pemilik modulnya.
- `fix/<topik>` dan `docs/<topik>` — perbaikan bug dan dokumentasi, digabung ke `dev` lewat pull request.

Aturan commit, penamaan, dan komentar AI ada di [CONTRIBUTING.md](CONTRIBUTING.md).

<!-- [AI] prompt: "Perbarui README dengan variabel lingkungan Google OAuth, cara membuat OAuth Client untuk localhost, akun uji pelanggan, dan bagian Putaran integrasi berisi lima putaran beserta integratornya, lalu jalankan lint dan build."
     Tugas 9 · Willy -->
## Revisi dosen

Perubahan sesudah versi serah-terima, dari revisi tertulis dosen (23 Desember 2026). Daftar ujinya ada di
[docs/uji/revisi-dosen.md](docs/uji/revisi-dosen.md).

| Revisi | Di sistem |
| --- | --- |
| Satu cara masuk untuk semua akun | Satu form di `/masuk`; admin dan staf juga bisa masuk dengan Google bila emailnya terdaftar |
| Data terbaru paling atas | Daftar verifikasi pembayaran dan pesanan admin |
| Rekening dan unggah bukti | Kartu pembayaran di detail pesanan; bukti diunggah di sistem dan tampil di halaman verifikasi |
| Detail lewat pop-up | `/admin/pesanan` dan `/admin/verifikasi`; kode pesanan terisi otomatis di form Catat laporan bayar |
| Dokumen bukti pembayaran | Invoice di `/pesanan/[kode]/invoice`, bisa dicetak atau disimpan sebagai PDF |

<!-- [AI] prompt: "Perbarui README dengan variabel lingkungan Google OAuth, cara membuat OAuth Client untuk localhost, akun uji pelanggan, dan bagian Putaran integrasi berisi lima putaran beserta integratornya, lalu jalankan lint dan build."
     Tugas 9 · Willy -->
## Putaran integrasi (Tugas 9)

Di Tugas 9, fitur digabung ke `dev` dalam lima putaran berurutan. Satu putaran dimulai setelah putaran
sebelumnya selesai, supaya fitur yang bergantung (misalnya checkout yang butuh login pelanggan) dibangun di atas
kode yang sudah tergabung.

| Putaran | Isi | Integrator | PR dan catatan uji setelah merge |
| --- | --- | --- | --- |
| P1 | Basis data, data contoh Desember, README dari nol | Gerry Robbie AG | #31, merge 21 Des 2026 (sekaligus modul pendukung P4 Gerry: belanja eceran, saran beli, dokumen PO). Ubah/hapus PO dan form Tugas 8 yang ikut tertimpa dipulihkan lewat #33, merge 21 Des 2026. Uji di `dev`: `tsc`, `lint`, dan `build` lulus; halaman bahan, supplier, dan pembelian tampil; ubah PO hanya untuk PO berstatus dipesan. |
| P2 | Login Google pelanggan, profil, penjaga halaman pelanggan, halaman error | Willy Rafael F. Silalahi | #32, merge 21 Des 2026. Uji di `dev`: login admin, staf, dan pelanggan Google berhasil. Login Google baru berhasil setelah `http://localhost:3000/api/auth/google/callback` didaftarkan sebagai *Authorized redirect URI* (sebelumnya `redirect_uri_mismatch`). |
| P3 | Katalog, keranjang, checkout, pesanan saya | Muhammad Jiyad Al Islamy Putra Liony | #36 (fungsi `isiOngkirPesanan` untuk P4), merge 21 Des 2026; #37 (katalog, checkout dengan kunci kuota, pesanan saya), merge 21 Des 2026. Uji di `dev` (bersama alur utama P5): pelanggan yang profilnya belum lengkap dialihkan dari checkout ke `/profil` lalu kembali; checkout 6 kue untuk 28 Des tersimpan dan kuota tanggal itu terpakai 6 dari 15. |
| P4 | Detail pesanan dan tombol WA, pesanan admin, jadwal produksi dan potong stok, belanja eceran dan saran beli | Adelio Raihan Aryasatya | #38, merge 21 Des 2026 (belanja eceran dan saran beli sudah masuk lewat #31). Uji di `dev` (bersama alur utama P5): kirim bukti via WA mencatat pembayaran menunggu; verifikasi DP mengubah pesanan menjadi terkonfirmasi; mulai produksi oleh staf dapur memotong stok 11 bahan sesuai resep dan mencatat `riwayat_stok`, sedangkan admin tidak melihat tombol produksi; menandai selesai sebelum lunas ditolak; ongkir yang diisi admin masuk ke tagihan pelunasan. |
| P5 | Dashboard, laporan penjualan dan laba bersih, ekspor CSV, merge ke `main`, tag `v0.9` | Willy Rafael F. Silalahi | #34, merge 21 Des 2026; catatan uji P1 dan P2 lewat #35, merge 21 Des 2026. Uji alur utama di `dev` setelah P3 dan P4 merge (21 Des 2026): login Google → checkout dikirim dengan DP → verifikasi DP → produksi → siap → isi ongkir → pelunasan → selesai. Laporan penjualan, laba bersih, dan CSV-nya menunjukkan angka yang sama dengan hitungan SQL langsung; CSV tanpa login 401, sebagai pelanggan 403. `tsc`, `lint`, dan `build` lulus. Setelah itu `dev` di-merge ke `main` dan diberi tag `v0.9`. |

Tugas integrator di putarannya:

1. Merge PR putaran itu ke `dev` setelah direviu satu anggota lain.
2. Setelah setiap merge, jalankan sistem dari `dev` dan coba alur utama sebelum push berikutnya.
3. Bila ada konflik, selesaikan bersama penulis kedua sisi; jangan menimpa pekerjaan orang lain.
4. Isi kolom terakhir tabel di atas: nomor PR, tanggal merge, dan hasil uji alur utama.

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
<!-- [AI] prompt: "Periksa bagian menjalankan, variabel lingkungan, akun uji, dan batasan di README baris demi baris terhadap kode, lalu perbaiki yang tidak cocok supaya orang luar bisa menjalankan sistem dari nol tanpa bertanya."
     Serah-terima · Willy -->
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
npm install
```

Setelah `git clone`, branch yang aktif adalah `main`, yaitu versi rilis yang dipakai untuk serah-terima.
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
| `09_bukti_transfer.sql` | kolom `bukti` di tabel `pembayaran` (revisi dosen) |

Berhasil bila baris terakhir berbunyi `== Selesai: basis data siap dipakai ==`. Skrip berhenti pada galat
pertama. Karena `00_reset.sql` menghapus semua tabel, menjalankan skrip ini lagi akan mengembalikan isi basis
data ke data awal. Bila basis data lamamu ingin disimpan, jalankan hanya skrip yang belum pernah dijalankan,
misalnya `psql -U postgres -d yourfoodoo_dev -f db/sql/09_bukti_transfer.sql` (`06`, `07`, `08`, dan `09` aman
dijalankan ulang). Basis data yang dibuat sebelum revisi dosen **wajib** dijalankan `09`, bila tidak unggah bukti gagal. `db/sql/05_uji_integritas.sql` tidak ikut karena berisi uji constraint yang sengaja gagal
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
dan dapur dengan email dan password: `AUTH_GOOGLE_ID` dan `AUTH_GOOGLE_SECRET` untuk login Google, sedangkan
`NOMOR_WA_TOKO` dan `REKENING_TOKO` untuk halaman tagihan pelanggan. File `.env.local` tidak pernah di-commit.

### 5. Jalankan aplikasi

```powershell
npm run dev
```

Tunggu sampai muncul `✓ Ready`, lalu buka <http://localhost:3000/masuk>. Hentikan aplikasi dengan `Ctrl+C`.

### 6. Periksa hasilnya

Masuk sebagai admin (lihat [Akun uji](#akun-uji)). Di Dashboard, kartu **Cek koneksi basis data** harus
menampilkan jumlah baris 13 tabel hasil Tugas 6 (tabel `sesi` tidak ikut dihitung), antara lain pengguna 9, kue 5, bahan_baku 14, kuota_harian 29, dan
riwayat_stok 95.

<!-- [AI] prompt: "Periksa bagian menjalankan, variabel lingkungan, akun uji, dan batasan di README baris demi baris terhadap kode, lalu perbaiki yang tidak cocok supaya orang luar bisa menjalankan sistem dari nol tanpa bertanya."
     Serah-terima · Willy -->
<!-- [AI] prompt: "Siapkan basis data yourfoodoo_uji dari nol dengan skrip persiapan, jalankan tsc, lint, dan build, lalu perbarui README, AGENTS.md, dan CONTRIBUTING.md hanya di bagian yang tidak lagi sesuai dengan sistem, dan tulis daftar uji revisi di docs/uji/revisi-dosen.md dengan kolom hasil kosong."
     Revisi dosen · Willy -->
### Akun uji

| Role | Email | Halaman setelah masuk | Hak akses |
| --- | --- | --- | --- |
| Admin | `acctestting1@gmail.com` | `/admin` | semua halaman `/admin`, melihat `/dapur` |
| Staf dapur | `acctestting2@gmail.com`, `rahma.dapur@yourfoodoo.id` | `/dapur` | `/dapur`; membuka `/admin` diarahkan ke `/tidak-berhak` |
| Pelanggan | akun Google apa pun, tanpa didaftarkan dulu | `/` | halaman pelanggan; akun pelanggan dibuat otomatis saat pertama login |

Password akun admin dan staf **tidak disimpan di repo**; password itu diserahkan lewat berkas akun uji yang
terpisah dari repo. Kedua akun Gmail di atas adalah akun uji dan bisa dipakai masuk dengan Google; akun
`rahma.dapur@yourfoodoo.id` hanya dengan email dan password. Admin dan staf bisa dicoba tanpa kredensial Google
lewat email dan password. Login Google (termasuk semua login pelanggan) membutuhkan `AUTH_GOOGLE_ID` dan
`AUTH_GOOGLE_SECRET` di `.env.local` (lihat [Login Google](#login-google)). Agar halaman tagihan pelanggan
menampilkan nomor WhatsApp dan rekening toko, isi juga `NOMOR_WA_TOKO` dan `REKENING_TOKO` di `.env.local`.

<!-- [AI] prompt: "Siapkan basis data yourfoodoo_uji dari nol dengan skrip persiapan, jalankan tsc, lint, dan build, lalu perbarui README, AGENTS.md, dan CONTRIBUTING.md hanya di bagian yang tidak lagi sesuai dengan sistem, dan tulis daftar uji revisi di docs/uji/revisi-dosen.md dengan kolom hasil kosong."
     Revisi dosen · Willy -->
### Mengganti akun untuk operasional

Sebelum dipakai toko, akun uji diganti dengan akun milik toko:

1. Masuk sebagai admin, buka **Akun staf**, lalu **Ubah** pada akun admin.
2. Ganti email dengan Gmail pemilik toko dan isi **password baru** beserta konfirmasinya, lalu simpan. Karena
   email dan password akun sendiri berubah, semua sesinya dihapus dan kamu diminta masuk lagi.
3. Pemilik toko membuka `/masuk` lalu **Masuk dengan Google** memakai Gmail itu. Akun Google terhubung saat
   pertama kali dipakai.
4. Ganti akun staf dengan cara yang sama. Akun yang tidak dipakai ditekan **Nonaktifkan**.
5. Di `.env.local`, ganti `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `NOMOR_WA_TOKO`, dan `REKENING_TOKO` dengan
   milik toko, lalu jalankan ulang aplikasi.

Gmail baru **tidak boleh sudah terdaftar**, termasuk sebagai pelanggan (pernah dipakai masuk dengan Google).
Bila sudah, form menolak dengan pesan "Email sudah dipakai akun lain." Admin aktif terakhir tidak bisa
dinonaktifkan atau diubah perannya.

### Masalah umum

| Gejala | Penyebab | Solusi |
| --- | --- | --- |
| `⚠ Port 3000 is in use by process 1234, using available port 3001 instead.` | `npm run dev` lama atau aplikasi lain masih memakai port 3000 | Hentikan proses lama: `netstat -ano \| findstr :3000` untuk melihat PID (angka terakhir), lalu `taskkill /PID 1234 /T /F`, lalu `npm run dev` lagi. Login Google hanya bekerja di port 3000. |
| `psql : The term 'psql' is not recognized ...` (juga untuk `createdb`) | folder `bin` PostgreSQL belum ada di PATH | Jalankan `$env:Path += ";C:\Program Files\PostgreSQL\18\bin"` atau tambahkan secara permanen (langkah 1). |
| `FATAL: password authentication failed for user "postgres"` saat `createdb` atau `psql` | password yang diketik salah | Ketik password user `postgres` yang dibuat saat memasang PostgreSQL. |
| Halaman masuk menampilkan **Terjadi kesalahan pada server. Silakan coba lagi.** | `DATABASE_URL` keliru; penyebab pastinya tertulis di terminal `npm run dev`: `password authentication failed` (password salah), `database "..." does not exist` (nama basis data salah), atau `ECONNREFUSED` (port salah atau PostgreSQL tidak berjalan) | Perbaiki `DATABASE_URL` di `.env.local` (perhatikan kode URL untuk karakter khusus), lalu hentikan dengan `Ctrl+C` dan jalankan lagi `npm run dev`. |
| Mengirim bukti transfer menampilkan **terjadi kesalahan pada server** | basis data lama belum punya kolom `pembayaran.bukti` | Jalankan `psql -U postgres -d yourfoodoo_dev -f db/sql/09_bukti_transfer.sql`. |
| Tombol Google menampilkan **Login Google belum bisa dipakai** dan terminal mencatat `AUTH_GOOGLE_ID atau AUTH_GOOGLE_SECRET belum diisi di .env.local` | kredensial Google OAuth belum diisi | Isi `AUTH_GOOGLE_ID` dan `AUTH_GOOGLE_SECRET` di `.env.local`, lalu jalankan ulang `npm run dev`. |

Perintah lain: `npm run lint`, `npm run build`, `npm run db:studio` (melihat isi tabel).
Basis data hanya diubah lewat skrip `db/sql/`; drizzle-kit hanya dipakai untuk `pull`.

<!-- [AI] prompt: "Perbaiki BUG-30: CSV laporan terbuka dalam satu kolom di Excel berpemisah daftar koma. Temukan penyebabnya di kode, jelaskan dalam bahasa sederhana, buat perubahan sekecil mungkin yang memperbaikinya, lalu jalankan ulang kasus uji terkait sampai PASS."
     Tugas 10 · Willy -->
### Membuka CSV laporan di Excel

Berkas CSV dari tombol **Unduh CSV** (laporan penjualan dan laba bersih) memakai pemisah titik koma (`;`), sesuai Excel
berwilayah Indonesia. Bila diklik dua kali dan seluruh isi menumpuk di satu kolom (Excel berwilayah en-US memakai koma),
buka lewat **Data → From Text/CSV**, pilih pemisah **Semicolon**, lalu **Load**. Google Sheets membaca berkas ini
lewat **File → Import** dengan pemisah *Custom* `;`.

<!-- [AI] prompt: "Perbarui README bagian cara menjalankan, akun uji per role, dan bagian baru Batasan yang diketahui (known issues) dari bug yang masih Open di bug log kelompok, lalu periksa kesiapan rilis v1.0-rc1."
     Tugas 10 · Willy -->
<!-- [AI] prompt: "Uji ulang BUG-31 di basis data uji, potret keadaan sesudah perbaikan, lalu tulis catatan bug dan daftar uji regresinya di docs/uji/tugas10-willy-bug31.md."
     Tugas 10 · Willy · BUG-31 -->
## Pengujian dan perbaikan (Tugas 10)

Hasil uji ada di workbook `Tugas10_Kelompok4_Pengujian.xlsx` (lembar Kasus Uji, Bug Log, Uji Kegunaan, Regresi, dan Ringkasan).

| Hal | Hasil |
| --- | --- |
| Kasus uji | 45 kasus (TC-01 sampai TC-45), semuanya PASS pada putaran pertama |
| Bug | 2 bug tercatat: BUG-30 (Minor, CSV laporan menumpuk di satu kolom pada Excel en-US), sudah Fixed lewat PR #41; BUG-31 (stok kritis di dashboard tidak sama dengan halaman bahan baku), diperbaiki lewat PR #44, lihat [catatannya](docs/uji/tugas10-willy-bug31.md) |
| Regresi akhir | BUG-30, TC-29 (login), dan TC-45 (alur utama) PASS pada commit `4be0312`; setelah perbaikan BUG-31, reproduksi BUG-31, TC-29, dan TC-45 PASS pada commit `414bef5` |
| Uji kegunaan | 3 pengguna (P1 sampai P3), rata-rata skor SUS 73,3 (batas 68) |

<!-- [AI] prompt: "Periksa bagian menjalankan, variabel lingkungan, akun uji, dan batasan di README baris demi baris terhadap kode, lalu perbaiki yang tidak cocok supaya orang luar bisa menjalankan sistem dari nol tanpa bertanya."
     Serah-terima · Willy -->
<!-- [AI] prompt: "Siapkan basis data yourfoodoo_uji dari nol dengan skrip persiapan, jalankan tsc, lint, dan build, lalu perbarui README, AGENTS.md, dan CONTRIBUTING.md hanya di bagian yang tidak lagi sesuai dengan sistem, dan tulis daftar uji revisi di docs/uji/revisi-dosen.md dengan kolom hasil kosong."
     Revisi dosen · Willy -->
## Batasan yang diketahui

Tidak ada bug berstatus Open di Bug Log. Batasan di bawah diketahui dan belum diperbaiki:

| Batasan | Keterangan |
| --- | --- |
| Belum dipasang di hosting | Sistem hanya dijalankan di komputer lokal. |
| Login Google hanya di localhost | Login Google hanya berjalan di `http://localhost:3000`, karena hanya alamat itu yang didaftarkan. |
| Takaran resep masih perkiraan | Takaran resep di data contoh adalah perkiraan tim, belum takaran dari buku resep klien. Kebutuhan bahan dan saran beli mengikuti angka itu. |
| Sisa kuota tidak dimuat ulang | Bila checkout ditolak karena kuota penuh atau tanggal ditutup, pesan galat tampil tetapi sisa kuota di layar masih angka lama. Muat ulang halaman untuk melihat sisa terbaru. |
| Transfer di luar sistem | Sistem tidak membaca mutasi bank. Gambar bukti bisa disunting, jadi admin tetap mencocokkannya dengan mutasi sebelum menerima. |
| Bukti transfer | Hanya JPG, PNG, atau WEBP sampai 3 MB. Berkas disimpan di komputer yang menjalankan aplikasi dan tidak ikut git, jadi perlu dicadangkan sendiri. |
| Tanpa notifikasi | Admin tidak diberi tahu saat bukti masuk; bukti dilihat dengan membuka halaman verifikasi. Tautan WhatsApp di detail pesanan hanya untuk menghubungi toko dan tidak mencatat apa pun. |
| Invoice | Bukti pembayaran internal toko, bukan faktur pajak. PDF dibuat lewat dialog cetak browser. |
| Nama bahan dibedakan huruf besar-kecil | `butter` dan `Butter` bisa tersimpan sebagai dua bahan karena batas unik `nama_bahan` di basis data membedakan huruf besar-kecil. Ditemukan saat uji eksplorasi dan belum dicatat sebagai bug. |
| Pesan halaman tidak ditemukan | Halaman 404 masih menulis "halamannya masih dibangun oleh anggota tim". |
| CSV di Excel en-US | Berkas memakai pemisah `;`, jadi perlu dibuka lewat **Data → From Text/CSV** (lihat [Membuka CSV laporan di Excel](#membuka-csv-laporan-di-excel)). |
| Cakupan uji | Peran staf dapur tidak ikut uji kegunaan karena staf tidak tersedia. Uji beban dan browser selain Chrome dan Edge tidak dilakukan. |

<!-- [AI] prompt: "Perbarui README dengan variabel lingkungan Google OAuth, cara membuat OAuth Client untuk localhost, akun uji pelanggan, dan bagian Putaran integrasi berisi lima putaran beserta integratornya, lalu jalankan lint dan build."
     Tugas 9 · Willy -->
<!-- [AI] prompt: "Periksa bagian menjalankan, variabel lingkungan, akun uji, dan batasan di README baris demi baris terhadap kode, lalu perbaiki yang tidak cocok supaya orang luar bisa menjalankan sistem dari nol tanpa bertanya."
     Serah-terima · Willy -->
<!-- [AI] prompt: "Siapkan basis data yourfoodoo_uji dari nol dengan skrip persiapan, jalankan tsc, lint, dan build, lalu perbarui README, AGENTS.md, dan CONTRIBUTING.md hanya di bagian yang tidak lagi sesuai dengan sistem, dan tulis daftar uji revisi di docs/uji/revisi-dosen.md dengan kolom hasil kosong."
     Revisi dosen · Willy -->
## Login Google

Semua peran bisa masuk dengan akun Google. Pelanggan hanya lewat Google; admin dan staf juga bisa memakai email
dan password, yang tetap berjalan walaupun variabel Google di bawah belum diisi.

### Variabel lingkungan

Diisi di `.env.local`, **tidak pernah** di `.env.example`, README, atau file lain yang di-commit.

| Variabel | Wajib untuk login Google | Isi |
| --- | --- | --- |
| `AUTH_GOOGLE_ID` | ya | *Client ID* dari Google Cloud Console, berakhiran `.apps.googleusercontent.com` |
| `AUTH_GOOGLE_SECRET` | ya | *Client secret* dari OAuth Client yang sama |

Nilai `AUTH_GOOGLE_ID` dan `AUTH_GOOGLE_SECRET` milik kelompok dibagikan lewat chat pribadi, dan ke dosen lewat
berkas akun uji yang dikumpulkan terpisah. Setelah mengubah `.env.local`, hentikan `npm run dev` (`Ctrl+C`) lalu
jalankan lagi.

### Membuat OAuth Client untuk localhost

Cukup dilakukan satu orang untuk satu kelompok. Buka <https://console.cloud.google.com> dengan akun Google, lalu:

1. **Buat project**: pilih project di bilah atas → **New Project** → beri nama (misalnya `yourfoodoo-dev`) → **Create**.
2. **OAuth consent screen** (menu **APIs & Services** → **OAuth consent screen**, di konsol baru bernama
   **Google Auth Platform**):
   - User type **External**, nama aplikasi `Yourfoodoo`, dan email dukungan.
   - Scope (bagian **Data Access**): `openid`, `.../auth/userinfo.email`, dan `.../auth/userinfo.profile`. Ketiganya scope dasar, sehingga
     tidak perlu verifikasi Google.
   - **Test users** (bagian **Audience**) boleh dikosongkan. Aplikasi hanya meminta scope dasar di atas, dan untuk
     scope itu Google mengizinkan semua akun masuk walaupun statusnya masih *Testing*
     ([penjelasan Google](https://support.google.com/cloud/answer/15549945)).
3. **Credentials** (bagian **Clients**) → **Create credentials** → **OAuth client ID**:
   - Application type: **Web application**.
   - **Authorized redirect URIs**: `http://localhost:3000/api/auth/google/callback`
   - *Authorized JavaScript origins* boleh dikosongkan, karena pertukaran kode dilakukan di server, bukan di browser.
4. Klik **Create**, lalu salin *Client ID* ke `AUTH_GOOGLE_ID` dan *Client secret* ke `AUTH_GOOGLE_SECRET`.

Alamat callback dibentuk dari alamat yang dibuka di browser. Karena itu, buka aplikasi lewat
`http://localhost:3000`, bukan `127.0.0.1` atau port lain. Bila tetap ingin memakai alamat lain, daftarkan juga
alamat itu di *Authorized redirect URIs*; bila tidak, Google menolak dengan `Error 400: redirect_uri_mismatch`.
Bila nanti dipasang di hosting, tambahkan `https://<domain-hosting>/api/auth/google/callback`.

### Akun uji pelanggan

Tidak ada akun pelanggan tetap, dan README ini sengaja tidak memuat kredensial apa pun. **Setiap akun Google
otomatis menjadi pelanggan saat pertama kali masuk**, kecuali yang emailnya dipakai akun admin atau staf.
Google tidak pernah membuat akun admin atau staf; keduanya hanya dibuat di halaman **Akun staf**.

1. Buka <http://localhost:3000/masuk> → **Masuk dengan Google** → pilih akun.
2. Login pertama membuat baris baru di `pengguna` (peran `pelanggan`, nama dan email dari Google, `google_id`) dan
   satu baris di `sesi`. Karena nomor WhatsApp dan alamat masih kosong, pelanggan diarahkan ke `/profil` untuk
   melengkapinya, lalu kembali ke halaman yang tadi dituju.
3. Login berikutnya mencari akun berdasarkan `google_id`, sehingga tidak membuat akun baru.

Untuk memeriksa hasilnya di pgAdmin:

```sql
SELECT id_pengguna, nama, email, peran, no_hp, google_id IS NOT NULL AS pakai_google
FROM pengguna WHERE peran = 'pelanggan' ORDER BY id_pengguna DESC;
```

Hal yang perlu diketahui saat menguji:

| Keadaan | Hasil |
| --- | --- |
| Email Google sama dengan pelanggan yang sudah ada (misalnya dari data contoh) | akun itu dihubungkan: `google_id`-nya diisi, tidak ada akun baru |
| Email Google sama dengan akun admin atau staf yang aktif | masuk sesuai peran: admin ke `/admin`, staf ke `/dapur`; `google_id` diisi saat pertama kali |
| Akun admin atau staf itu sudah terhubung ke akun Google lain | ditolak; hubungan lepas bila admin mengganti email akun itu |
| Akun dinonaktifkan | ditolak dengan pesan "Akun ini sedang dinonaktifkan" |
| Login dibatalkan di halaman Google | halaman "Login Google dibatalkan" dengan tautan kembali ke `/masuk` |
| Tautan callback dibuka ulang atau `state` diubah | halaman "Permintaan login tidak sah atau sudah kedaluwarsa" (status 400) |

### Halaman pelanggan dan halaman galat

- `/profil`, `/pesanan`, dan `/checkout` disaring `src/proxy.ts`: tanpa cookie sesi diarahkan ke
  `/masuk?lanjut=<halaman tadi>`. Pengaman sebenarnya tetap `wajibPeran('pelanggan')` di halaman, atau
  `wajibPelangganLengkap(lanjut)` untuk halaman yang butuh nomor WhatsApp dan alamat (lihat
  [CONTRIBUTING.md](CONTRIBUTING.md#autentikasi-dan-hak-akses)).
- Bila terjadi galat, pengguna hanya melihat "Terjadi kesalahan. Silakan coba lagi; bila berulang, hubungi admin."
  beserta **kode referensi**. Detail galat hanya ada di terminal `npm run dev`: galat basis data dan Route Handler
  ditulis `catatGalat()` (`src/lib/log.ts`) sebagai satu baris JSON, sedangkan galat halaman dicetak Next.js
  bersama kode referensinya (`digest`). Untuk menelusuri laporan pengguna, cari kode referensi itu di terminal.

<!-- [AI] prompt: "Periksa bagian menjalankan, variabel lingkungan, akun uji, dan batasan di README baris demi baris terhadap kode, lalu perbaiki yang tidak cocok supaya orang luar bisa menjalankan sistem dari nol tanpa bertanya."
     Serah-terima · Willy -->
## Struktur folder

```
src/app/       halaman dan endpoint API; nama folder = URL
src/modul/     kode per modul: queries.ts, actions.ts, validasi.ts, komponen/
src/lib/       kode bersama: koneksi dan skema basis data, sesi login, format angka dan tanggal
db/sql/        skrip SQL pembuat tabel dan data awal, dijalankan lewat db/siapkan-basis-data.sql
docs/          rancangan, wireframe, pola CRUD, dan catatan uji
storage/       foto kue (unggahan/kue) dan bukti transfer (unggahan/bukti), tidak ikut di-commit
```

Aturan bisnis (kode `AB-...`) ditulis langsung di berkas tiap modul, terutama `queries.ts`, `actions.ts`, dan `validasi.ts`. Folder
`src/lib/aturan` disiapkan di awal proyek dan tidak dipakai.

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