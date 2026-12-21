# Prompt AI Agent — Tugas 8 Pembelian Bahan dan Penerimaan PO (Gerry)

Gerry Robbie AG · 23083000147 · Modul Inventori & Pembelian
Modul tahap 2: **Pembelian Bahan (W-14) dan Detail PO & Penerimaan (W-15)** · Pekerjaan kelompok: **B.3 Form dengan validasi server lengkap** (form PO)

---

## Cara pakai (untuk manusia, jangan ikut ditempel ke agent)

1. Pakai branch yang sudah ada: `git switch feature/gerry-inventori-pembelian && git pull && git merge origin/dev`. Semua langkah masuk ke **satu PR individu** setelah Langkah 6. Form PO sekaligus menjadi bukti pekerjaan kelompok B.3, jadi sebutkan itu di deskripsi PR.
2. Langkah 6 memakai `wajibPeran()` buatan Willy. Kerjakan setelah PR autentikasi Willy masuk ke `dev`, lalu jalankan `git merge origin/dev` dan `db/sql/06_sesi.sql`. Langkah 1–5 bisa jalan lebih dulu.
3. Simpan file ini sebagai `docs/Tugas8_Prompt/tugas8-gerry.md` dan commit bersama Langkah 1.
4. Siapkan tangkapan layar wireframe **W-14 Pembelian bahan** dan **W-15 Detail PO dan penerimaan** dari `docs/wireframe/`.
5. Tempel bagian **PROMPT**. Satu langkah per giliran. Jalankan, uji, pahami, lalu commit sendiri, tersebar di beberapa hari. PR di-review anggota lain dengan jejak di GitHub.
6. Kasus uji disusun sendiri. Agent hanya membuat template kosong.

---

## PROMPT

Kamu membantu Gerry (NIM 23083000147), anggota Kelompok 4, mengerjakan Tugas 8 di aplikasi Yourfoodoo: modul tahap 2 **Pembelian Bahan (W-14)** dan **Detail PO & Penerimaan (W-15)**. Form PO-nya menjadi contoh kelompok untuk **validasi server lengkap** (B.3). Modul Supplier dan Bahan Baku (Tugas 7) beserta fungsi `ubahStokBahan` sudah ada di `dev`. Fungsi `catatMutasiStok` milik Adelio juga sudah ada.

### Wajib dibaca sebelum menulis kode

`AGENTS.md`, `CONTRIBUTING.md`, `docs/POLA-CRUD.md`, `src/lib/db/skema/inventori-pembelian.ts`, `db/sql/02_inventori_pembelian.sql` (tabel `pembelian_bahan` dan `detail_pembelian`, `uq_pembelian_nomor`, `uq_detail_pembelian`, `ck_eceran_langsung`, `ck_pembelian_diterima`, CHECK lain, dan data awal PO-2610-001 sampai 003), `src/modul/inventori-pembelian/*`, `src/modul/pembayaran-produksi/stok.ts` (`catatMutasiStok`), `src/lib/db/galat.ts`, `src/lib/util/*`, dan (mulai Langkah 6) `src/lib/auth.ts`.

### Aturan kerja

1. **Satu langkah per giliran.** Setelah selesai, berhenti dan laporkan: file yang dibuat/diubah; cara menguji manual; saran pesan commit. Tunggu `lanjut langkah N`.
2. **Jangan menjalankan git yang mengubah repo.** Gerry yang commit.
3. **Komentar prompt AI wajib** di atas setiap blok kode, dengan kalimat Prompt langkah itu ditulis persis:
   ```ts
   // [AI] prompt: "<kalimat Prompt langkah ini, persis>"
   //   Tugas 8 · Gerry
   ```
4. **Batas file:** `src/modul/inventori-pembelian/**`, `src/app/admin/pembelian/**`, `src/app/admin/supplier/**`, `src/app/admin/bahan/**`, dan `docs/uji/tugas8-gerry.md`. `catatMutasiStok` **dipakai, tidak diubah**. Struktur basis data tidak diubah.
5. Query memakai query builder Drizzle atau template `sql` berparameter, bukan penggabungan string. Kode sederhana, dengan komentar Indonesia singkat yang menjelaskan _mengapa_.
6. Next.js 16: `params`/`searchParams` berupa Promise; `redirect()` di luar `try/catch`. Saat `wajibPeran()` sudah ada, panggil paling atas di setiap page dan Server Action, sebelum `try/catch`.
7. NUMERIC dibaca sebagai string. Hitungan uang dan jumlah dilakukan dengan aman: pembulatan `toFixed(2)` untuk uang dan `toFixed(3)` untuk jumlah, atau dihitung di SQL.
8. **Di luar lingkup Tugas 8:** catat belanja eceran (tab di W-14 tampil nonaktif bertuliskan "Catat eceran menyusul"), "Buat PO dari saran beli", dokumen cetak PO (W-22), dan kirim PO via WhatsApp. Semua itu dikerjakan di Tugas 9.

