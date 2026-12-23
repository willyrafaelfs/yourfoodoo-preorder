# Uji regresi Tugas 10 (Willy)

[AI] prompt: "Setelah semua perbaikan di-merge ke dev, jalankan ulang kasus uji terkait setiap bug yang diperbaiki ditambah TC-29 login dan TC-45 alur utama, potret buktinya, lalu tulis hasilnya ke docs/uji/tugas10-regresi.md dalam format lembar Regresi."
Tugas 10 · Willy

Commit yang diuji: `4be0312` (`dev` setelah merge PR #41, satu-satunya perbaikan). Tanggal: 22 Des 2026. Penguji: Willy.

| No | Bug yang diperbaiki | Kasus uji yang diulang | Hasil (yang tampil) | Status | Bukti |
| --- | --- | --- | --- | --- | --- |
| 1 | BUG-30 | Halaman laporan laba bersih dan penjualan, serta unduhan CSV | Petunjuk "Bila di Excel semua isi menumpuk di satu kolom, buka lewat Data → From Text/CSV dan pilih pemisah titik koma (;)." tampil di bawah tombol Unduh CSV di kedua halaman. CSV laba bersih Oktober 2026: status 200, berawalan BOM, pemisah `;`. Angka laporan tidak berubah | PASS | `REG-BUG-30-laba.png`, `REG-BUG-30-penjualan.png` |
| 2 | - (bukan bug; kasus wajib regresi) | TC-29 login admin | Masuk ke `/admin`; menu admin tampil lengkap | PASS | `REG-TC-29.png` |
| 3 | - (bukan bug; kasus wajib regresi) | TC-45 alur utama | Pesanan YF-261222-006 (Chocoholic ×2, dikirim 24 Des 2026, DP) sampai Selesai dan Lunas. Stok turun sesuai resep ×2 untuk delapan bahan (Butter 0,02; Dark chocolate chip 0,02; Bubuk kakao 0,008; Tepung terigu 0,03; Gula pasir 0,008; Gula palem 0,008; Telur 0,4; Plastik kemasan 2). Laporan penjualan 24 Des 2026: 1 pesanan, 2 kue, Rp26.000, ongkir Rp15.000 | PASS | `REG-TC-45-a_checkout.png` … `REG-TC-45-i_laporan.png` |

Catatan:
- Tidak ada kasus uji yang FAIL pada putaran pertama (45 dari 45 PASS), jadi kolom "Status akhir" lembar Kasus Uji tidak diisi.
- Gerry, Jiyad, dan Adelio tidak mencatat bug, sehingga tidak ada perbaikan lain yang diregresi. Pesanan uji regresi disimpan (pesanan selesai tidak bisa dihapus); tercatat di `bukti/catatan-data.md`.
