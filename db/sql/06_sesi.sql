-- #####################################################################
-- 06_sesi.sql — Tabel sesi untuk login email + password (session di server)
-- Pemilik modul : Willy Rafael F. Silalahi (NIM 23083000168)
-- Modul         : Akun, Keuangan & Laporan
-- Branch        : feature/willy-akun-laporan
-- Proyek        : SI Pemesanan Pre-Order Kue & Manajemen Inventori Yourfoodoo
-- Kelompok 4 (7A1) — MK54 Project SI Terapan 2026/2027 — Tugas 8
-- Urutan jalan  : setelah 01_akun_laporan.sql (merujuk tabel pengguna); aman dijalankan ulang
-- #####################################################################

SET client_encoding = 'UTF8';
SET timezone = 'Asia/Jakarta';

-- =====================================================================
-- Tabel 14 : sesi
-- Isi      : satu baris per login yang masih berlaku; baris dihapus saat logout
-- Modul    : Akun, Keuangan & Laporan
-- Pemilik  : Willy Rafael F. Silalahi (NIM 23083000168)
-- Branch   : feature/willy-akun-laporan
-- =====================================================================
-- [AI] prompt: "Buat skrip db/sql/06_sesi.sql untuk tabel sesi yang menyimpan hash token, tambahkan sesi ke 00_reset.sql dan definisi Drizzle-nya, lalu pasang bcryptjs."
--   Tugas 8 · Willy
CREATE TABLE IF NOT EXISTS sesi (
    -- Hash SHA-256 (64 digit hex) dari token di cookie, bukan token mentahnya: bila isi basis data
    -- bocor, hash ini tidak bisa dipasang sebagai cookie untuk masuk.
    id_sesi           CHAR(64)     NOT NULL,
    id_pengguna       INTEGER      NOT NULL,
    dibuat_pada       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    kedaluwarsa_pada  TIMESTAMPTZ  NOT NULL,        -- diisi aplikasi: waktu login + 8 jam
    CONSTRAINT pk_sesi             PRIMARY KEY (id_sesi),
    CONSTRAINT ck_sesi_kedaluwarsa CHECK (kedaluwarsa_pada > dibuat_pada),
    -- CASCADE: sesi tidak punya arti tanpa akunnya, jadi ikut terhapus bersama akun itu.
    CONSTRAINT fk_sesi_pengguna    FOREIGN KEY (id_pengguna)
        REFERENCES pengguna (id_pengguna) ON DELETE CASCADE
);

-- [AI] prompt: "Buat skrip db/sql/06_sesi.sql untuk tabel sesi yang menyimpan hash token, tambahkan sesi ke 00_reset.sql dan definisi Drizzle-nya, lalu pasang bcryptjs."
--   Tugas 8 · Willy
-- PostgreSQL tidak membuat index otomatis untuk foreign key. Index ini dipakai saat semua sesi milik satu
-- akun dihapus (misalnya akun dinonaktifkan atau password-nya diganti).
CREATE INDEX IF NOT EXISTS idx_sesi_id_pengguna ON sesi (id_pengguna);
