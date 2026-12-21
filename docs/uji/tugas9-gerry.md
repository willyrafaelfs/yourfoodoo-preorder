<!-- [AI] prompt: "Jalankan lint dan build, buat template kasus uji Tugas 9 di docs/uji/tugas9-gerry.md dengan kolom hasil aktual kosong, dan tulis ringkasan alur belanja eceran dan saran beli beserta tabel yang berubah untuk latihan penelusuran langsung." -->
<!--   Tugas 9 · Gerry -->

# Uji Tugas 9 · Gerry

Kolom **Hasil aktual**, **Status** (Lulus/Gagal), dan **Penguji** diisi Gerry dari pengujian yang benar-benar
dijalankan. Kasus yang menulis data sebaiknya diuji di basis data uji terpisah, bukan `yourfoodoo_dev`:

```powershell
createdb -U postgres yourfoodoo_uji
psql -U postgres -d yourfoodoo_uji -f db/siapkan-basis-data.sql
# jalankan aplikasi dengan DATABASE_URL ke yourfoodoo_uji, uji, lalu:
dropdb -U postgres yourfoodoo_uji
```

## 1. Ringkasan alur untuk penelusuran langsung

### 1.1 Belanja eceran (W-14)

Dipakai saat produksi ditahan karena stok kurang: admin membeli bahan di toko, mencatatnya, dan stok langsung bertambah.

| No | Yang dilakukan admin / sistem | Di mana (file → fungsi) |
| --- | --- | --- |
| 1 | Admin klik **Catat eceran** di daftar pembelian | `src/app/admin/pembelian/page.tsx` → tautan `/admin/pembelian/baru?jenis=eceran` |
| 2 | Halaman memeriksa peran, lalu memilih form eceran dan aksi `catatEceran` | `src/app/admin/pembelian/baru/page.tsx` → `wajibPeran('admin')`, `jenis === 'eceran'` |
| 3 | Admin mengisi toko, tanggal, ongkos (boleh kosong), dan baris bahan; total dihitung di browser | `komponen/form-pembelian.tsx` → `FormPembelian` dengan `jenis="eceran"` |
| 4 | Server memeriksa peran dan isian (format, tanggal tidak di masa depan, supplier dan bahan aktif di basis data) | `actions.ts` → `catatEceran` → `validasiFormEceranServer` (`skemaFormEceran` + `periksaSupplierDanBahanDiDb`) |
| 5 | Server menolak tanggal lebih dari 30 hari ke belakang | `actions.ts` → `tanggalPoBolehDipakai` |
| 6 | **Satu transaksi** dimulai; nomor EC-yymm-nnn dibuat dari bulan tanggal belanja | `simpanDenganNomorPo` → `db.transaction` → `nomor.ts` → `buatNomorPoBerikutnya(tx, tanggal, 'EC')` |
| 7 | Header pembelian disimpan: jenis eceran, status langsung diterima | `INSERT pembelian_bahan` |
| 8 | Untuk setiap bahan: detail disimpan dengan jumlah diterima = jumlah dibeli | `INSERT detail_pembelian` |
| 9 | Stok bahan ditambah dan riwayat dicatat (fungsi integrasi milik modul Adelio) | `src/modul/pembayaran-produksi/stok.ts` → `catatMutasiStok(tx, idBahan, qty, 'masuk_pembelian', …)` |
| 10 | Harga terakhir bahan diperbarui | `UPDATE bahan_baku SET harga_satuan_terakhir` |
| 11 | Bila satu langkah gagal, **semua** dibatalkan; pesan diterjemahkan tanpa detail teknis | `catch` → `terjemahkanGalatDb` |
| 12 | Halaman bahan, pembelian, dan stok dapur disegarkan, lalu admin dibawa ke detail EC | `revalidatePath(...)` → `redirect('/admin/pembelian/EC-…?pesan=ditambah')` |

### 1.2 Stok tersedia dan saran beli (W-12, AB-08, AB-09)

