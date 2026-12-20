<!-- [AI] prompt: "Jalankan lint dan build, perbaiki galat di modul ini, buat template tabel kasus uji kosong di docs/uji/tugas7-willy.md, dan tulis ringkasan alur kode modul untuk latihan penjelasan lisan." -->

# Kasus uji Tugas 7: Pengeluaran Operasional (W-16)

| Keterangan | Isi |
| --- | --- |
| Modul | `akun-laporan` |
| Rute | `/admin/pengeluaran`, `/admin/pengeluaran/baru`, `/admin/pengeluaran/[id]/ubah` |
| Penanggung jawab | Willy Rafael F. Silalahi |
| Tanggal uji | 16 Desember 2026|
| Lingkungan | `npm run dev`, basis data `yourfoodoo_dev` (data awal Tugas 6) |

Status: **Lulus** / **Gagal** / **Belum diuji**. Untuk kasus yang gagal, tulis yang terjadi di kolom Actual.

**Cara pakai:**

1. Jalankan kasus berurutan dari atas. Kasus Ubah dan Hapus memakai data yang dibuat di kasus Catat, dan kasus terakhir membersihkan data uji.
2. "Cek DB" berarti menjalankan query di pgAdmin:
   ```sql
   SELECT * FROM pengeluaran_operasional ORDER BY id_pengeluaran DESC;
   ```
3. "Hari ini" mengikuti tanggal WIB saat pengujian.
4. Sebelum mulai, catat `id_pengeluaran` terbesar yang sudah ada. Baris dengan id lebih besar dari itu adalah data uji.

## A. Daftar dan filter (`/admin/pengeluaran`)

| ID | Skenario | Langkah | Input | Expected | Actual | Status | Penguji |
| --- | --- | --- | --- | --- | --- | --- | --- |
| W16-01 | Daftar bulan berisi data | 1) Buka `/admin/pengeluaran`<br>2) Pilih bulan, kategori "Semua kategori"<br>3) Klik Tampilkan | Bulan: Oktober 2026 | Tampil 6 baris, urut dari tanggal terbaru (27 Okt 2026 paling atas). Baris total: "Total Oktober 2026 (6 transaksi) Rp493.500". Total sama dengan hasil `SELECT SUM(nominal) FROM pengeluaran_operasional WHERE tanggal BETWEEN '2026-10-01' AND '2026-10-31';` | Sesuai | Lulus | Willy |
| W16-02 | Filter kategori | Seperti W16-01, kategori diganti | Bulan: Oktober 2026<br>Kategori: Utilitas | Tampil 3 baris, semuanya ber-badge "Utilitas". Total Rp433.500 (3 transaksi). Pilihan bulan dan kategori tetap terpasang setelah Tampilkan | Sesuai | Lulus | Willy |
| W16-03 | Bulan tanpa data | Seperti W16-01 | Bulan: Januari 2026 | Tabel berisi "Belum ada data.". Baris total: "Total Januari 2026 (0 transaksi) Rp0". Tidak ada galat | Sesuai | Lulus | Willy |
| W16-04 | Tanda kutip di URL (edge case: tanda kutip) | Ketik URL langsung di address bar | `/admin/pengeluaran?bulan=2026-10&kategori=utilitas'--` | Halaman tetap tampil tanpa galat. Kategori kembali ke "Semua kategori" (6 baris Oktober). Tidak ada galat SQL | Sesuai | Lulus | Willy |

## B. Catat pengeluaran (`/admin/pengeluaran/baru`)

