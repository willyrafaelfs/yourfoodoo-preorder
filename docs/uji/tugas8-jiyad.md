<!-- [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul kue dan kuota, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-jiyad.md." · Tugas 8 · Jiyad -->
# Kasus uji Tugas 8: Kuota Harian, Hak Akses, dan Unggah Foto Kue (Jiyad)

| Keterangan | Isi |
| --- | --- |
| Modul | `katalog-pesanan` |
| Rute | `/admin/kue`, `/admin/kue/baru`, `/admin/kue/[id]/ubah`, `/admin/kuota`, `/admin/kuota/baru`, `/admin/kuota/[id]/ubah`, `/api/foto/[kunci]` |
| Penanggung jawab | Muhammad Jiyad Al Islamy Putra Liony (23083000162) |
| Tanggal uji |  |
| Lingkungan |  |

Status: **Lulus** / **Gagal** / **Belum diuji**. Untuk kasus yang gagal, tulis yang terjadi di kolom Actual.
Kasus uji dan hasilnya disusun dan dijalankan sendiri; file ini hanya kerangka kosong.

## A. Hak akses modul kue dan kuota

Pengingat yang perlu dicakup:
- Akses halaman `/admin/kue` dan `/admin/kuota` (beserta `/baru` dan `/[id]/ubah`) tanpa login
- Akses sebagai `staf_dapur` (harus diarahkan ke `/tidak-berhak`)
- Akses sebagai `admin`
- Pemeriksaan peran pada Server Action (bukan hanya halaman)

| ID | Skenario | Langkah | Input | Expected | Actual | Status | Penguji |
| --- | --- | --- | --- | --- | --- | --- | --- |
|  |  |  |  |  |  | Belum diuji |  |
|  |  |  |  |  |  | Belum diuji |  |
|  |  |  |  |  |  | Belum diuji |  |

## B. `ubahStatusPesanan`

Pengingat yang perlu dicakup:
- Transisi status yang sah dan tidak sah
- Pembatalan tanpa alasan dan penyelesaian sebelum lunas
- Pesanan tidak ditemukan

| ID | Skenario | Langkah | Input | Expected | Actual | Status | Penguji |
| --- | --- | --- | --- | --- | --- | --- | --- |
|  |  |  |  |  |  | Belum diuji |  |
|  |  |  |  |  |  | Belum diuji |  |
|  |  |  |  |  |  | Belum diuji |  |

## C. Kuota harian (W-10) — daftar, tambah, ubah, dan hapus

Pengingat yang perlu dicakup:
- Filter bulan (`?bulan=YYYY-MM`) dan perhitungan `terisi` serta `sisa` dari pesanan aktif
- Nilai batas kapasitas: `0` (tutup), `100`, `101`, `-1`, kosong, bukan angka
- Kasus negatif: tanggal kemarin, tanggal kembar, keterangan lebih dari 150 karakter, kapasitas di bawah jumlah `terisi`
- Mengosongkan keterangan yang sebelumnya sudah terisi menjadi `NULL`
- Tanggal terkunci saat kuota sudah memiliki pesanan
- Hapus kuota kosong vs hapus kuota yang sudah punya pesanan (`fk_pesanan_kuota`)

| ID | Skenario | Langkah | Input | Expected | Actual | Status | Penguji |
| --- | --- | --- | --- | --- | --- | --- | --- |
|  |  |  |  |  |  | Belum diuji |  |
|  |  |  |  |  |  | Belum diuji |  |
|  |  |  |  |  |  | Belum diuji |  |
|  |  |  |  |  |  | Belum diuji |  |
|  |  |  |  |  |  | Belum diuji |  |

## D. Unggah foto kue (B.4) dan keamanan berkas

Pengingat yang perlu dicakup:
- Unggah berkas gambar asli (`.jpg`, `.png`, `.webp`) dengan ukuran di bawah/tepat batas **2 MB**
- Kasus negatif nilai batas ukuran: berkas lebih dari **2 MB**
- Uji keamanan unggah: berkas non-gambar (mis. teks/PDF) yang ekstensinya diganti menjadi `.jpg`
- Ketidaksesuaian ekstensi dan isi berkas (magic bytes)
- Nama berkas tersimpan acak (UUID), bukan nama asli pengguna
- Ganti foto menghapus berkas lama; hapus foto mengosongkan keempat kolom dan menghapus berkas
- Path traversal pada `/api/foto/..%2F..%2F.env.local` (400) dan kunci tidak terdaftar (404)

| ID | Skenario | Langkah | Input | Expected | Actual | Status | Penguji |
| --- | --- | --- | --- | --- | --- | --- | --- |
|  |  |  |  |  |  | Belum diuji |  |
|  |  |  |  |  |  | Belum diuji |  |
|  |  |  |  |  |  | Belum diuji |  |
|  |  |  |  |  |  | Belum diuji |  |
