# Catatan uji Tugas 9 — Jiyad (katalog-pesanan)

Alur: katalog (W-01) → keranjang → checkout (W-04) → pesanan saya (W-06).
Kolom **Hasil aktual** dan **Lulus?** sengaja dikosongkan; isi sendiri saat menjalankan uji.

Persiapan: `npm run dev`, basis data dari `db/sql` 01–04, 06, 07. Masuk sebagai pelanggan dengan profil lengkap
(mis. Nadia Putri Ramadhani). Jangan menguji di basis data yang berisi data asli.

Tanggal pada contoh dihitung dari hari ini: **H-2 = hari ini + 2 hari**.

## A. Fungsi `isiOngkirPesanan` (Langkah 1)

| No | Skenario | Langkah | Hasil yang diharapkan | Hasil aktual | Lulus? |
| --- | --- | --- | --- | --- | --- |
| A1 | Ongkir pesanan dikirim DP | Dalam transaksi + rollback, panggil `isiOngkirPesanan(tx, id, '25000')` pada pesanan kirim, DP, terkonfirmasi | `ongkir` = 25000, `total` = subtotal + 25000 | | |
| A2 | Pesanan ambil sendiri | Panggil pada pesanan metode `ambil` | Ditolak `ONGKIR_TIDAK_SAH`: ongkir hanya untuk pesanan dikirim | | |
| A3 | Pesanan sudah lunas | Panggil pada pesanan kirim berstatus pembayaran `lunas` | Ditolak `ONGKIR_TIDAK_SAH` | | |
| A4 | Ongkir di luar batas | Panggil dengan `'500001'`, `'12,5'`, `''` | Ketiganya ditolak `ONGKIR_TIDAK_SAH` | | |

## B. Katalog dan keranjang (Langkah 2)

| No | Skenario | Langkah | Hasil yang diharapkan | Hasil aktual | Lulus? |
| --- | --- | --- | --- | --- | --- |
| B1 | Katalog tanpa login | Buka `/` tanpa masuk | Kue aktif tampil lengkap dengan harga dan berat | | |
| B2 | Kue nonaktif | Nonaktifkan satu kue di `/admin/kue`, muat ulang `/` | Kue itu tidak tampil | | |
| B3 | Keranjang bertahan | Tambah 3 item, muat ulang halaman | Jumlah dan perkiraan harga tetap | | |
| B4 | Batas 50 per rasa | Tambah satu rasa sampai 50 | Tombol + nonaktif di 50 | | |
| B5 | Data keranjang rusak | Isi `localStorage.yf_keranjang` dengan teks bukan JSON | Keranjang tampil kosong, halaman tidak error | | |

## C. Checkout (Langkah 3)

| No | Skenario | Langkah | Hasil yang diharapkan | Hasil aktual | Lulus? |
| --- | --- | --- | --- | --- | --- |
| C1 | Pesan normal | Keranjang 2 rasa, ambil sendiri, tanggal ≥ H-2, DP, klik Pesan sekarang | Pindah ke `/pesanan/<kode>`; keranjang kosong; baris `pesanan` berstatus `menunggu_pembayaran`, `ongkir` NULL, `batas_bayar` = waktu pesan + 24 jam; `detail_pesanan` sesuai keranjang | | |
| C2 | Tanggal H-1 ditolak | Paksa nilai tanggal besok lewat DevTools lalu kirim | Galat "Pemesanan paling lambat H-2: tanggal paling cepat …"; tidak ada baris baru di `pesanan` | | |
| C3 | Kuota penuh | Set kapasitas tanggal = jumlah pesanan aktif, coba pesan tanggal itu | Tanggal tampil "Penuh" dan nonaktif; bila dipaksa: "Kuota tanggal … sudah penuh, pilih tanggal lain" | | |
| C4 | Kuota ditutup | Admin set kapasitas tanggal = 0 | Tanggal tampil "Tutup"; bila dipaksa: pesan "sedang ditutup" | | |
| C5 | Kirim + lunas ditolak | Pilih Dikirim, paksa skema `lunas` lewat DevTools | Galat "Pesanan yang dikirim wajib memakai DP 50%"; tidak ada baris baru | | |
| C6 | Alamat kirim pendek | Dikirim dengan alamat kurang dari 10 karakter | Galat "Alamat kirim harus 10 sampai 500 karakter" | | |
| C7 | Dua pelanggan berebut slot terakhir | Kapasitas tanggal = 1 (kosong); dua browser/akun mengirim pesanan tanggal itu bersamaan | Tepat satu pesanan tersimpan; yang lain mendapat "Kuota … sudah penuh" | | |
| C8 | Harga diubah di keranjang | Tambahkan `harga: 1` pada item `localStorage.yf_keranjang`, lalu pesan | `harga_satuan` di `detail_pesanan` tetap harga dari tabel `kue` | | |
| C9 | Tanpa login / bukan pelanggan | Buka `/checkout` tanpa masuk, lalu sebagai admin | Ke `/masuk?lanjut=/checkout`, lalu ke `/tidak-berhak` | | |
| C10 | Profil belum lengkap | Kosongkan `no_hp` atau `alamat` pelanggan, buka `/checkout` | Diarahkan ke `/profil?lanjut=/checkout` | | |

## D. Pesanan saya (Langkah 4)

| No | Skenario | Langkah | Hasil yang diharapkan | Hasil aktual | Lulus? |
| --- | --- | --- | --- | --- | --- |
| D1 | Daftar milik sendiri | Masuk sebagai pelanggan A, buka `/pesanan` | Hanya pesanan pelanggan A; jumlahnya sama dengan `SELECT count(*) FROM pesanan WHERE id_pelanggan = <A>` | | |
| D2 | Akses pesanan milik orang lain | Masuk sebagai pelanggan B, bandingkan daftar dengan pelanggan A | Kode pesanan A tidak muncul di daftar B | | |
| D3 | Kedaluwarsa | Pesanan `menunggu_pembayaran` dengan `batas_bayar` lampau | Berlabel "Kedaluwarsa", tanpa sisa waktu | | |
| D4 | Sisa waktu bayar | Pesanan `menunggu_pembayaran` dengan `batas_bayar` di depan | "Bayar sebelum … (sisa X jam Y menit)" | | |
| D5 | Belum ada pesanan | Pelanggan tanpa pesanan | Pesan kosong dan tombol ke katalog | | |
| D6 | Tanpa login / bukan pelanggan | Buka `/pesanan` tanpa masuk, lalu sebagai admin | Ke `/masuk?lanjut=/pesanan`, lalu ke `/tidak-berhak` | | |

Catatan: halaman detail `/pesanan/<kode>` milik Adelio. Akses detail milik orang lain diuji di `docs/uji` Adelio.
