# Catatan uji Tugas 9 — Adelio (pembayaran-produksi)

Prompt (Tugas 9 · Adelio, Langkah 6): "Jalankan lint dan build, buat template kasus uji Tugas 9 di docs/uji/tugas9-adelio.md dengan kolom hasil aktual kosong, dan tulis ringkasan alur kirim bukti, verifikasi, dan produksi beserta isi tabel yang berubah di setiap tahap untuk latihan penelusuran langsung."

Alur: detail pesanan pelanggan (W-05) → kirim bukti via WhatsApp → verifikasi admin → jadwal produksi dapur (W-20) → siap → selesai.
Kolom **Hasil aktual** dan **Lulus?** sengaja dikosongkan; isi sendiri saat menjalankan uji.

Persiapan: `npm run dev`, basis data dari `db/sql` 01–04, 06, 07 (jangan basis data berisi data asli). Isi `NOMOR_WA_TOKO` dan
`REKENING_TOKO` di `.env.local`. Akun: pelanggan dengan profil lengkap (mis. Nadia), admin (Tian), staf dapur (Dewi).
Pesanan uji dibuat lewat checkout (Jiyad) atau disisipkan langsung dengan `INSERT`.

Hasil pengecekan saat pengerjaan: `npm run lint` lulus, `npm run build` lulus (rute `/pesanan/[kode]`, `/admin/pesanan`,
`/admin/pesanan/[kode]`, `/dapur` terdaftar).

## A. Detail pesanan dan kirim bukti (Langkah 1)

| No | Skenario | Langkah | Hasil yang diharapkan | Hasil aktual | Lulus? |
| --- | --- | --- | --- | --- | --- |
| A1 | Kirim bukti pertama | Pelanggan buka `/pesanan/<kode>` (menunggu pembayaran), klik Kirim bukti via WhatsApp | Tab baru ke `wa.me/<nomor>` berisi kode, nominal, rekening; baris `pembayaran` jenis `dp` (atau `lunas`) status `menunggu`; `pesanan.status_pesanan` = `menunggu_verifikasi` | | |
| A2 | Kirim dua kali | Klik tombol lagi (atau dua tab bersamaan) | Tetap **satu** baris `pembayaran` `menunggu`; WhatsApp tetap terbuka | | |
| A3 | Pesanan orang lain | Masuk sebagai Nadia, buka `/pesanan/<kode milik pelanggan lain>` | Halaman 404, tidak ada data pesanan lain tampil | | |
| A4 | Kode ngawur | Buka `/pesanan/abc` | 404 | | |
| A5 | Pesanan kedaluwarsa | Biarkan halaman terbuka lewat `batas_bayar` (atau set `batas_bayar` ke masa lalu), klik Kirim bukti | Toast "Pesanan kedaluwarsa, silakan pesan ulang."; tidak ada baris `pembayaran` baru | | |
| A6 | Batalkan sendiri | Pesanan `menunggu_pembayaran`, klik Batalkan pesanan, konfirmasi | `status_pesanan` = `dibatalkan`, `alasan_batal` = "Dibatalkan pelanggan"; tombol hilang | | |
| A7 | Batal sendiri saat sudah dikirim bukti | Pesanan `menunggu_verifikasi`, coba batalkan (paksa lewat aksi) | Ditolak, status tidak berubah | | |

## B. Daftar dan detail pesanan admin (Langkah 2)

| No | Skenario | Langkah | Hasil yang diharapkan | Hasil aktual | Lulus? |
| --- | --- | --- | --- | --- | --- |
| B1 | Rentang bawaan | Admin buka `/admin/pesanan` tanpa filter | Pesanan tanggal ambil hari ini sampai 6 hari ke depan; pesanan menunggu bayar yang lewat batas tidak tampil | | |
| B2 | Filter status dan tanggal | Pilih status `terkonfirmasi`, lalu satu tanggal | Daftar menyempit sesuai filter | | |
| B3 | Parameter ngawur | Buka `?tanggal=0000-01-01` dan `?status=ngawur&tanggal=abc` | Halaman 200 dengan filter bawaan, tidak galat | | |
| B4 | Detail pesanan | Buka satu pesanan | Pelanggan, alamat, isi, riwayat bayar, tagihan berikutnya tampil benar | | |
| B5 | Hak akses | Buka `/admin/pesanan` sebagai pelanggan, lalu tanpa login | `/tidak-berhak`, lalu `/masuk?lanjut=…` | | |

