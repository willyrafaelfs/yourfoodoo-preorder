# Bug log Tugas 10 — Willy (Akun, Keuangan & Laporan)

Kasus uji milik Willy (TC-29 sampai TC-37, TC-41, TC-42, TC-44) semuanya PASS; tidak ada bug dari kasus uji.
Bug di bawah berasal dari uji eksplorasi dan pemeriksaan ulang temuan Tugas 9.

## BUG-30

| Kolom | Isi |
| --- | --- |
| Deskripsi | Berkas CSV laporan (penjualan dan laba bersih) yang dibuka dengan klik dua kali di Excel berpengaturan wilayah en-US masuk ke satu kolom, karena CSV memakai pemisah `;`. Tombol "Unduh CSV" dan README tidak menjelaskan cara membukanya. |
| Langkah reproduksi | 1. Masuk sebagai admin. 2. Buka `/admin/laporan/laba-bersih?bulan=2026-10`, klik "Unduh CSV". 3. Pada laptop dengan pemisah daftar Windows `,` (en-US), klik dua kali berkas yang terunduh. 4. Seluruh isi tampil di kolom A; angka tidak terpisah per kolom. |
| Tingkat | Minor (tampilan dan kenyamanan; datanya benar dan bisa dibuka lewat Data → From Text/CSV) |
| Penanggung jawab | Willy |
| Status | Fixed (21 Des 2026, commit `7902e5e`, PR #41, di-review Gerry; regresi PASS di `4be0312`) |
| Modul | Akun, Keuangan & Laporan |
| Ditemukan dari | Pemeriksaan ulang temuan Tugas 9 (D.3) dan uji eksplorasi Tugas 10 |
| Penyebab | `src/modul/akun-laporan/csv.ts`, fungsi `buatResponsCsv`: baris digabung dengan `;`. Tidak ada petunjuk di `komponen/tombol-unduh-csv.tsx` maupun `README.md`. |
| Bukti sebelum | `Tugas\9\bukti\temuan\D-3_excel-en-US-kolom-tidak-terpisah.png` |
| Rencana perbaikan | Tambahkan petunjuk singkat di dekat tombol Unduh CSV dan bagian di README. Baris `sep=;` sengaja tidak dipakai karena akan tampil sebagai baris data di Google Sheets dan parser lain. |

## Bukan bug (diperiksa)
- Parameter URL aneh (`bulan=abc`, `2026-13`, `0000-01`, `halaman=-1`, id tidak valid, rentang terbalik): tidak ada error 500 atau pesan teknis; id salah menghasilkan 404, filter salah menghasilkan pesan format.

## Kandidat lain (belum dicatat)
- Halaman 404 bertuliskan "masih dibangun oleh anggota tim" untuk id yang tidak ada. File ada di luar modul Willy (milik bersama), perlu izin dan kesepakatan tim sebelum dicatat.

## Urutan perbaikan
1. BUG-30 (Minor, murah).
