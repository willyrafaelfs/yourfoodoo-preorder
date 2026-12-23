# Hasil uji Tugas 10 — Willy (Akun, Keuangan & Laporan, hak akses, alur utama)

[AI] prompt: "Jalankan kasus uji TC-29 sampai TC-37, TC-41, TC-42, dan TC-44 pada aplikasi yang berjalan, potret buktinya, lalu tulis hasilnya ke docs/uji/tugas10-hasil-willy.md dalam tabel ID, Actual, Status, dan Bukti."
Tugas 10 · Willy

Dijalankan 21 sampai 22 Des 2026 pada `http://localhost:3000` (lingkungan di `tugas10-rencana-uji.md`). Actual disalin dari lembar Kasus Uji; bukti di `Tugas\10\bukti\`.

## Kasus uji milik Willy

| ID | Actual | Status | Bukti |
| --- | --- | --- | --- |
| TC-29 | Masuk ke /admin. Menu admin tampil: Ringkasan, Pesanan & Pembayaran, Katalog, Inventori, Keuangan & Akun (Pengeluaran, Laporan penjualan, Laba bersih, Akun staf). | PASS | bukti/TC-29.png |
| TC-30 | (a) password salah dan (b) email tidak terdaftar: keduanya tetap di /masuk dengan pesan sama "Email atau password salah". | PASS | bukti/TC-30-a.png, bukti/TC-30-b.png |
| TC-31 | Ditolak. Pesan di kolom Password: "Password minimal 8 karakter." Tidak ada akun dibuat. | PASS | bukti/TC-31.png |
| TC-32 | Ditolak. Pesan: "Periksa kembali isian yang ditandai." dan di kolom Email: "Email sudah dipakai akun lain." | PASS | bukti/TC-32.png |
| TC-33 | Ditolak. Pesan di kolom Nominal: "Nominal harus Rp1 sampai Rp100.000.000." Tidak ada data tersimpan. | PASS | bukti/TC-33.png |
| TC-34 | Ditolak. Pesan di kolom nomor WhatsApp: "Nomor WhatsApp 10 sampai 15 digit." Nomor lama pelanggan tidak berubah. | PASS | bukti/TC-34.png |
| TC-35 | Ditolak. URL menjadi ?awal=2026-01-01&akhir=2027-01-02 dengan pesan "Rentang paling panjang 366 hari." | PASS | bukti/TC-35.png |
| TC-36 | Halaman: pembayaran diterima Rp1.278.000; belanja bahan Rp1.155.200; pengeluaran operasional Rp493.500; laba bersih -Rp370.700. Query pgAdmin: 1278000.00 \| 1155200.00 \| 493500.00 \| -370700.00. Keempat angka sama. | PASS | bukti/TC-36-a.png, bukti/TC-36-b.png |
| TC-37 | Tidak masuk, tetap di /masuk. Browser menahan form dengan tooltip bawaan "Please include an '@' in the email address. '' OR '1'='1' is missing an '@'." Tidak ada galat teknis. (Jalur server tidak diuji.) | PASS | bukti/TC-37.png |
| TC-41 | Dialihkan ke /masuk?lanjut=%2Fadmin%2Fstaf. | PASS | bukti/TC-41.png |
| TC-42 | (a) staf dapur buka /admin/staf dan (b) pelanggan buka /admin: keduanya dialihkan ke /tidak-berhak. | PASS | bukti/TC-42-a.png, bukti/TC-42-b.png |
| TC-44 | (a) /api/pesanan/YF-2612-001/tagihan dan (b) /api/laporan/laba-bersih.csv?bulan=2026-10: keduanya status 401, application/json, isi {"galat":"Silakan masuk terlebih dahulu."}. | PASS | bukti/TC-44-a.png, bukti/TC-44-b.png |
| TC-45 | Pesanan YF-261221-007 (Chocoholic x2, dikirim 23 Des 2026, DP Rp13.000): DP diverifikasi → status Terkonfirmasi; staf mulai produksi dan tandai siap; admin isi ongkir Rp15.000 (total Rp41.000); pelunasan Rp28.000 diverifikasi; Tandai selesai berhasil, status Selesai dan Lunas. Stok turun sesuai resep x2: Butter 0,02 kg; Dark chocolate chip 0,02 kg; Bubuk kakao 0,008 kg; Gula pasir 0,008 kg; Gula palem 0,008 kg; Telur 0,4 butir; Plastik kemasan 2 pcs (tepung tidak dibandingkan: stok sebelum tidak terbaca). Laporan penjualan 23 Des 2026: 1 pesanan, 2 kue, Rp26.000, ongkir terpisah Rp15.000. | PASS | bukti/TC-45-a_checkout.png sampai TC-45-i_laporan.png |

## Kasus modul lain yang dijalankan Willy atas permintaan (tercatat Penguji = Willy bila di lembar)

| ID | Actual | Status | Bukti |
| --- | --- | --- | --- |
| TC-40 | Dijalankan Willy (bukan Jiyad). Pesanan YF-261222-005 (Blureo x1, ambil sendiri, 24 Des 2026) dengan catatan <script>alert(1)</script>. Di /pesanan/YF-261222-005 dan /admin/pesanan/YF-261222-005 teks skrip tampil apa adanya sebagai teks. Tidak ada dialog alert (pemantau dialog kosong). | PASS | bukti/TC-40-a_checkout.png, bukti/TC-40-b_pelanggan.png, bukti/TC-40-c_admin.png |
| TC-43 | Dijalankan Willy (bukan Jiyad). Berkas teks bukan-gambar.jpg diunggah di /admin/kue/5/ubah: ditolak dengan pesan "Berkas bukan gambar JPG, PNG, atau WEBP." Tetap di halaman ubah. Isi storage/unggahan/kue sebelum dan sesudah sama (3 entri), tidak ada berkas baru. | PASS | bukti/TC-43.png |

Catatan: TC-39 dijalankan Adelio. Hasilnya ada di lembar Kasus Uji.
Hasil TC-36 dibandingkan dengan query pgAdmin yang dijalankan Willy; tangkapan layarnya `TC-36-b.png`.