| No | Yang dilakukan admin / sistem | Di mana (file → fungsi) |
| --- | --- | --- |
| 1 | Admin membuka **Bahan baku** | `src/app/admin/bahan/page.tsx` → `wajibPeran('admin')` → `ambilStokDanSaranBahan()` |
| 2 | Subquery menjumlahkan kebutuhan per bahan dari pesanan **terkonfirmasi** (sudah dibayar, belum diproduksi) | `queries.ts` → `kebutuhanPesanan`: `pesanan ⨝ detail_pesanan ⨝ resep_kue`, `SUM(qty × takaran)`, `GROUP BY id_bahan` |
| 3 | PostgreSQL menghitung tersedia, peringatan, dan saran dengan NUMERIC (tanpa galat pembulatan) | `queries.ts` → kolom `tersedia`, `perluPeringatan`, `saranBeli` (`CEIL(...) × kelipatan`) |
| 4 | Tabel menampilkan Stok, Kebutuhan, Tersedia, Minimum, Saran beli; baris di bawah minimum diberi warna | `komponen/tabel-bahan.tsx` → `TabelBahan` |
| 5 | Bahan aktif dengan saran > 0 dikelompokkan per supplier langganan; bahan tanpa supplier masuk kelompok eceran | `komponen/saran-beli.tsx` → `kelompokkanSaranBeli`, `SaranBeli` |
| 6 | Admin klik **Buat PO dari saran** (atau **Catat belanja eceran** untuk kelompok tanpa supplier) | tautan `/admin/pembelian/baru?saran=<idSupplier>` atau `?jenis=eceran&saran=eceran` |
| 7 | Halaman form menghitung ulang saran dari basis data (bukan dari URL), hanya untuk supplier aktif | `src/app/admin/pembelian/baru/page.tsx` → `isianAwal` |
| 8 | Form terisi supplier, bahan, jumlah saran, dan harga terakhir; admin boleh mengubah semuanya | `FormPembelian` prop `isianAwal` |
| 9 | Simpan memakai alur PO Tugas 8; stok baru bertambah ketika PO diterima | `actions.ts` → `tambahPO`, lalu `terimaPO` |

Saran tidak disimpan di tabel mana pun: angkanya dihitung ulang setiap halaman dibuka, sehingga selalu
mengikuti stok dan pesanan terbaru.

### 1.3 Dokumen PO (W-22)

Detail PO → **Dokumen PO** → `src/app/admin/pembelian/[nomor]/cetak/page.tsx` (`wajibPeran('admin')`,
`ambilDetailPembelianByNomor`, hanya jenis `po`) → `komponen/dokumen-po.tsx`. **Cetak** memanggil
`window.print()` (`komponen/tombol-cetak.tsx`); CSS `@media print` di halaman itu menyembunyikan menu.
**Kirim lewat WhatsApp** dibuat oleh `dokumen-po.ts` → `buatTautanWaPo` (nomor 08… menjadi 628…; tombol
tidak muncul bila supplier tanpa nomor HP).

### 1.4 Tabel yang berubah

| Alur | Tabel | Perubahan |
| --- | --- | --- |
| Catat belanja eceran | `pembelian_bahan` | +1 baris: `nomor` EC-yymm-nnn, `jenis` eceran, `status` diterima, `cara_terima` NULL, `tanggal_diterima` = tanggal belanja, `ongkir_supplier` = ongkos, `total_biaya` = Σ(qty × harga) + ongkos |
| | `detail_pembelian` | +1 baris per bahan, `qty_diterima` = `qty_dipesan` |
| | `bahan_baku` | `stok_saat_ini` bertambah sebesar jumlah dibeli; `harga_satuan_terakhir` = harga belanja |
| | `riwayat_stok` | +1 baris per bahan: `jenis` masuk_pembelian, `jumlah`, `stok_sesudah`, `id_pembelian`, `dicatat_oleh` |
| Stok tersedia dan saran beli | — | Tidak ada; hanya membaca `bahan_baku`, `supplier`, `pesanan`, `detail_pesanan`, `resep_kue` |
| Buat PO dari saran | `pembelian_bahan`, `detail_pembelian` | +PO berstatus dipesan (alur Tugas 8); stok belum berubah |
| Dokumen PO | — | Tidak ada; hanya membaca `pembelian_bahan`, `detail_pembelian`, `bahan_baku`, `supplier`, `pengguna` |

Struktur tabel tidak diubah oleh Tugas 9.