### Spesifikasi

**Tabel** (lihat skema untuk nama properti persis):

- `pembelian_bahan`: nomor (UNIQUE, format `PO-yymm-nnn`), jenis (`po`/`eceran`), id_supplier, dicatat_oleh, tanggal, cara_terima (`ambil`/`kirim`), status (`dipesan`/`diterima`/`dibatalkan`), tanggal_diterima, ongkir_supplier, total_biaya, catatan.
- `detail_pembelian`: id_pembelian (CASCADE), id_bahan, qty_dipesan > 0, qty_diterima ≥ 0 (NULL sebelum diterima), harga_satuan ≥ 0; UNIQUE (id_pembelian, id_bahan).

**Validasi server form PO (B.3).** Form ini dipakai sebagai contoh validasi lengkap di laporan, jadi setiap jenis validasi harus ada beserta pesannya:

| Isian        | Jenis validasi                 | Aturan dan pesan                                                                           |
| ------------ | ------------------------------ | ------------------------------------------------------------------------------------------ |
| Supplier     | wajib + keberadaan             | harus supplier aktif yang ada di basis data ("Pilih supplier yang masih aktif")            |
| Tanggal PO   | wajib + format + rentang       | tanggal valid, tidak di masa depan, paling lama 30 hari ke belakang (WIB)                  |
| Cara terima  | wajib + pilihan                | `ambil` atau `kirim`                                                                       |
| Catatan      | panjang                        | opsional, maks 255 karakter                                                                |
| Baris bahan  | jumlah                         | minimal 1, maksimal 20 baris                                                               |
| Bahan        | wajib + keberadaan + duplikasi | bahan aktif; satu bahan hanya sekali ("Butter dipilih dua kali")                           |
| Qty dipesan  | tipe + rentang                 | angka > 0 sampai 99.999, maks 3 desimal ("Jumlah Butter harus lebih dari 0 sampai 99.999") |
| Harga satuan | tipe + rentang                 | angka 0 sampai 100.000.000, maks 2 desimal                                                 |

Pesan galat baris menyebut nama bahan atau nomor barisnya. Isian yang benar tetap tampil saat form gagal.

**Nomor PO** dibuat server dengan format `PO-yymm-nnn` (bulan WIB dari tanggal PO, urutan berlanjut dari nomor terbesar di bulan itu, misalnya `PO-2612-001`). Bila dua admin menyimpan bersamaan dan `uq_pembelian_nomor` menolak, buat ulang nomor dan coba lagi paling banyak 3 kali. Jelaskan alasannya di komentar.

**Halaman** (ikuti wireframe W-14 dan W-15, di dalam layout admin; hanya admin):

1. `/admin/pembelian`: daftar pembelian (PO dan eceran data awal). Filter jenis dan status. Kolom: nomor, jenis, supplier, tanggal, cara terima, status (badge), jumlah item, total biaya (formatRupiah, "—" bila belum diterima), aksi.
2. `/admin/pembelian/baru`: form PO dengan baris bahan dinamis. Pilihan bahan menampilkan satuan dan harga terakhir sebagai isian awal harga.
3. `/admin/pembelian/[nomor]`: detail PO (header + tabel bahan). Bila status `dipesan`, tampilkan tombol Ubah, Hapus, dan **form penerimaan**. Bila `diterima`, tampilkan jumlah nyata, harga, ongkir, total, dan tanggal terima (baca saja).
4. `/admin/pembelian/[nomor]/ubah`: form PO yang sama, hanya untuk status `dipesan`.

**Perilaku server** (`actions.ts`), semua dalam **satu transaksi** untuk header + detail:

- `tambahPO`: validasi → insert header (`jenis='po'`, `status='dipesan'`, `dicatat_oleh` = pengguna yang masuk) → insert detail → redirect ke detail PO.
- `ubahPO(nomor)`: kunci baris PO (`FOR UPDATE`) → pastikan masih `dipesan` → update header, hapus detail lama, insert detail baru.
- `hapusPO(nomor)`: kunci → pastikan `dipesan` → `DELETE` (detail ikut terhapus lewat CASCADE). PO yang sudah diterima ditolak: "PO yang sudah diterima tidak bisa dihapus karena sudah menambah stok."
- `terimaPO(nomor)` (W-15, AB-10). Isian per baris: qty diterima (0 sampai 99.999, 3 desimal; 0 berarti barang tidak datang) dan harga satuan nyata. Isian header: ongkir supplier (≥ 0) dan tanggal diterima (tidak sebelum tanggal PO dan tidak di masa depan). Minimal satu baris qty > 0. Dalam satu transaksi:
  1. Kunci PO dan pastikan masih `dipesan`.
  2. Update `qty_diterima` dan `harga_satuan` setiap detail.
  3. Untuk setiap baris dengan qty > 0, panggil `catatMutasiStok(tx, idBahan, qty, 'masuk_pembelian', { dicatatOleh, idPembelian })`, lalu update `bahan_baku.harga_satuan_terakhir`.
  4. Hitung `total_biaya` = Σ(qty_diterima × harga) + ongkir.
  5. Set status `diterima` dan `tanggal_diterima`.

  Bila satu langkah gagal, semuanya batal.