| ID | Skenario | Langkah | Input | Expected | Actual | Status | Penguji |
| --- | --- | --- | --- | --- | --- | --- | --- |
| W16-05 | Catat data valid | 1) Di daftar, klik "Catat pengeluaran"<br>2) Isi form<br>3) Klik "Simpan pengeluaran" | Tanggal: hari ini<br>Kategori: Utilitas<br>Deskripsi: `Isi ulang gas 3 kg`<br>Nominal: `22000` | Kembali ke daftar bulan ini dengan pesan "Data berhasil ditambahkan.". Baris baru tampil dengan Rp22.000, dicatat oleh Tian Sakara, dan total naik Rp22.000. Cek DB: baris baru ada, `nominal` 22000.00, `dicatat_oleh` = 1 | Sesuai | Lulus | Willy |
| W16-06 | Semua kolom kosong (edge case: kosong) | 1) Kosongkan tanggal<br>2) Klik Simpan | Semua kolom kosong | Browser menahan form dengan pesan bawaan ("isi kolom ini") pada kolom pertama yang kosong. Tidak pindah halaman. Cek DB: tidak ada baris baru | Sesuai | Lulus | Willy |
| W16-07 | Deskripsi hanya spasi (edge case: spasi saja) | Isi form lalu Simpan | Deskripsi: `"     "` (5 spasi)<br>Kolom lain valid | Pesan "Deskripsi minimal 3 karakter." di bawah kolom Deskripsi. Isian lain tetap terisi. Cek DB: tidak ada baris baru | Sesuai | Lulus | Willy |
| W16-08 | Deskripsi sangat panjang (edge case: teks panjang) | Tempel 300 karakter ke kolom Deskripsi lalu Simpan | Deskripsi: 300 huruf `a`<br>Kolom lain valid | Kolom hanya menerima 255 karakter (sisanya terpotong). Data tersimpan dengan deskripsi 255 karakter | Sesuai | Lulus | Willy |
| W16-09 | Deskripsi dengan tanda kutip (edge case: tanda kutip) | Isi form lalu Simpan | Deskripsi: `Bensin ambil "PO-2612-001" ke Toko O'Neil`<br>Kategori: Transportasi<br>Nominal: `30000` | Tersimpan. Deskripsi tampil persis sama di daftar (kedua tanda kutip utuh). Cek DB: isi `deskripsi` persis sama | Sesuai | Lulus | Willy |
| W16-10 | Nominal negatif (edge case: angka negatif) | Isi form lalu Simpan | Nominal: `-5000`<br>Kolom lain valid | Pesan "Nominal hanya angka bulat tanpa titik atau koma, misalnya 22000.". Tidak tersimpan | Sesuai | Lulus | Willy |
| W16-11 | Data duplikat (edge case: data duplikat) | Catat data yang persis sama dengan W16-05 sekali lagi | Sama persis dengan W16-05 | Tersimpan sebagai baris kedua, dan total naik Rp22.000 lagi. Sesuai aturan bisnis: dua biaya sama di hari yang sama itu wajar (misalnya dua kali kurir), jadi tidak ada aturan unik | Sesuai | Lulus | Willy |

## C. Ubah pengeluaran (`/admin/pengeluaran/[id]/ubah`)

| ID | Skenario | Langkah | Input | Expected | Actual | Status | Penguji |
| --- | --- | --- | --- | --- | --- | --- | --- |
| W16-12 | Ubah nominal dan kategori | 1) Klik "Ubah" pada baris W16-05<br>2) Periksa isian awal form<br>3) Ganti isian lalu klik "Simpan perubahan" | Kategori: Transportasi<br>Nominal: `25000` | Form awal terisi sesuai data (nominal `22000`, tanpa `.00`). Setelah simpan, kembali ke daftar dengan pesan "Data berhasil diubah.". Baris berubah menjadi Transportasi Rp25.000 dan total menyesuaikan. Cek DB: kategori dan nominal berubah, `dicatat_oleh` dan `created_at` tetap | Sesuai | Lulus | Willy |
| W16-13 | Id tidak ada | Ketik URL langsung | `/admin/pengeluaran/99999/ubah` | Halaman tidak ditemukan ("Halaman ini belum tersedia"), bukan halaman galat | Sesuai | Lulus | Willy |

## D. Hapus pengeluaran

| ID | Skenario | Langkah | Input | Expected | Actual | Status | Penguji |
| --- | --- | --- | --- | --- | --- | --- | --- |
| W16-14 | Hapus dengan konfirmasi | 1) Klik "Hapus" pada baris W16-09<br>2) Di dialog klik "Hapus" | (tanpa input) | Dialog berjudul `Hapus pengeluaran "<deskripsi>" (Rp…)?` muncul. Setelah dikonfirmasi muncul toast "Pengeluaran berhasil dihapus.". Baris hilang dan total berkurang Rp30.000, tanpa memuat ulang halaman. Cek DB: baris sudah tidak ada | Sesuai | Lulus | Willy |
| W16-15 | Bersihkan data uji | Hapus semua baris data uji yang tersisa (dari W16-05, W16-08, dan W16-11) | (tanpa input) | Cek DB: tidak ada lagi baris dengan id lebih besar dari id terbesar yang dicatat sebelum pengujian | Sesuai | Lulus | Willy |

## Pengingat checklist edge case (Panduan Pertemuan 9)

- [x] Isian kosong (W16-06)
- [x] Spasi saja (W16-07)
- [x] Teks sangat panjang (W16-08)
- [x] Tanda kutip `'` dan `"` (W16-04, W16-09)
- [x] Angka negatif (W16-10)
- [x] Data duplikat (W16-11)