### 1.5 Kueri pengamatan sebelum dan sesudah belanja eceran

Jalankan sebelum dan sesudah mencatat eceran (ganti nama bahan dan nomor EC sesuai uji):

```sql
SELECT id_bahan, nama_bahan, stok_saat_ini, harga_satuan_terakhir
FROM bahan_baku WHERE nama_bahan LIKE 'Biskuit%';

SELECT nomor, jenis, status, cara_terima, tanggal_diterima, ongkir_supplier, total_biaya
FROM pembelian_bahan ORDER BY id_pembelian DESC LIMIT 1;

SELECT d.id_bahan, d.qty_dipesan, d.qty_diterima, d.harga_satuan
FROM detail_pembelian d JOIN pembelian_bahan p ON p.id_pembelian = d.id_pembelian
WHERE p.nomor = 'EC-2612-001';

SELECT id_bahan, jenis, jumlah, stok_sesudah, id_pembelian
FROM riwayat_stok ORDER BY id_riwayat DESC LIMIT 3;
```

### 1.6 Pertanyaan latihan penelusuran

| Pertanyaan | Jawaban singkat |
| --- | --- |
| Mengapa eceran disimpan dalam satu transaksi? | Header, detail, stok, riwayat, dan harga harus berubah bersama. Bila satu gagal (misalnya stok melanggar constraint), semuanya batal sehingga stok tidak bertambah tanpa catatan pembelian. |
| Mengapa stok ditambah lewat `catatMutasiStok`, bukan `UPDATE` langsung? | `riwayat_stok` milik modul Adelio; fungsi integrasi itu mengubah stok dan mencatat riwayatnya sekaligus, sesuai CONTRIBUTING.md. |
| Mengapa nomor EC dan PO terpisah? | `buatNomorPoBerikutnya` mencari nomor terakhir dengan awalan yang sama (PO- atau EC-) pada bulan itu. |
| Mengapa kebutuhan dihitung di SQL, bukan JavaScript? | `GROUP BY` di basis data lebih ringkas, dan NUMERIC menghindari galat pecahan seperti 0,1 + 0,2 di JavaScript. |
| Mengapa saran tidak disimpan? | AB-09 menghitung saran setiap halaman dibuka; menyimpannya membuat angka basi begitu stok atau pesanan berubah. |
| Mengapa form "Buat PO dari saran" menghitung ulang, bukan membaca jumlah dari URL? | Agar jumlah sesuai stok terbaru dan tidak bisa diubah lewat URL; URL hanya berisi id supplier. |
| Mengapa total dokumen PO bisa berbeda dari `total_biaya`? | Dokumen PO menampilkan nilai pesanan (jumlah dipesan × harga). Setelah diterima, `total_biaya` memakai jumlah nyata dan ongkir. |

## 2. Kasus uji

### 2.1 Basis data dan README (Langkah 1–2)

| ID | Skenario | Langkah | Input | Hasil yang diharapkan | Hasil aktual | Status | Penguji |
| --- | --- | --- | --- | --- | --- | --- | --- |
| D-01 | Basis data dari nol | `createdb` lalu `psql -f db/siapkan-basis-data.sql` dari root repo | Basis data kosong baru | Berjalan tanpa galat, diakhiri `== Selesai: basis data siap dipakai ==` | | | |
| D-02 | Jumlah baris data awal | Hitung baris tiap tabel di pgAdmin | Hasil D-01 | pengguna 9, kue 5, bahan_baku 14, resep_kue 40, kuota_harian 29, pesanan 12, detail_pesanan 21, pembayaran 15, supplier 5, pembelian_bahan 6, detail_pembelian 17, riwayat_stok 95, pengeluaran_operasional 6, sesi 0 | | | |
| D-03 | Kuota Desember aman dijalankan ulang | Ubah kapasitas 25 Des 2026 lewat `/admin/kuota`, lalu jalankan `psql -f db/sql/08_kuota_desember.sql` | Kapasitas 25 Des diubah | `INSERT 0 0`; kapasitas 25 Des tetap nilai yang diubah admin | | | |
| D-04 | README dari clone baru | Ikuti README apa adanya di laptop Windows | Clone HTTPS baru | Aplikasi jalan; admin masuk ke `/admin`, staf dapur ke `/dapur` | | | |
| D-05 | Port 3000 sedang dipakai | Jalankan `npm run dev` saat port 3000 terpakai | — | Next memakai port 3001 dan menampilkan alamatnya | | | |
| D-06 | `DATABASE_URL` salah | Ubah password di `.env.local`, jalankan ulang, buka `/masuk` lalu masuk | Password salah | Halaman menampilkan "Terjadi kesalahan pada server. Silakan coba lagi."; penyebab hanya di terminal | | | |
| D-07 | Staf dapur membuka area admin | Masuk sebagai staf dapur, buka `/admin` | Akun staf | Dialihkan ke `/tidak-berhak` | | | |

