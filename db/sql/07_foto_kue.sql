-- #####################################################################
-- 07_foto_kue.sql — Kolom metadata foto pada tabel kue (B.4 unggah berkas)
-- Pemilik modul : Muhammad Jiyad Al Islamy Putra Liony (NIM 23083000162)
-- Modul         : Katalog & Pemesanan
-- Branch        : feature/jiyad-katalog-pesanan
-- Proyek        : SI Pemesanan Pre-Order Kue & Manajemen Inventori Yourfoodoo
-- Kelompok 4 (7A1) — MK54 Project SI Terapan 2026/2027 — Tugas 8
-- Urutan jalan  : setelah 03_katalog_pesanan.sql; aman dijalankan ulang
-- #####################################################################

SET client_encoding = 'UTF8';
SET timezone = 'Asia/Jakarta';

-- =====================================================================
-- Perubahan tabel kue : metadata foto lokal (storage/unggahan/kue/)
-- Pemilik             : Muhammad Jiyad Al Islamy Putra Liony (NIM 23083000162)
-- Branch              : feature/jiyad-katalog-pesanan
-- =====================================================================
-- [AI] prompt: "Buat skrip db/sql/07_foto_kue.sql yang menambah kolom tipe, ukuran, dan waktu unggah foto pada tabel kue, perbarui skema Drizzle kue, dan siapkan folder storage/unggahan/kue yang diabaikan git."
--   Tugas 8 · Jiyad
ALTER TABLE kue
    ADD COLUMN IF NOT EXISTS foto_tipe          VARCHAR(50),
    ADD COLUMN IF NOT EXISTS foto_ukuran        INTEGER,
    ADD COLUMN IF NOT EXISTS foto_diunggah_pada TIMESTAMPTZ;

-- [AI] prompt: "Buat skrip db/sql/07_foto_kue.sql yang menambah kolom tipe, ukuran, dan waktu unggah foto pada tabel kue, perbarui skema Drizzle kue, dan siapkan folder storage/unggahan/kue yang diabaikan git."
--   Tugas 8 · Jiyad
-- Data awal 03_katalog_pesanan.sql mengisi kolom foto dengan teks placeholder lama tanpa file lokal
-- dan tanpa metadata. Kosongkan baris yang metadatanya belum lengkap agar ck_kue_foto_lengkap valid.
UPDATE kue
SET foto = NULL
WHERE foto IS NOT NULL
  AND (foto_tipe IS NULL OR foto_ukuran IS NULL OR foto_diunggah_pada IS NULL);

-- [AI] prompt: "Buat skrip db/sql/07_foto_kue.sql yang menambah kolom tipe, ukuran, dan waktu unggah foto pada tabel kue, perbarui skema Drizzle kue, dan siapkan folder storage/unggahan/kue yang diabaikan git."
--   Tugas 8 · Jiyad
-- PostgreSQL tidak mendukung ADD CONSTRAINT IF NOT EXISTS; cek pg_constraint agar skrip aman dijalankan ulang.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'ck_kue_foto_ukuran'
          AND conrelid = 'kue'::regclass
    ) THEN
        ALTER TABLE kue
            ADD CONSTRAINT ck_kue_foto_ukuran
            CHECK (foto_ukuran IS NULL OR (foto_ukuran >= 1 AND foto_ukuran <= 2097152));
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'ck_kue_foto_lengkap'
          AND conrelid = 'kue'::regclass
    ) THEN
        ALTER TABLE kue
            ADD CONSTRAINT ck_kue_foto_lengkap
            CHECK (
                (foto IS NULL AND foto_tipe IS NULL AND foto_ukuran IS NULL AND foto_diunggah_pada IS NULL)
                OR
                (foto IS NOT NULL AND foto_tipe IS NOT NULL AND foto_ukuran IS NOT NULL AND foto_diunggah_pada IS NOT NULL)
            );
    END IF;
END $$;