## C. Ongkir, selesai, dan batal oleh admin (Langkah 3)

| No | Skenario | Langkah | Hasil yang diharapkan | Hasil aktual | Lulus? |
| --- | --- | --- | --- | --- | --- |
| C1 | Isi ongkir | Pesanan kirim, DP diterima, terkonfirmasi; isi ongkir `15000` | `ongkir` = 15000, `total` naik 15000; "Tagihan berikutnya: Pelunasan …" tampil, juga di halaman pelanggan | | |
| C2 | Ongkir tidak sah | Isi `15.000`, `500001`, kosong | Tiap isian ditolak dengan pesan di kolom | | |
| C3 | Ongkir pesanan ambil sendiri | Buka detail pesanan ambil | Form ongkir tidak tampil; bila dipaksa lewat aksi, ditolak | | |
| C4 | Selesai sebelum lunas | Pesanan `siap` dengan `status_pembayaran` = `dp`, klik Tandai selesai | Ditolak: "Pesanan belum lunas, sisa Rp…"; status tetap `siap` | | |
| C5 | Selesai setelah lunas | Pesanan `siap` dan `lunas`, klik Tandai selesai | `status_pesanan` = `selesai` | | |
| C6 | Batal sebelum produksi | Pesanan terkonfirmasi (DP diterima + pelunasan menunggu), batalkan dengan alasan | `dibatalkan`; DP `dikembalikan`; pelunasan `ditolak` (pemverifikasi dan waktu terisi); `status_pembayaran` = `belum_bayar`; `alasan_batal` terisi | | |
| C7 | Alasan batal pendek | Isi alasan "abc" | Ditolak: minimal 5 karakter | | |
| C8 | Batal sesudah produksi | Pesanan `diproduksi` atau `siap`, batalkan (juga dari halaman basi) | Ditolak: "Pesanan sudah diproduksi sehingga tidak bisa dibatalkan."; tidak ada perubahan | | |
| C9 | Laporan setelah batal | Cek laporan penjualan untuk pesanan C6 | Pembayaran `dikembalikan` tidak dihitung sebagai pemasukan | | |

## D. Jadwal produksi dapur (Langkah 4)

| No | Skenario | Langkah | Hasil yang diharapkan | Hasil aktual | Lulus? |
| --- | --- | --- | --- | --- | --- |
| D1 | Isi jadwal | Staf buka `/dapur` untuk tanggal yang punya pesanan terkonfirmasi, diproduksi, siap | Hanya ketiga status itu tampil; menunggu bayar, selesai, dibatalkan tidak tampil | | |
| D2 | Rekap | Hitung manual jumlah per rasa dari kartu | Rekap "N pesanan · M kue" dan jumlah per rasa sama dengan hitungan manual | | |
| D3 | Pindah tanggal | Klik ‹ ›, Hari ini, Besok | URL `?tanggal=` berubah, isi mengikuti | | |
| D4 | Tanggal kosong atau ngawur | `?tanggal=2026-12-31` (tanpa pesanan), `?tanggal=ngawur` | Pesan kosong yang jelas / tanggal bawaan hari ini; tidak galat | | |
| D5 | Hak akses | Admin, pelanggan, tanpa login | Admin boleh melihat tanpa tombol aksi; pelanggan `/tidak-berhak`; tanpa login `/masuk` | | |
| D6 | Tampilan HP | Buka lebar ±400 px | Satu kolom, kartu dan tombol besar, tidak ada yang terpotong | | |

## E. Produksi, rollback, dan siap (Langkah 5)