### 2.2 Pemeriksaan rahasia (Langkah 3)

| ID | Skenario | Langkah | Input | Hasil yang diharapkan | Hasil aktual | Status | Penguji |
| --- | --- | --- | --- | --- | --- | --- | --- |
| R-01 | Tidak ada rahasia di riwayat | `git log -p --all` disaring untuk `DATABASE_URL=postgres`, `SECRET=`, `password`, `AIza` | Seluruh riwayat | Tidak ada `.env.local`, URL basis data asli, atau kunci API. Satu temuan: password dev di komentar `db/sql/01_akun_laporan.sql` (commit a49ff29), sudah dilaporkan ke Willy untuk diganti | | | |
| R-02 | `.env.example` lengkap | Buka `.env.example` | — | 6 variabel (`DATABASE_URL`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `NOMOR_WA_TOKO`, `REKENING_TOKO`) semua kosong | | | |
| R-03 | Lint dan build | `npm run lint` lalu `npm run build` | — | Keduanya selesai tanpa galat | | | |

### 2.3 Belanja eceran (Langkah 4)

| ID | Skenario | Langkah | Input | Hasil yang diharapkan | Hasil aktual | Status | Penguji |
| --- | --- | --- | --- | --- | --- | --- | --- |
| E-01 | Tab catat eceran | Di `/admin/pembelian` klik **Catat eceran** | — | Form "Catat belanja eceran" dengan kolom ongkos, tanpa cara terima; tab Buat PO dan Catat eceran bisa dipindah | | | |
| E-02 | Eceran menutup kekurangan pesanan | Jalankan kueri 1.5, catat eceran, jalankan kueri 1.5 lagi | Biskuit cokelat krim 0,5 kg × 48.000, ongkos 5.000, tanggal hari ini | Detail EC-yymm-001 (contoh EC-2612-001), status diterima, total Rp29.000; stok biskuit 0,028 → 0,528; harga terakhir Rp48.000; 1 baris `riwayat_stok` masuk_pembelian | | | |
| E-03 | Produksi bisa dilanjutkan | Setelah E-02, mulai produksi YF-261025-001 di `/dapur` (atau periksa stok biskuit ≥ 0,048 kg bila halaman produksi belum ada di dev) | — | Sebelum E-02 produksi ditahan (biskuit 0,028 < 0,048 kg); sesudah E-02 produksi bisa dimulai | | | |
| E-04 | Penomoran terpisah dan berurutan | Catat eceran kedua di bulan yang sama, lalu buat PO baru | — | Eceran kedua EC-yymm-002; PO baru tetap PO-yymm-001 | | | |
| E-05 | Ongkos kosong | Simpan eceran tanpa ongkos | 1 bahan × harga | Ongkos tercatat 0; total = jumlah × harga | | | |
| E-06 | Toko belum dipilih | Kosongkan pilihan toko lalu simpan | — | "Pilih supplier atau toko eceran yang masih aktif."; tidak tersimpan | | | |
| E-07 | Tanggal di masa depan | Isi tanggal besok | Besok | "Tanggal belanja tidak boleh di masa depan."; tidak tersimpan | | | |
| E-08 | Tanggal terlalu lama | Isi tanggal 31 hari lalu | 31 hari lalu | "Tanggal belanja paling lama 30 hari ke belakang."; tidak tersimpan | | | |
| E-09 | Jumlah nol | Isi jumlah 0 | 0 | Pesan galat di kolom jumlah; tidak tersimpan | | | |
| E-10 | Ongkos negatif | Isi ongkos -1 | -1 | Pesan galat di kolom ongkos; tidak tersimpan | | | |
| E-11 | Bahan dipilih dua kali | Dua baris dengan bahan yang sama | — | Ditolak dengan pesan pada baris bahan; tidak tersimpan | | | |
| E-12 | Isian tetap ada setelah galat | Kirim form dengan satu kolom salah | — | Isian lain tidak hilang | | | |
| E-13 | Detail eceran | Buka detail EC dari E-02 | — | Cara terima "Dibeli langsung", label "Ongkos (Rp)", tanpa form penerimaan dan tanpa tombol Dokumen PO | | | |
| E-14 | Hak akses | Masuk sebagai staf dapur, buka `/admin/pembelian/baru?jenis=eceran` | Akun staf | Dialihkan ke `/tidak-berhak` | | | |
| E-15 | Tampilan HP | Buka form eceran dengan lebar layar HP | — | Form dan baris bahan terbaca tanpa terpotong | | | |

