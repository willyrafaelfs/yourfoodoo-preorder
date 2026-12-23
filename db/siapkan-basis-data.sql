-- #####################################################################
-- siapkan-basis-data.sql — menyiapkan basis data Yourfoodoo dari nol dengan satu perintah
-- Pemilik skrip : Gerry Robbie AG (NIM 23083000147) — integrator Putaran 1 Tugas 9
-- Kelompok 4 (7A1) — MK54 Project SI Terapan 2026/2027 — Tugas 9
--
-- Cara pakai (dari folder root repo, basis data kosong sudah dibuat):
--   psql -U postgres -d yourfoodoo_dev -f db/siapkan-basis-data.sql
--
-- PERINGATAN: 00_reset.sql menghapus semua tabel beserta isinya. Jangan jalankan di basis data
-- produksi (Neon main) atau di basis data lokal yang datanya masih ingin disimpan.
-- #####################################################################

-- [AI] prompt: "Buat skrip yang menyiapkan basis data dari nol dengan menjalankan 00 sampai 07 berurutan lalu 08_kuota_desember.sql yang mengisi kuota harian default 15 untuk 22 Desember 2026 sampai 10 Januari 2027, lalu uji pada basis data kosong yang baru."
--   Tugas 9 · Gerry
-- Berhenti pada galat pertama: tanpa ini psql melanjutkan skrip berikutnya dan basis data jadi setengah jadi.
\set ON_ERROR_STOP on

-- [AI] prompt: "Buat skrip yang menyiapkan basis data dari nol dengan menjalankan 00 sampai 07 berurutan lalu 08_kuota_desember.sql yang mengisi kuota harian default 15 untuk 22 Desember 2026 sampai 10 Januari 2027, lalu uji pada basis data kosong yang baru."
--   Tugas 9 · Gerry
-- \ir (include relative) membaca path relatif terhadap folder berkas ini (db/), bukan folder tempat psql
-- dijalankan, sehingga perintah di atas berhasil baik dari root repo maupun dari dalam folder db/.
-- 05_uji_integritas.sql sengaja tidak ikut: isinya uji constraint yang memang harus gagal (menghentikan
-- skrip ini) dan Skenario 1-nya meng-COMMIT pesanan uji, sehingga menambah transaksi yang bukan data awal.
\echo '== 00 reset (hapus semua tabel) =='
\ir sql/00_reset.sql
\echo '== 01 akun & laporan =='
\ir sql/01_akun_laporan.sql
\echo '== 02 inventori & pembelian =='
\ir sql/02_inventori_pembelian.sql
\echo '== 03 katalog & pemesanan =='
\ir sql/03_katalog_pesanan.sql
\echo '== 04 pembayaran & produksi =='
\ir sql/04_pembayaran_produksi.sql
\echo '== 06 tabel sesi login =='
\ir sql/06_sesi.sql
\echo '== 07 kolom foto kue =='
\ir sql/07_foto_kue.sql
\echo '== 08 kuota 22 Des 2026 - 10 Jan 2027 =='
\ir sql/08_kuota_desember.sql
-- [AI] prompt: "Tambahkan kolom bukti di tabel pembayaran lewat skrip db/sql/09_bukti_transfer.sql yang aman dijalankan ulang, lalu buat bukti.ts untuk menyimpan, membaca, dan menghapus berkas bukti serta Route Handler /api/bukti/[kunci] yang hanya bisa dibuka admin dan pelanggan pemilik pesanan."
--   Revisi dosen · Willy
\echo '== 09 kolom bukti transfer =='
\ir sql/09_bukti_transfer.sql
\echo '== Selesai: basis data siap dipakai =='
