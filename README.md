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

<!-- [AI] prompt: "Perbarui README dengan variabel lingkungan Google OAuth, cara membuat OAuth Client untuk localhost, akun uji pelanggan, dan bagian Putaran integrasi berisi lima putaran beserta integratornya, lalu jalankan lint dan build."
     Tugas 9 · Willy -->
Perubahan di Tugas 9: login Google pelanggan juga **tanpa Auth.js** dan tanpa pustaka OAuth. Kodenya memanggil endpoint
resmi Google dengan `fetch` (alur Authorization Code + PKCE), lalu membuat sesi di tabel `sesi` yang sama, sehingga
admin, staf, dan pelanggan memakai satu mekanisme sesi. Lihat [Login Google pelanggan](#login-google-pelanggan).

## Branch

- `main` — siap produksi; hanya menerima merge dari `dev`; setiap push memicu deploy Netlify.
- `dev` — integrasi; menerima pull request dari branch feature setelah direviu satu anggota lain.
- `feature/<nama>-<modul>` — pengembangan individu; hanya pemilik modul yang commit.

Aturan commit, penamaan, dan komentar AI ada di [CONTRIBUTING.md](CONTRIBUTING.md).

<!-- [AI] prompt: "Perbarui README dengan variabel lingkungan Google OAuth, cara membuat OAuth Client untuk localhost, akun uji pelanggan, dan bagian Putaran integrasi berisi lima putaran beserta integratornya, lalu jalankan lint dan build."
     Tugas 9 · Willy -->
## Putaran integrasi (Tugas 9)

Di Tugas 9, fitur digabung ke `dev` dalam lima putaran berurutan. Satu putaran dimulai setelah putaran
sebelumnya selesai, supaya fitur yang bergantung (misalnya checkout yang butuh login pelanggan) dibangun di atas
kode yang sudah tergabung.

| Putaran | Isi | Integrator | PR dan catatan uji setelah merge |
| --- | --- | --- | --- |
| P1 | Basis data, data contoh Desember, README dari nol | Gerry Robbie AG | |
| P2 | Login Google pelanggan, profil, penjaga halaman pelanggan, halaman error | Willy Rafael F. Silalahi | |
| P3 | Katalog, keranjang, checkout, pesanan saya | Muhammad Jiyad Al Islamy Putra Liony | |
| P4 | Detail pesanan dan tombol WA, pesanan admin, jadwal produksi dan potong stok, belanja eceran dan saran beli | Adelio Raihan Aryasatya | |
| P5 | Dashboard, laporan penjualan dan laba bersih, ekspor CSV, merge ke `main`, tag `v0.9` | Willy Rafael F. Silalahi | |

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
   | `07_foto_kue.sql` | kolom foto di tabel `kue` | Jiyad |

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

<!-- [AI] prompt: "Perbarui README dengan variabel lingkungan Google OAuth, cara membuat OAuth Client untuk localhost, akun uji pelanggan, dan bagian Putaran integrasi berisi lima putaran beserta integratornya, lalu jalankan lint dan build."
     Tugas 9 · Willy -->
## Login Google pelanggan

Pelanggan masuk dengan akun Google; admin dan staf tetap memakai email dan password. Login admin dan dapur
tetap berjalan walaupun variabel Google di bawah belum diisi.

### Variabel lingkungan

Diisi di `.env.local`, **tidak pernah** di `.env.example`, README, atau file lain yang di-commit.

| Variabel | Wajib untuk login Google | Isi |
| --- | --- | --- |
| `AUTH_GOOGLE_ID` | ya | *Client ID* dari Google Cloud Console, berakhiran `.apps.googleusercontent.com` |
| `AUTH_GOOGLE_SECRET` | ya | *Client secret* dari OAuth Client yang sama |
| `AUTH_SECRET` | tidak | Belum dibaca oleh kode. Token sesi dibuat acak dan disimpan sebagai hash di tabel `sesi`, jadi tidak perlu kunci penanda tangan. Boleh diisi teks acak panjang untuk berjaga-jaga. |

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
   - **Test users** (bagian **Audience**): tambahkan akun Google setiap anggota dan dosen. Selama status
     aplikasi masih *Testing*, hanya akun di daftar ini yang bisa masuk; akun lain ditolak Google dengan pesan
     `Access blocked` / `403: access_denied`. Bila ingin semua akun Google bisa masuk, ubah status menjadi
     **In production**.
3. **Credentials** (bagian **Clients**) → **Create credentials** → **OAuth client ID**:
   - Application type: **Web application**.
   - **Authorized redirect URIs**: `http://localhost:3000/api/auth/google/callback`
   - *Authorized JavaScript origins* boleh dikosongkan, karena pertukaran kode dilakukan di server, bukan di browser.
4. Klik **Create**, lalu salin *Client ID* ke `AUTH_GOOGLE_ID` dan *Client secret* ke `AUTH_GOOGLE_SECRET`.

Alamat callback dibentuk dari alamat yang dibuka di browser. Karena itu, buka aplikasi lewat
`http://localhost:3000`, bukan `127.0.0.1` atau port lain. Bila tetap ingin memakai alamat lain, daftarkan juga
alamat itu di *Authorized redirect URIs*; bila tidak, Google menolak dengan `Error 400: redirect_uri_mismatch`.
Untuk produksi, tambahkan `https://<domain-netlify>/api/auth/google/callback`.

### Akun uji pelanggan

Tidak ada akun pelanggan tetap, dan README ini sengaja tidak memuat kredensial apa pun. **Setiap akun Google
yang terdaftar sebagai test user otomatis menjadi pelanggan saat pertama kali masuk.**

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
| Email Google sama dengan akun admin atau staf | ditolak dengan pesan "Akun ini memakai login email dan password"; masuk lewat form email |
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