### 2.4 Stok tersedia dan saran beli (Langkah 5)

| ID | Skenario | Langkah | Input | Hasil yang diharapkan | Hasil aktual | Status | Penguji |
| --- | --- | --- | --- | --- | --- | --- | --- |
| S-01 | Angka halaman sama dengan kueri manual | Buka `/admin/bahan`, jalankan kueri pertama di bagian 3 | Data awal | Stok, kebutuhan, tersedia, minimum, dan saran ke-14 bahan sama dengan kueri | | | |
| S-02 | Peringatan stok minimum | Lihat baris Butter dan Biskuit | Data awal | Kedua baris berwarna dan berlabel "Di bawah minimum"; tersedia Biskuit merah (−0,052 kg) | | | |
| S-03 | Tersedia tepat sama dengan minimum | Ubah stok Gula pasir menjadi 5,08 kg | Stok 5,08; kebutuhan 0,08 | Tersedia 5 kg = minimum → baris berwarna, saran "—" (tidak kurang) | | | |
| S-04 | Pembulatan ke kelipatan desimal | Ubah stok Bubuk matcha menjadi 0,078 kg | Kekurangan 0,03 kg, kelipatan 0,1 kg | Saran 0,1 kg | | | |
| S-05 | Pembulatan ke kelipatan besar | Ubah stok Telur ayam menjadi 63 butir | Kekurangan 1 butir, kelipatan 30 | Saran 30 butir | | | |
| S-06 | Kekurangan tepat kelipatan tidak dibulatkan lagi | Ubah stok Plastik kemasan menjadi 0 | Kekurangan 120 pcs, kelipatan 100 | Saran 200 pcs | | | |
| S-07 | Bahan nonaktif diabaikan | Nonaktifkan bahan yang kurang | Pewarna biru stok 0, nonaktif | Tanpa warna, tanpa saran, tidak masuk kartu saran | | | |
| S-08 | Hanya pesanan terkonfirmasi dihitung | Ubah YF-261026-001 menjadi diproduksi (lewat dapur atau pgAdmin di basis data uji) | Kebutuhan tepung sebelum 0,3 kg | Kebutuhan tepung turun menjadi 0,18 kg | | | |
| S-09 | Saran dikelompokkan per supplier | Lihat bagian "Saran beli" | Data awal | Satu kartu UD Sumber Rejeki berisi Biskuit 1 kg dan Butter 1 kg; perkiraan Rp145.000 (Biskuit belum punya harga) | | | |
| S-10 | Buat PO dari saran | Klik "Buat PO dari saran", ubah jumlah Butter menjadi 2, isi harga Biskuit 48.000, simpan | — | Form terisi supplier dan dua baris dari saran; PO tersimpan dengan jumlah yang sudah diubah admin | | | |
| S-11 | Belanja eceran dari saran | Klik "Catat belanja eceran" pada kartu tanpa supplier | Bahan tanpa supplier yang kurang | Tab eceran terbuka dengan baris bahan dan jumlah dari saran | | | |
| S-12 | Parameter saran tidak dikenal | Buka `/admin/pembelian/baru?saran=999` dan `?saran=abc` | — | Form PO kosong biasa, tanpa galat | | | |
| S-13 | Supplier langganan nonaktif | Nonaktifkan UD Sumber Rejeki, buka `/admin/bahan` lalu `/admin/pembelian/baru?saran=1` | — | Kartu bertanda "Supplier nonaktif" tanpa tombol PO; URL manual menampilkan form kosong biasa | | | |
| S-14 | Tampilan HP | Buka `/admin/bahan` dengan lebar 390 px | — | Kolom nama, tersedia, dan aksi tampil; stok, minimum, dan saran terbaca di bawah nama bahan | | | |

