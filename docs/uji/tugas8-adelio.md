<!-- [AI] prompt: "Pasang wajibPeran di setiap halaman dan Server Action modul verifikasi dan stok dapur sesuai hak akses Tugas 5, isi dicatat_oleh dan diverifikasi_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-adelio.md." · Tugas 8 · Adelio -->

# Kasus uji Tugas 8: Verifikasi pembayaran (W-09), hak akses stok dapur, dan endpoint tagihan (Adelio)

| Keterangan       | Isi                                                                                                                                                                                            |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Modul            | `pembayaran-produksi`                                                                                                                                                                          |
| Rute             | `/admin/verifikasi`, `/admin/verifikasi/baru`, `/admin/verifikasi/[id]`, `/dapur/stok`, `/dapur/stok/penyesuaian/baru`, `/dapur/stok/penyesuaian/[id]/ubah`, `GET /api/pesanan/[kode]/tagihan` |
| Penanggung jawab | Adelio Raihan Aryasatya                                                                                                                                                                        |
| Tanggal uji      |                                                                                                                                                                                                |
| Lingkungan       |                                                                                                                                                                                                |

Status: **Lulus** / **Gagal** / **Belum diuji**. Untuk kasus yang gagal, tulis yang terjadi di kolom Actual.
Kasus uji dan hasilnya disusun dan dijalankan sendiri; file ini hanya kerangka.

## Data uji

Data awal tidak punya pesanan yang bisa ditagih. Jalankan query ini di pgAdmin pada `yourfoodoo_dev` untuk membuat satu
pesanan skema DP. Ganti `kode_pesanan` bila membuat lebih dari satu.

```sql
INSERT INTO pesanan (kode_pesanan, id_pelanggan, id_kuota, metode_terima, skema_bayar, subtotal, total, batas_bayar)
VALUES ('YF-261221-001',
        (SELECT min(id_pengguna) FROM pengguna WHERE peran = 'pelanggan'),
        (SELECT id_kuota FROM kuota_harian WHERE tanggal = '2026-10-31'),
        'ambil', 'dp', 156000, 156000, now() + interval '24 hours');
```

## A. Daftar dan filter (W-09)

Pengingat yang perlu dicakup:

- Filter status dan jumlah datanya
- Nilai filter di URL yang tidak dikenal
- Daftar kosong

| ID  | Skenario | Langkah | Input | Expected | Actual | Status      | Penguji |
| --- | -------- | ------- | ----- | -------- | ------ | ----------- | ------- |
|     |          |         |       |          |        | Belum diuji |         |
|     |          |         |       |          |        | Belum diuji |         |
|     |          |         |       |          |        | Belum diuji |         |

## B. Catat laporan bayar

Pengingat yang perlu dicakup:

- Nilai batas nominal: tepat, kurang Rp1, lebih Rp1
- Nominal kosong, nol, negatif, dan bukan angka
- Kode pesanan salah format dan tidak ditemukan
- Jenis pembayaran tidak sesuai tagihan
- Pesanan lunas, dibatalkan, dan lewat batas bayar
- Pesanan dikirim yang ongkirnya belum diisi
- Laporan ganda saat masih ada yang menunggu verifikasi

| ID  | Skenario | Langkah | Input | Expected | Actual | Status      | Penguji |
| --- | -------- | ------- | ----- | -------- | ------ | ----------- | ------- |
|     |          |         |       |          |        | Belum diuji |         |
|     |          |         |       |          |        | Belum diuji |         |
|     |          |         |       |          |        | Belum diuji |         |

## C. Terima, tolak, dan hapus

Pengingat yang perlu dicakup:

- Perubahan status pesanan dan status pembayaran untuk DP, lunas, dan pelunasan
- Tolak tanpa alasan
- Pembayaran yang sudah diverifikasi admin lain
- Pesanan yang sudah dibatalkan
- Hapus laporan yang sudah diverifikasi
- Id tidak valid dan tidak ada
- `diverifikasi_oleh` sesuai akun yang masuk

| ID  | Skenario | Langkah | Input | Expected | Actual | Status      | Penguji |
| --- | -------- | ------- | ----- | -------- | ------ | ----------- | ------- |
|     |          |         |       |          |        | Belum diuji |         |
|     |          |         |       |          |        | Belum diuji |         |
|     |          |         |       |          |        | Belum diuji |         |

## D. Hak akses

Pengingat yang perlu dicakup:

- Dibuka tanpa login
- Dibuka dengan role yang salah, termasuk pelanggan
- Admin membuka `/dapur/stok` dan halaman catat penyesuaian
- Server Action, bukan hanya halaman
- `dicatat_oleh` sesuai akun staf dapur yang masuk

| ID  | Skenario | Langkah | Input | Expected | Actual | Status      | Penguji |
| --- | -------- | ------- | ----- | -------- | ------ | ----------- | ------- |
|     |          |         |       |          |        | Belum diuji |         |
|     |          |         |       |          |        | Belum diuji |         |
|     |          |         |       |          |        | Belum diuji |         |

## E. Endpoint `GET /api/pesanan/[kode]/tagihan` (B.5, diuji setelah Langkah 6)

Pengingat yang perlu dicakup:

- Status code 200, 400, 401, 403, 404, dan 422
- Isi JSON untuk tiap status code
- Tombol Cek tagihan di form catat pembayaran

| ID  | Skenario | Langkah | Input | Expected | Actual | Status      | Penguji |
| --- | -------- | ------- | ----- | -------- | ------ | ----------- | ------- |
|     |          |         |       |          |        | Belum diuji |         |
|     |          |         |       |          |        | Belum diuji |         |
|     |          |         |       |          |        | Belum diuji |         |