| No | Skenario | Langkah | Hasil yang diharapkan | Hasil aktual | Lulus? |
| --- | --- | --- | --- | --- | --- |
| E1 | Produksi berhasil | Stok cukup; staf klik Mulai produksi, konfirmasi | `status_pesanan` = `diproduksi`; `bahan_baku.stok_saat_ini` turun sebesar jumlah kue × takaran; satu baris `riwayat_stok` `keluar_produksi` per bahan (`id_pesanan` terisi, `dicatat_oleh` = staf) | | |
| E2 | Hitung kebutuhan | Bandingkan selisih stok dengan hitungan manual (mis. 4 Redvelvet → kakao 4 × 0,0015) | Selisih sama dengan hitungan, dibulatkan ke atas 3 desimal | | |
| E3 | Produksi digagalkan (rollback) | Kosongkan stok satu bahan (mis. set plastik 0,5), klik Mulai produksi | Pesan "Produksi ditahan: stok … kurang … ", status tetap `terkonfirmasi`, **stok semua bahan tidak berubah**, tidak ada baris `riwayat_stok`; log berisi konteks `produksi` dan langkah yang dibatalkan | | |
| E4 | Mulai dua kali | Dua tab membuka jadwal, klik Mulai produksi di keduanya | Stok hanya terpotong sekali; tab kedua mendapat "Produksi hanya bisa dimulai untuk pesanan yang terkonfirmasi…" | | |
| E5 | Tandai siap | Pesanan `diproduksi`, klik Tandai siap | `status_pesanan` = `siap` | | |
| E6 | Tandai siap salah status | Paksa pada pesanan `terkonfirmasi` | Ditolak: "Hanya pesanan yang sedang diproduksi…" | | |
| E7 | Hanya staf dapur | Admin membuka jadwal; panggil aksi sebagai admin | Tombol tidak tampil; aksi ditolak `/tidak-berhak` | | |

## F. Alur lengkap

| No | Skenario | Langkah | Hasil yang diharapkan | Hasil aktual | Lulus? |
| --- | --- | --- | --- | --- | --- |
| F1 | Pesan sampai selesai | Pelanggan pesan → kirim bukti → admin terima → staf mulai produksi → siap → (kirim: isi ongkir, pelunasan diterima) → admin selesai | Status berjalan `menunggu_pembayaran` → `menunggu_verifikasi` → `terkonfirmasi` → `diproduksi` → `siap` → `selesai`; isi tabel sesuai bagian "Ringkasan alur" di bawah | | |
| F2 | Verifikasi ditolak | Admin tolak DP dengan catatan | Pembayaran `ditolak`; pesanan kembali `menunggu_pembayaran`; pelanggan dapat kirim bukti baru | | |

---

## Ringkasan alur: kirim bukti, verifikasi, produksi (untuk penelusuran langsung)

Tabel yang berubah di setiap tahap. Kolom yang tidak disebut tidak berubah.

### Tahap 0 — Pesan (checkout, modul katalog-pesanan, Jiyad)
| Tabel | Perubahan |
| --- | --- |
| `pesanan` | INSERT: `status_pesanan` = `menunggu_pembayaran`, `status_pembayaran` = `belum_bayar`, `ongkir` NULL, `batas_bayar` = waktu pesan + 24 jam, `id_kuota` = tanggal ambil/kirim |
| `detail_pesanan` | INSERT satu baris per rasa (qty, harga satuan dari server) |

### Tahap 1 — Kirim bukti (`kirimBuktiViaWa`)
Transaksi; baris `pesanan` dikunci `FOR UPDATE`; ditolak bila lewat `batas_bayar`.
| Tabel | Perubahan |
| --- | --- |
| `pembayaran` | INSERT: `jenis` = `dp` / `lunas` (atau `pelunasan` di tahap 5), `nominal` dari `ambilTagihanPesanan`, `status_verifikasi` = `menunggu`, `diverifikasi_oleh` dan `waktu_verifikasi` NULL. Bila sudah ada laporan `menunggu`, dipakai ulang (tidak ada baris baru) |
| `pesanan` | UPDATE `status_pesanan` = `menunggu_verifikasi` (tidak untuk `pelunasan`, karena pesanan sudah terkonfirmasi) |

