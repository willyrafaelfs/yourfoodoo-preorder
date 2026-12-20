<!-- [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md." -->
<!--   Tugas 8 · Gerry -->

# Template Uji Tugas 8 · Gerry

| ID | Skenario | Langkah | Input | Expected | Actual | Status | Penguji |
| --- | --- | --- | --- | --- | --- | --- | --- |
| U-01 | Halaman masuk dapat dibuka | Buka `http://localhost:3000/masuk` | Tanpa sesi | Halaman merespons HTTP 200 | HTTP 200 | Lulus (smoke test HTTP) | Copilot (otomatisasi HTTP) |
| U-02 | Halaman pembelian terlindungi | Buka `http://localhost:3000/admin/pembelian` tanpa login | Tanpa sesi | Dialihkan ke `/masuk` | HTTP 307, menuju `http://localhost:3000/masuk` | Lulus (smoke test HTTP) | Copilot (otomatisasi HTTP) |
| U-03 | Tambah, ubah, dan hapus supplier | Masuk sebagai admin, tambah supplier uji, ubah nama/kontak, lalu hapus | Nama `UJI Codex Sementara`, lalu diubah menjadi `UJI Codex Diubah` | Data baru tampil, perubahan tersimpan, dan data hilang setelah dihapus | Tambah tampil di daftar; nama/kontak berubah; hapus menghilangkan supplier dari daftar | Lulus | Codex (uji HTTP aplikasi lokal) |
| U-04 | Tambah, ubah, dan hapus bahan baku | Masuk sebagai admin, tambah bahan uji, ubah nama/stok minimum/kelipatan beli, lalu hapus | Bahan `UJI Bahan Codex Sementara`, satuan kg; stok minimum 2.5 lalu 3; kelipatan 1 lalu 2 | Data baru tampil, perubahan tersimpan, dan data hilang setelah dihapus | Tambah tampil; nilai ubahan tersimpan; hapus menghilangkan bahan dari daftar | Lulus | Codex (uji HTTP aplikasi lokal) |
| U-05 | Validasi stok minimum negatif | Kirim form tambah bahan dengan stok minimum `-1` | Nama `UJI Bahan Invalid`; stok minimum `-1` | Server menolak input dan bahan tidak tersimpan | Validasi server mengembalikan galat; bahan tidak muncul di daftar | Lulus | Codex (uji HTTP aplikasi lokal) |
| U-06 | Tambah, ubah, dan hapus PO | Buat PO untuk supplier dan bahan aktif, ubah catatan/qty/harga, lalu hapus PO | PO `PO-2612-005`; qty awal 1.000, kemudian 2.000; catatan diubah | PO tampil, perubahan tersimpan, lalu PO hilang setelah dihapus | Detail PO tampil; catatan berubah; PO hilang dari daftar setelah dihapus | Lulus | Codex (uji HTTP aplikasi lokal) |
| U-07 | Validasi qty PO nol | Kirim form PO dengan qty dipesan `0` | Qty `0`, harga satuan `1` | Server menolak input dan PO tidak tersimpan | Pesan validasi qty dikembalikan; catatan PO uji tidak ditemukan di daftar | Lulus | Codex (uji HTTP aplikasi lokal) |
| U-08 | Halaman inventori dapat dibuka setelah login | Buka daftar bahan, supplier, dan pembelian setelah masuk sebagai admin | Sesi admin | Ketiga halaman merespons HTTP 200 | `/admin/bahan`, `/admin/supplier`, dan `/admin/pembelian` masing-masing HTTP 200 | Lulus | Codex (uji HTTP aplikasi lokal) |

Penerimaan PO belum diuji karena proses tersebut menambah stok bahan. Nilai batas qty PO 0, 0,001, 99.999, dan 100.000, kasus negatif lain, serta bahan duplikat masih perlu diuji.
