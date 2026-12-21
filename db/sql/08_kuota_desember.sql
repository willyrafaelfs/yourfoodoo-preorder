-- #####################################################################
-- 08_kuota_desember.sql — Kuota harian default untuk masa pre-order Natal & Tahun Baru
-- Pemilik skrip : Gerry Robbie AG (NIM 23083000147) — integrator Putaran 1 Tugas 9
-- Tabel         : kuota_harian (milik modul Katalog & Pemesanan, Jiyad)
-- Proyek        : SI Pemesanan Pre-Order Kue & Manajemen Inventori Yourfoodoo
-- Kelompok 4 (7A1) — MK54 Project SI Terapan 2026/2027 — Tugas 9
-- Urutan jalan  : setelah 03_katalog_pesanan.sql; aman dijalankan ulang
-- #####################################################################

SET client_encoding = 'UTF8';
SET timezone = 'Asia/Jakarta';

-- [AI] prompt: "Buat skrip yang menyiapkan basis data dari nol dengan menjalankan 00 sampai 07 berurutan lalu 08_kuota_desember.sql yang mengisi kuota harian default 15 untuk 22 Desember 2026 sampai 10 Januari 2027, lalu uji pada basis data kosong yang baru."
--   Tugas 9 · Gerry
-- Hanya pengaturan kapasitas (20 tanggal x 15 pesanan), bukan transaksi. Tanggal yang sudah punya kuota
-- (misalnya sudah diubah admin lewat /admin/kuota) dilewati, jadi skrip ini tidak menimpa pengaturan admin.
INSERT INTO kuota_harian (tanggal, kapasitas)
SELECT hari::date, 15
FROM generate_series(DATE '2026-12-22', DATE '2027-01-10', INTERVAL '1 day') AS hari
ON CONFLICT (tanggal) DO NOTHING;