### 2.5 Dokumen PO (Langkah 6)

| ID | Skenario | Langkah | Input | Hasil yang diharapkan | Hasil aktual | Status | Penguji |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | Tombol dokumen di detail | Buka detail PO-2610-003 dan EC-2610-001 | — | PO punya tombol **Dokumen PO** ke `/cetak`; detail eceran tidak | | | |
| C-02 | Isi dokumen | Buka `/admin/pembelian/PO-2610-003/cetak` | Data awal | Identitas "Yourfoodoo · alamat · HP" admin, Kepada UD Sumber Rejeki Bahan Kue (u.p. Pak Hendra), tanggal 26 Okt 2026, cara terima dikirim supplier, 3 bahan, Total Rp560.500, catatan, "Hormat kami, Tian Sakara" | | | |
| C-03 | Cetak dan simpan PDF | Klik **Cetak**, pilih "Simpan sebagai PDF" | — | Pratinjau tanpa menu dan tanpa tombol; nama berkas berawalan "Dokumen PO-2610-003" | | | |
| C-04 | Kirim lewat WhatsApp | Klik **Kirim lewat WhatsApp** | Supplier HP 081335648201 | WhatsApp terbuka ke 6281335648201 dengan pesan berisi nomor PO, daftar bahan, total, dan catatan | | | |
| C-05 | Supplier tanpa nomor HP | Kosongkan HP UD Sumber Rejeki, buka dokumen lagi | — | Tombol WhatsApp tidak tampil; ada keterangan supplier belum punya nomor HP; dokumen tetap tampil | | | |
| C-06 | PO yang sudah diterima | Buka `/admin/pembelian/PO-2610-002/cetak` | — | Total Rp171.000 (nilai pesanan), keterangan "sudah diterima" hanya di layar, tidak ikut tercetak | | | |
| C-07 | Nomor tanpa dokumen PO | Buka `/admin/pembelian/EC-2610-001/cetak` dan `/admin/pembelian/PO-9999-999/cetak` | — | Halaman tidak ditemukan (404) | | | |
| C-08 | Hak akses | Buka halaman cetak tanpa masuk, lalu sebagai staf dapur | — | Tanpa sesi ke `/masuk`; staf ke `/tidak-berhak` | | | |
| C-09 | Menu halaman lain tetap tercetak | Dari dokumen klik **Kembali ke detail**, lalu cetak halaman detail | — | Menu admin ikut tercetak di halaman detail (CSS cetak hanya berlaku di halaman dokumen) | | | |
| C-10 | Tampilan HP | Buka dokumen dengan lebar 390 px | — | Kolom No dan Harga disembunyikan, harga tampil di bawah nama bahan, Subtotal tidak terpotong | | | |

<!-- [AI] prompt: "Hitung kebutuhan bahan dari pesanan terkonfirmasi yang belum diproduksi, lalu tampilkan stok tersedia, peringatan stok minimum, dan saran beli yang dibulatkan ke atas ke kelipatan beli di halaman bahan baku sesuai AB-08 dan AB-09." -->
<!--   Tugas 9 · Gerry -->

## 3. Pemeriksaan manual stok tersedia dan saran beli (AB-08, AB-09)

Angka di `/admin/bahan` dihitung ulang setiap kali halaman dibuka. Untuk memastikan angkanya benar,
jalankan kueri di bawah ini di pgAdmin (Query Tool, basis data `yourfoodoo_dev`), lalu bandingkan
hasilnya baris per baris dengan tabel di halaman. Kueri ini hanya membaca data.

