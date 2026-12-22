<!-- [AI] prompt: "Uji ulang BUG-31 di basis data uji, potret keadaan sesudah perbaikan, lalu tulis catatan bug dan daftar uji regresinya di docs/uji/tugas10-willy-bug31.md." -->
<!--   Tugas 10 · Willy · BUG-31 -->

# BUG-31: stok kritis di dashboard tidak sama dengan halaman bahan baku

**Cara menemukan:** uji ulang peringatan stok (Tugas 11), membandingkan `/admin/bahan` dengan `/admin` di `yourfoodoo_uji`.

**Reproduksi:** (1) isi stok Telur ayam 63 dan Gula pasir 5,08; (2) buka `/admin/bahan`: 4 bahan "Di bawah
minimum"; (3) buka `/admin`: hanya 2 (biskuit dan butter).

**Penyebab:** `queries-dashboard.ts` baris 135–138 (`syaratStokKritis`, sebelum perbaikan) membandingkan stok
gudang dengan minimum, sedangkan `inventori-pembelian/queries.ts` baris 91 (`perluPeringatan`) membandingkan
stok tersedia (stok dikurangi kebutuhan pesanan terkonfirmasi).

**Perbaikan:** `ambilBahanStokKritis` memakai `ambilStokDanSaranBahan()` yang juga dipakai halaman bahan;
dashboard menampilkan kolom Tersedia.

**Hasil uji** (22 Des 2026, `npm start`, Edge; `tsc`, lint, dan build lolos):

| Pemeriksaan | Hasil |
| --- | --- |
| Biskuit, butter, gula pasir, telur muncul di kedua halaman; kartu 4 = 4 ditandai | PASS |
| Telur dinonaktifkan: hilang dari dashboard; kartu 3 = 3 ditandai | PASS |
| 6 bahan ditandai: kartu 6, daftar 5 teratas; bahan berminimum 0 di urutan pertama, tanpa galat | PASS |

**Regresi** (22 Des 2026, `dev` `414bef5` setelah merge PR #44, basis data `yourfoodoo_uji_regresi`):

| Kasus | Hasil | Status |
| --- | --- | --- |
| TC-29 login admin | Login oleh Willy; masuk ke `/admin`, menu admin lengkap (`REG-BUG31-TC-29.png`) | PASS |
| TC-45 alur utama | YF-261222-001 sampai Selesai dan Lunas; stok 8 bahan turun sesuai resep ×2 (skrip otomatis, sesi dimasukkan ke basis data uji) | PASS |
