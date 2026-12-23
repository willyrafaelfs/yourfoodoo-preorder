# Rencana uji Tugas 10 — Kelompok 4 (7A1), Yourfoodoo Pre-Order

[AI] prompt: "Susun rencana uji Tugas 10 sepanjang satu sampai dua halaman di docs/uji/tugas10-rencana-uji.md berisi tujuan dan ruang lingkup, fitur yang diuji dan tidak diuji beserta alasannya, pendekatan black-box, kegunaan, dan keamanan dasar, lingkungan uji yang benar-benar dipakai, kriteria lulus, serta jadwal dan penguji."
Tugas 10 · Willy

## 1. Tujuan dan ruang lingkup

Memastikan aplikasi Yourfoodoo (versi `v0.9`) berjalan sesuai aturan bisnis, menemukan bug yang bisa diulang, memperbaikinya lewat pull request
yang di-review anggota lain, lalu membuktikan perbaikannya dengan uji regresi. Ruang lingkup: keempat modul (Katalog & Pemesanan, Pembayaran
& Produksi, Inventori & Pembelian, Akun, Keuangan & Laporan), alur utama dari checkout sampai laporan, hak akses tiga peran, unggah foto,
endpoint JSON, serta laporan dan ekspor CSV. Kasus uji ada di lembar "Kasus Uji" (TC-01 sampai TC-45).

## 2. Fitur yang diuji dan tidak diuji

| Fitur | Diuji? | Alasan |
| --- | --- | --- |
| Supplier, bahan baku, PO, penerimaan PO, belanja eceran | Ya | Modul Inventori & Pembelian, diuji Gerry (TC-01–11) |
| Katalog, kuota, checkout, catatan pesanan, unggah foto | Ya | Modul Katalog & Pemesanan, diuji Jiyad (TC-12–20, 40, 43) |
| Verifikasi pembayaran, produksi dapur, stok, cek tagihan, filter pesanan | Ya | Modul Pembayaran & Produksi, diuji Adelio (TC-21–28, 38, 39) |
| Login, akun staf, profil, pengeluaran, laporan, CSV, hak akses, endpoint JSON | Ya | Modul Akun, Keuangan & Laporan, diuji Willy (TC-29–37, 41, 42, 44) |
| Alur utama end-to-end | Ya | Alur yang dipakai toko setiap hari, diuji Willy (TC-45) |
| Sisi server Google OAuth | Tidak | Dikelola Google; yang diuji hanya sesi di aplikasi |
| Pengiriman WhatsApp sungguhan dan transfer bank | Tidak | Di luar sistem; tombol hanya membuka `wa.me`, tab ditutup tanpa mengirim |
| Uji beban dan performa | Tidak | Di luar cakupan mata kuliah |
| Browser selain yang tercantum di bagian 4 | Tidak | Keterbatasan waktu dan perangkat |

## 3. Pendekatan

- **Black-box:** setiap kasus memberi input lewat antarmuka atau URL, lalu membandingkan yang tampil dengan Expected. Actual ditulis dari yang
  benar-benar tampil, termasuk teks pesan persis.
- **Nilai batas dan negatif:** panjang isian, rentang angka, tanggal, format, duplikat (20 batas, 12 negatif).
- **Keamanan dasar:** SQL injection di form login, skrip di isian teks, halaman admin tanpa login atau dengan peran salah, endpoint JSON tanpa
  sesi (9 kasus). Sistem tidak punya kolom pencarian teks bebas, sehingga uji SQL injection "kolom pencarian" memakai kolom kode pesanan di Cek
  tagihan (TC-38) dan parameter filter `/admin/pesanan` (TC-39).
- **Kegunaan:** satu pemilik toko dan empat pelanggan mengerjakan daftar tugas, lalu mengisi kuesioner SUS (`tugas10-uji-kegunaan.md`).
- **Regresi:** setelah perbaikan di-merge ke `dev`, kasus terkait ditambah TC-29 (login) dan TC-45 (alur utama) diulang.
- Bukti berupa tangkapan layar (Playwright, `id-ID`, `Asia/Jakarta`; bilah alamat ditempel di luar browser) dan tidak mengubah data lewat SQL.

## 4. Lingkungan uji (dibaca dari mesin Willy, 21 Des 2026)

| Komponen | Versi |
| --- | --- |
| Sistem operasi | Windows 11, build 10.0.26300 (26H2) |
| Browser manual | Microsoft Edge 159.0.4402.72 |
| Browser otomatis | Chromium 161.0.8219.4 (Playwright 1.66.1) |
| Node.js / npm | v26.15.0 / 11.19.1 |
| Aplikasi | Next.js 16.5.1, React 19.3.1, Drizzle ORM 0.45 |
| Basis data | PostgreSQL 18.6 (klien `psql`), basis data lokal `yourfoodoo_dev` |
| Alamat | `http://localhost:3000` (`npm run dev`) |

Laptop anggota lain (Gerry, Jiyad, Adelio) diisi masing-masing: [isi versi OS, browser, Node, dan PostgreSQL].

## 5. Kriteria lulus

- Sebuah fitur lulus bila semua kasus ujinya PASS.
- Sistem layak diserahkan bila: tidak ada bug Critical atau Major berstatus Open; TC-29 dan TC-45 PASS pada uji regresi terakhir; dan rata-rata
  skor SUS ≥ 68. Bila SUS di bawah 68, temuannya menjadi rekomendasi Tugas 11.
- Tingkat bug: Critical (data salah atau hilang, keamanan bocor, alur utama berhenti), Major (fitur gagal atau pesan teknis tampil, ada jalan
  lain), Minor (tampilan atau kenyamanan).

## 6. Jadwal dan penguji

Setiap anggota menguji dan memperbaiki modulnya sendiri. Willy menambah tugas PJM: rencana uji, review PR perbaikan anggota lain, uji kegunaan,
regresi akhir, README, dan rilis `v1.0-rc1`.

| Kegiatan | Penguji | Tanggal |
| --- | --- | --- |
| TC-01–11 (Inventori & Pembelian) | Gerry | [isi tanggal pelaksanaan Gerry] |
| TC-12–20, 40, 43 (Katalog & Pemesanan) | Jiyad | [isi tanggal pelaksanaan Jiyad] |
| TC-21–28, 38, 39 (Pembayaran & Produksi) | Adelio | [isi tanggal pelaksanaan Adelio] |
| TC-29–37, 41, 42, 44, 45 (Akun, Keuangan & Laporan, alur utama) | Willy | 21 Des 2026 |
| Uji eksplorasi dan bug log | Tiap anggota untuk modulnya | [isi] |
| Perbaikan dan review silang PR | Pemilik bug; reviewer anggota lain | [isi] |
| Uji kegunaan: P1 pemilik toko, P2–P5 pelanggan | Fasilitator dan pengguna nyata | [isi tanggal sesi] |
| Regresi akhir (TC-29, TC-45, dan kasus terkait bug) | Willy | [isi, setelah semua PR di-merge ke `dev`] |

Peran staf dapur tidak ikut uji kegunaan karena staf tidak tersedia.
