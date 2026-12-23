-- #####################################################################
-- 09_bukti_transfer.sql — Kolom bukti transfer pada tabel pembayaran (revisi dosen)
-- Pemilik modul : Adelio Raihan Aryasatya (NIM 23083000152) · diubah Willy untuk revisi dosen
-- Modul         : Pembayaran & Produksi
-- Urutan jalan  : setelah 04_pembayaran_produksi.sql; aman dijalankan ulang
-- #####################################################################

SET client_encoding = 'UTF8';

-- [AI] prompt: "Tambahkan kolom bukti di tabel pembayaran lewat skrip db/sql/09_bukti_transfer.sql yang aman dijalankan ulang, lalu buat bukti.ts untuk menyimpan, membaca, dan menghapus berkas bukti serta Route Handler /api/bukti/[kunci] yang hanya bisa dibuka admin dan pelanggan pemilik pesanan."
--   Revisi dosen · Willy
-- Isinya hanya nama berkas acak; gambarnya ada di storage/unggahan/bukti. NULL = tidak ada bukti yang diunggah
-- (data contoh, pembayaran tunai, atau laporan yang dicatat admin).
ALTER TABLE pembayaran
    ADD COLUMN IF NOT EXISTS bukti VARCHAR(255);