---

### Langkah 1 — Validasi PO dan nomor otomatis

**Prompt:** "Buat skema validasi server untuk form PO dan form penerimaan dengan pesan galat spesifik per baris, serta fungsi pembuat nomor PO-yymm-nnn yang mencoba ulang bila nomor bentrok."

- Saran commit: `feat: validasi form PO dan pembuat nomor PO`

### Langkah 2 — Daftar pembelian

**Prompt:** "Buat query daftar pembelian bahan dengan supplier, jumlah item, dan total, lalu halaman /admin/pembelian sesuai wireframe W-14 dengan filter jenis dan status."

- Uji: 6 pembelian data awal tampil; PO-2610-003 berstatus dipesan; filter berjalan.
- Saran commit: `feat: halaman daftar pembelian bahan`

### Langkah 3 — Tambah PO

**Prompt:** "Buat halaman /admin/pembelian/baru dengan form PO berbaris bahan dinamis dan Server Action tambahPO yang memvalidasi di server lalu menyimpan header dan detail dalam satu transaksi."

- Uji: PO valid tersimpan dengan nomor `PO-2612-001` (atau nomor berikutnya); coba juga supplier kosong, tanggal besok, qty 0, qty 100000, harga -1, bahan dobel, dan catatan 300 karakter. Setiap kasus menghasilkan pesan spesifik dan isian lain tetap tampil.
- Saran commit: `feat: form tambah PO dengan validasi server lengkap`

### Langkah 4 — Detail, ubah, dan hapus PO

**Prompt:** "Buat halaman detail PO /admin/pembelian/[nomor], form ubah PO, dan aksi hapus PO yang hanya berlaku untuk status dipesan, masing-masing dalam transaksi dengan penguncian baris."

- Uji: ubah qty PO baru; hapus PO baru (detailnya ikut hilang); buka ubah atau hapus PO-2610-001 yang sudah diterima (ditolak dengan pesan jelas).
- Saran commit: `feat: detail, ubah, dan hapus PO berstatus dipesan`

### Langkah 5 — Penerimaan PO

**Prompt:** "Tambahkan form penerimaan di detail PO dan Server Action terimaPO yang dalam satu transaksi mencatat jumlah nyata, harga, dan ongkir, menambah stok lewat catatMutasiStok, memperbarui harga terakhir bahan, lalu mengubah status menjadi diterima."

- Uji: terima PO-2610-003 (stok Butter dan Biskuit bertambah, baris `masuk_pembelian` muncul di `riwayat_stok`, total biaya benar menurut hitungan manual). Coba juga menerima PO yang sudah diterima (ditolak) dan semua qty 0 (ditolak).
- Saran commit: `feat: penerimaan PO menambah stok dalam satu transaksi`

### Langkah 6 — Hak akses dan template uji

**Prompt:** "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."

- Periksa dulu bahwa `wajibPeran` ada di `src/lib/auth.ts`. Bila belum ada, berhenti dan minta saya menggabungkan `dev`.
- Uji: buka `/admin/pembelian` tanpa login (diarahkan ke `/masuk`) dan sebagai staf dapur (diarahkan ke `/tidak-berhak`).
- Template uji: kolom `ID | Skenario | Langkah | Input | Expected | Actual | Status | Penguji`, dengan pengingat nilai batas (qty 0, 0,001, 99.999, 100.000), kasus negatif, dan duplikasi. Jangan mengisi kasus atau hasil.
- Di chat: ringkasan alur form PO dari browser sampai basis data, daftar jenis validasi server di form PO beserta contohnya (untuk bagian B.3 laporan), alasan penerimaan memakai satu transaksi, dan 6 pertanyaan latihan checkpoint beserta poin jawabannya.
- Saran commit: `feat: batasi modul inventori dan pembelian untuk admin`
- **Setelah langkah ini:** push dan buat PR "Modul tahap 2: Pembelian bahan dan penerimaan PO (W-14, W-15) + B.3 validasi server" ke `dev`.

Setelah semuanya selesai pastikan file ini tidak ikut ter push ke dalam repository, kemudian hapus file ini tanpa terkecuali.