```sql
-- Kebutuhan = Σ(qty × takaran) dari pesanan terkonfirmasi (sudah dibayar, belum diproduksi)
-- Tersedia  = stok − kebutuhan; peringatan bila tersedia ≤ stok minimum
-- Saran     = ⌈((kebutuhan + minimum) − stok) / kelipatan⌉ × kelipatan, 0 bila tidak kurang
SELECT b.id_bahan, b.nama_bahan, b.stok_saat_ini AS stok,
       COALESCE(k.kebutuhan, 0)                              AS kebutuhan,
       b.stok_saat_ini - COALESCE(k.kebutuhan, 0)            AS tersedia,
       b.stok_minimum                                        AS minimum,
       (b.stok_saat_ini - COALESCE(k.kebutuhan, 0)) <= b.stok_minimum AS peringatan,
       b.kelipatan_beli                                      AS kelipatan,
       GREATEST(CEIL((COALESCE(k.kebutuhan, 0) + b.stok_minimum - b.stok_saat_ini) / b.kelipatan_beli), 0)
         * b.kelipatan_beli                                  AS saran_beli
FROM bahan_baku b
LEFT JOIN (
    SELECT r.id_bahan, SUM(d.qty * r.takaran) AS kebutuhan
    FROM pesanan p
    JOIN detail_pesanan d ON d.id_pesanan = p.id_pesanan
    JOIN resep_kue r      ON r.id_kue     = d.id_kue
    WHERE p.status_pesanan = 'terkonfirmasi'
    GROUP BY r.id_bahan
) k ON k.id_bahan = b.id_bahan
ORDER BY b.nama_bahan;
```

Untuk melihat asal kebutuhan satu bahan per pesanan (contoh: Butter):

```sql
SELECT p.kode_pesanan, k.nama_kue, d.qty, r.takaran, d.qty * r.takaran AS kebutuhan
FROM pesanan p
JOIN detail_pesanan d ON d.id_pesanan = p.id_pesanan
JOIN resep_kue r      ON r.id_kue     = d.id_kue
JOIN kue k            ON k.id_kue     = d.id_kue
JOIN bahan_baku b     ON b.id_bahan   = r.id_bahan
WHERE p.status_pesanan = 'terkonfirmasi' AND b.nama_bahan = 'Butter'
ORDER BY p.kode_pesanan;
```

### Contoh hitungan dengan data awal (`db/siapkan-basis-data.sql`)

Pesanan terkonfirmasi pada data awal: YF-261025-001 dan YF-261026-001.

**Butter** (stok 1,98 kg; minimum 2 kg; kelipatan 1 kg)

| Pesanan | Kue | Qty | Takaran | Qty × takaran |
| --- | --- | --- | --- | --- |
| YF-261025-001 | Redvelvet Cheese | 6 | 0,01 kg | 0,06 kg |
| YF-261025-001 | Blureo | 6 | 0,01 kg | 0,06 kg |
| YF-261026-001 | Matcha Mallow | 4 | 0,01 kg | 0,04 kg |
| YF-261026-001 | Blureo | 4 | 0,01 kg | 0,04 kg |
| | | | **Kebutuhan** | **0,2 kg** |

- Tersedia = 1,98 − 0,2 = **1,78 kg** → 1,78 ≤ 2 → baris berwarna dan berlabel "Di bawah minimum".
- Saran = ⌈(0,2 + 2 − 1,98) / 1⌉ × 1 = ⌈0,22⌉ × 1 = **1 kg**.

**Biskuit cokelat krim (remuk)** (stok 0,028 kg; kebutuhan 0,08 kg; minimum 0,5 kg; kelipatan 1 kg)

- Tersedia = 0,028 − 0,08 = **−0,052 kg** (merah: stok belum cukup untuk pesanan yang sudah dibayar).
- Saran = ⌈(0,08 + 0,5 − 0,028) / 1⌉ × 1 = ⌈0,552⌉ × 1 = **1 kg**.

**Gula pasir** (stok 6,672 kg; kebutuhan 0,08 kg; minimum 5 kg) → tersedia 6,592 kg > 5, tanpa saran.

Kedua bahan yang kurang (Biskuit dan Butter) berlangganan ke UD Sumber Rejeki Bahan Kue, sehingga
bagian "Saran beli" menampilkan satu kartu untuk supplier itu dengan tombol "Buat PO dari saran".