Hasilnya URL `wa.me/<nomor>?text=…` yang dibuka di tab baru; kode ini tidak mengirim apa pun sendiri.

### Tahap 2 — Verifikasi admin (`verifikasiPembayaran`, Tugas 8)
Transaksi; baris `pembayaran` dikunci; hanya dari `menunggu`.
| Keputusan | `pembayaran` | `pesanan` |
| --- | --- | --- |
| Terima DP / lunas | `status_verifikasi` = `diterima`, `diverifikasi_oleh` = admin, `waktu_verifikasi` = now() | `status_pesanan` = `terkonfirmasi`, `status_pembayaran` = `dp` atau `lunas` |
| Terima pelunasan | sama | `status_pembayaran` = `lunas` (status pesanan tetap) |
| Tolak | `status_verifikasi` = `ditolak` + pemverifikasi + waktu + catatan | DP/lunas: kembali `menunggu_pembayaran`; pelunasan: tidak berubah |

`ck_bayar_verifikasi`: status selain `menunggu` mewajibkan `diverifikasi_oleh` dan `waktu_verifikasi` terisi.

### Tahap 3 — Produksi (`mulaiProduksi`, staf dapur)
Satu transaksi; baris `pesanan` dikunci; hanya dari `terkonfirmasi`.
| Tabel | Perubahan |
| --- | --- |
| `pesanan` | UPDATE `status_pesanan` = `diproduksi` |
| `bahan_baku` | UPDATE `stok_saat_ini` turun, satu per bahan resep: SUM(qty × takaran), dibulatkan ke atas 3 desimal |
| `riwayat_stok` | INSERT per bahan: `jenis` = `keluar_produksi`, `jumlah` negatif, `stok_sesudah`, `id_pesanan`, `dicatat_oleh` = staf |

Bila satu bahan kurang (`ck_bahan_stok` menolak), **seluruh transaksi di-rollback**: status kembali `terkonfirmasi`, stok semua bahan utuh,
tidak ada baris `riwayat_stok`. Kejadian dicatat lewat `catatGalat('produksi', …)` bersama daftar langkah yang dibatalkan.

### Tahap 4 — Siap (`tandaiSiap`)
| Tabel | Perubahan |
| --- | --- |
| `pesanan` | UPDATE `status_pesanan` = `siap` (hanya dari `diproduksi`) |

### Tahap 5 — Ongkir, pelunasan, selesai (admin)
| Langkah | Tabel | Perubahan |
| --- | --- | --- |
| `isiOngkir` (pesanan kirim, DP, sudah terkonfirmasi/diproduksi/siap) | `pesanan` | `ongkir` terisi, `total` = subtotal + ongkir; tagihan berikutnya = pelunasan |
| Pelanggan kirim bukti pelunasan, admin terima | `pembayaran` | baris `pelunasan` `menunggu` → `diterima` |
| | `pesanan` | `status_pembayaran` = `lunas` |
| `selesaikanPesanan` (hanya `siap` dan `lunas`) | `pesanan` | `status_pesanan` = `selesai` |

### Cabang — Batal oleh admin (`batalkanPesananAdmin`, hanya sebelum diproduksi)
Satu transaksi: `pembayaran` `diterima` → `dikembalikan`; `pembayaran` `menunggu` → `ditolak` (pemverifikasi dan waktu terisi);
`pesanan` → `dibatalkan` dengan `alasan_batal` dan `status_pembayaran` = `belum_bayar`. Stok tidak disentuh karena belum dipotong.

### Pertanyaan latihan penelusuran
1. Dari tombol "Kirim bukti" sampai baris `pembayaran` `menunggu`, fungsi apa saja yang dipanggil dan apa yang terjadi bila tombol ditekan dua kali?
2. Mengapa `mulaiProduksi` tidak memeriksa stok lebih dulu, dan apa yang membuktikan rollback benar-benar terjadi?
3. Mengapa pembatalan admin menandai pembayaran `dikembalikan` dalam transaksi yang sama dengan perubahan status pesanan?
4. Tabel mana saja yang berubah antara `terkonfirmasi` dan `diproduksi`, dan apa yang tidak berubah?
