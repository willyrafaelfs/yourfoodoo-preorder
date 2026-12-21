# Catatan uji Tugas 9 — Willy (akun-laporan)

## Langkah 7 — Laporan laba bersih (W-18, AB-12)

Halaman: `/admin/laporan/laba-bersih?bulan=2026-10` (masuk sebagai admin).

### Query manual pembanding (jalankan di pgAdmin)

Bentuknya sama dengan query 4f Tugas 6 (`db/sql/05_uji_integritas.sql`). Bedanya, `waktu_verifikasi` diubah dulu ke jam WIB
sebelum diambil tanggalnya, agar hasilnya sama di zona waktu sesi pgAdmin mana pun.

```sql
SELECT pemasukan, belanja_bahan, operasional,
       pemasukan - (belanja_bahan + operasional) AS laba_bersih
FROM (
    SELECT
      (SELECT COALESCE(SUM(nominal), 0) FROM pembayaran
        WHERE status_verifikasi = 'diterima'
          AND (waktu_verifikasi AT TIME ZONE 'Asia/Jakarta')::date
              BETWEEN '2026-10-01' AND '2026-10-31')                        AS pemasukan,
      (SELECT COALESCE(SUM(total_biaya), 0) FROM pembelian_bahan
        WHERE status = 'diterima'
          AND tanggal_diterima BETWEEN '2026-10-01' AND '2026-10-31')      AS belanja_bahan,
      (SELECT COALESCE(SUM(nominal), 0) FROM pengeluaran_operasional
        WHERE tanggal BETWEEN '2026-10-01' AND '2026-10-31')               AS operasional
) AS ringkas;
```

Pecahan per kategori operasional:

```sql
SELECT kategori, COUNT(*), SUM(nominal)
FROM pengeluaran_operasional
WHERE tanggal BETWEEN '2026-10-01' AND '2026-10-31'
GROUP BY kategori;
```

### Hasil (21 Des 2026, basis data uji dari `db/sql` 01–04, 06, 07)

| Uji | Harapan | Hasil di halaman |
| --- | --- | --- |
| Oktober 2026, data awal | pemasukan 1.278.000; belanja 1.155.200; operasional 493.500; laba −370.700 (= query 4f) | Sama; laba merah dengan label "Laba bersih (rugi)" |
| Rincian Oktober | 12 pembayaran, 5 pembelian (PO 833.200, eceran 322.000), 6 pengeluaran (utilitas 433.500, transportasi 60.000) | Sama; tiap baris bertautan ke halaman asalnya |
| Pembayaran diverifikasi 1 Okt 00.15 WIB (30 Sep di UTC) | Masuk Oktober | Masuk Oktober |
| Pembayaran diverifikasi 1 Nov 00.30 WIB (31 Okt di UTC) | Masuk November, bukan Oktober | Masuk November |
| Pembayaran `dikembalikan`, `ditolak`, `menunggu` | Tidak dihitung | Tidak dihitung |
| Pembelian diterima 1 Nov; pengeluaran 31 Okt dan 1 Nov | Masing-masing di bulannya | Oktober 1.283.000 / 1.155.200 / 494.000 / −366.200; November 2.000 / 50.000 / 700 / −48.700 |
| September 2026 (kosong) | Semua Rp0, rincian berisi pesan kosong | Sesuai |
| `?bulan=2026-13`, `0000-10`, `2026-1`, teks `' OR 1=1--` | Pesan format, tidak ada angka | "Format bulan harus YYYY-MM, misalnya 2026-10." |
| `?bulan=` | Pesan wajib | "Bulan wajib diisi." |
| Tanpa parameter | Bulan ini (WIB) | Desember 2026 |
| Tanpa login / staf dapur | Diarahkan | `/masuk?lanjut=…` / `/tidak-berhak` |

Catatan: query 4f yang asli (tanpa `AT TIME ZONE`) bila dijalankan dengan zona waktu sesi UTC memberi pemasukan
1.281.000 untuk data uji batas di atas. Inilah alasan halaman mengubah waktu ke WIB secara eksplisit.

## Langkah 8 — Ekspor CSV laporan

Unduh dari tombol "Unduh CSV" di kedua halaman laporan, atau langsung:
`/api/laporan/penjualan.csv?awal=2026-10-01&akhir=2026-10-31` dan `/api/laporan/laba-bersih.csv?bulan=2026-10`.

### Hasil (21 Des 2026, basis data uji dari `db/sql` 01–04, 06, 07)

Data jebakan yang ditambahkan khusus untuk uji ini: nama pelanggan `@Nadia "Putri"; R` dan `-Bagus+1`, serta pengeluaran
Oktober `=HYPERLINK("http://contoh.invalid","klik")` (Rp1) dan `Gas; "elpiji" 3 kg` + baris baru (Rp2).

| Uji | Harapan | Hasil |
| --- | --- | --- |
| Penjualan Oktober | Sama dengan halaman: 10 pesanan, 112 kue, 1456000, ongkir 45000 | Sama; total per rasa dan per tanggal = jumlah barisnya |
| Laba bersih Oktober | Sama dengan halaman: 1278000; 1155200; 493503; -370703 | Sama; total tiap rincian = jumlah barisnya |
| Laba minus | Tetap angka | `-370703` (tanpa awalan `'`) |
| Format berkas | BOM UTF-8, pemisah `;`, baris CRLF, angka tanpa pemisah ribuan | Sesuai; dibaca benar oleh parser CSV (Python `csv`, delimiter `;`) |
| Nama berkas | Berisi periode | `laporan-penjualan_2026-10-01_2026-10-31.csv`, `laporan-laba-bersih_2026-10.csv` |
| Teks diawali `=`, `@`, `-` | Diberi awalan `'` | `'=HYPERLINK(...)`, `'@Nadia ...`, `'-Bagus+1` |
| Teks berisi `;`, kutip, baris baru | Dibungkus kutip, kutip digandakan | Terbaca sebagai satu sel oleh parser CSV |
| Akhir < awal, 2026-02-30, rentang 367 hari | 400 JSON | 400 dengan pesan per kolom yang sama dengan halaman |
| `bulan=2026-13`, `bulan=`, teks `' OR 1=1--` | 400 JSON | 400 dengan pesan per kolom |
| Tanpa parameter | Bulan ini (WIB) | Desember 2026 |
| Tanpa login / sesi palsu / staf dapur | 401 / 401 / 403 JSON | Sesuai |
| Tombol "Unduh CSV" | Membawa filter yang sedang tampil; tidak ada saat filter salah | Sesuai |
