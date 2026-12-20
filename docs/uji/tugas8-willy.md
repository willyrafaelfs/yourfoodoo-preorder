<!-- [AI] prompt: "Perbarui README dengan Modul Tahap 2, pembagian pekerjaan kelompok, langkah menjalankan 06_sesi.sql dan 07_foto_kue.sql, serta akun uji per role, hapus ambilPenggunaSementara bila sudah tidak dipakai, lalu jalankan lint dan build dan buat template uji kosong." · Tugas 8 · Willy -->
<!-- [AI] prompt: "Iya dan buatkan aku skenario uji punyaku untuk tugas 8 biar aku uji dan push uji punya ku" · Tugas 8 · Willy -->
# Kasus uji Tugas 8: Autentikasi, hak akses, dan Akun staf (Willy)

| Keterangan | Isi |
| --- | --- |
| Modul | `akun-laporan` |
| Rute | `/masuk`, `/tidak-berhak`, `/admin/staf`, `/admin/staf/baru`, `/admin/staf/[id]/ubah` |
| Penanggung jawab | Willy Rafael F. Silalahi |
| Tanggal uji | 21 Desember 2026 |
| Lingkungan | `npm run dev`, basis data `yourfoodoo_dev` |

Status: **Lulus** / **Gagal** / **Belum diuji**. Untuk kasus yang gagal, tulis yang terjadi di kolom Actual.
Skenario disusun dengan bantuan AI. Pengujian dan isi kolom Actual, Status, dan Penguji dikerjakan sendiri.

**Persiapan:**

1. Siapkan dua browser: **A** = jendela biasa, **B** = jendela penyamaran (incognito). Cookie keduanya terpisah.
2. "Password uji" adalah password pengembangan di komentar `db/sql/01_akun_laporan.sql`.
3. Jalankan kasus berurutan dari atas. Akun uji dibuat di W19-11 dan dihapus di W19-22.
4. Query yang dipakai di pgAdmin:

   ```sql
   -- Q1: sesi yang tersimpan
   SELECT s.id_sesi, p.email, s.dibuat_pada, s.kedaluwarsa_pada
   FROM sesi s JOIN pengguna p ON p.id_pengguna = s.id_pengguna ORDER BY s.dibuat_pada DESC;

   -- Q2: bentuk password di basis data
   SELECT id_pengguna, email, left(password_hash, 4) AS awalan, length(password_hash) AS panjang
   FROM pengguna WHERE peran <> 'pelanggan' ORDER BY id_pengguna;

   -- Q3: buat sesi Dewi kedaluwarsa
   UPDATE sesi SET kedaluwarsa_pada = dibuat_pada + interval '1 second'
   WHERE id_pengguna = (SELECT id_pengguna FROM pengguna WHERE email = 'dewi.dapur@yourfoodoo.id');

   -- Q4: pengeluaran terbaru
   SELECT * FROM pengeluaran_operasional ORDER BY id_pengeluaran DESC LIMIT 5;
   ```

## A. Autentikasi (B.1)

| ID | Skenario | Langkah | Input | Expected | Actual | Status | Penguji |
| --- | --- | --- | --- | --- | --- | --- | --- |
| B1-01 | Login admin | 1) Browser A: buka `/masuk`<br>2) Isi form, klik Masuk | Email: `tian.sakara@yourfoodoo.id`<br>Password: password uji | Masuk ke `/admin`. Menu samping menampilkan "Masuk sebagai: Tian Sakara" | Sesuai | Lulus | Willy |
| B1-02 | Login staf dapur | Seperti B1-01, di browser B | Email: `dewi.dapur@yourfoodoo.id`<br>Password: password uji | Masuk ke `/dapur`, bukan `/admin` | Sesuai | Lulus | Willy |
| B1-03 | Password salah | 1) Browser B: klik Keluar<br>2) Isi form, klik Masuk | Email: `dewi.dapur@yourfoodoo.id`<br>Password: `salah12345` | Pesan "Email atau password salah". Email tetap terisi, password kosong. Cek DB (Q1): tidak ada baris sesi baru untuk Dewi | Sesuai | Lulus | Willy |
| B1-04 | Email tidak terdaftar | Seperti B1-03 | Email: `tidak.ada@yourfoodoo.id`<br>Password: `salah12345` | Pesannya persis sama dengan B1-03, jadi orang luar tidak tahu email mana yang terdaftar | Sesuai | Lulus | Willy |
| B1-05 | Akun pelanggan mencoba login | Seperti B1-03 | Email: `bagus.prasetyo21@gmail.com`<br>Password: `salah12345` | Pesannya persis sama dengan B1-03 | Sesuai | Lulus | Willy |
| B1-06 | SQL injection (edge case: tanda kutip) | Seperti B1-03 | Email: `tian.sakara@yourfoodoo.id`<br>Password: `' OR '1'='1` | Pesan "Email atau password salah". Tidak masuk dan tidak ada galat SQL | Sesuai | Lulus | Willy |
| B1-07 | Semua kolom kosong (edge case: kosong) | Buka ulang `/masuk`, langsung klik Masuk | Semua kolom kosong | Browser menahan form dengan pesan bawaan pada kolom Email. Tidak pindah halaman | Sesuai | Lulus | Willy |
| B1-08 | Email huruf besar dan spasi | Browser B: isi form, klik Masuk | Email: `  DEWI.DAPUR@yourfoodoo.id  `<br>Password: password uji | Berhasil masuk ke `/dapur` | Sesuai | Lulus | Willy |
| B1-09 | Password tersimpan sebagai hash | Jalankan Q2 di pgAdmin | (tanpa input) | Ketiga akun staf: `awalan` = `$2b$` dan `panjang` = 60. Tidak ada password asli di tabel | Sesuai | Lulus | Willy |
| B1-10 | Isi cookie berbeda dengan isi basis data | 1) Browser A: F12 → Application → Cookies → `yf_sesi`<br>2) Jalankan Q1 | (tanpa input) | Cookie bertanda HttpOnly dan SameSite Lax. Isi cookie **tidak sama** dengan `id_sesi` (64 karakter, hash dari token). `kedaluwarsa_pada` = `dibuat_pada` + 8 jam | Sesuai | Lulus | Willy |
| B1-11 | Logout menghapus sesi di server | 1) Browser B: salin isi cookie `yf_sesi` ke Notepad<br>2) Klik Keluar<br>3) Jalankan Q1<br>4) Buka `/dapur` | (tanpa input) | Setelah Keluar tampil `/masuk`. Baris sesi Dewi hilang dari tabel. `/dapur` diarahkan ke `/masuk` | Sesuai | Lulus | Willy |
| B1-12 | Cookie lama dipakai lagi setelah logout | 1) Browser B: di F12, buat cookie `yf_sesi`<br>2) Buka `/dapur` | Nilai cookie: salinan dari B1-11 | Tetap diarahkan ke `/masuk`. Cookie curian tidak berguna setelah pemiliknya logout | Sesuai | Lulus | Willy |
| B1-13 | Sesi kedaluwarsa | 1) Browser B: masuk sebagai Dewi<br>2) Jalankan Q3<br>3) Muat ulang halaman | (tanpa input) | Diarahkan ke `/masuk` | Sesuai | Lulus | Willy |
| B1-14 | Sudah login membuka `/masuk` | Browser A (admin): ketik `/masuk` di address bar | (tanpa input) | Langsung diarahkan ke `/admin`, form login tidak tampil | Sesuai | Lulus | Willy |

## B. Hak akses (B.2)

| ID | Skenario | Langkah | Input | Expected | Actual | Status | Penguji |
| --- | --- | --- | --- | --- | --- | --- | --- |
| B2-01 | Halaman dibuka tanpa login | Browser B (sudah keluar): buka satu per satu | `/admin`<br>`/admin/staf`<br>`/admin/pengeluaran`<br>`/dapur` | Keempatnya diarahkan ke `/masuk` | Sesuai | Lulus | Willy |
| B2-02 | Staf dapur membuka halaman admin | 1) Browser B: masuk sebagai Dewi<br>2) Buka satu per satu<br>3) Klik "Ke beranda saya" | `/admin`<br>`/admin/staf`<br>`/admin/pengeluaran` | Ketiganya diarahkan ke `/tidak-berhak`, yang menyebut nama Dewi Anggraini. Tombolnya membuka `/dapur` | Sesuai | Lulus | Willy |
| B2-03 | Admin membuka halaman dapur | Browser A: buka `/dapur` | (tanpa input) | Halaman tampil normal (admin boleh melihat) | Sesuai | Lulus | Willy |
| B2-04 | Cookie palsu | 1) Browser B: klik Keluar<br>2) Di F12, buat cookie `yf_sesi`<br>3) Buka `/admin` | Nilai cookie: `palsu123` | Diarahkan ke `/masuk`. Cookie asal isi tidak cukup untuk masuk | Sesuai | Lulus | Willy |
| B2-05 | Server Action tanpa sesi | 1) Browser A tab 1: buka `/admin/pengeluaran/baru`, isi form, **jangan** disimpan<br>2) Tab 2: klik Keluar<br>3) Tab 1: klik Simpan pengeluaran | Tanggal: hari ini<br>Kategori: Utilitas<br>Deskripsi: `Uji tanpa sesi`<br>Nominal: `1000` | Diarahkan ke `/masuk`. Cek DB (Q4): tidak ada baris "Uji tanpa sesi" | Sesuai | Lulus | Willy |
| B2-06 | Server Action dengan role salah | 1) Browser A: masuk sebagai admin<br>2) Tab 1: isi form seperti B2-05, **jangan** disimpan<br>3) Tab 2: Keluar, lalu masuk sebagai Dewi<br>4) Tab 1: klik Simpan pengeluaran | Deskripsi: `Uji role salah`<br>Kolom lain seperti B2-05 | Diarahkan ke `/tidak-berhak`. Cek DB (Q4): tidak ada baris "Uji role salah" | Sesuai | Lulus | Willy |
| B2-07 | Endpoint JSON tanpa login | Browser B (hapus cookie `yf_sesi` dulu): buka URL | `/api/pesanan/YF-261024-002/tagihan` | Tampil `{"galat":"Silakan masuk terlebih dahulu."}`. Di F12 → Network statusnya 401 | Sesuai | Lulus | Willy |
| B2-08 | Endpoint JSON dengan role salah, lalu role benar | 1) Browser A (masih Dewi): buka URL<br>2) Keluar, masuk sebagai admin, buka lagi | URL sama dengan B2-07 | Sebagai Dewi: 403 `{"galat":"Anda tidak berhak mengakses data ini."}`. Sebagai admin: 422 `{"galat":"Pesanan sudah lunas."}`, artinya lolos pemeriksaan role dan data pesanannya dibaca | Sesuai | Lulus | Willy |

## C. Daftar akun staf (W-19)

| ID | Skenario | Langkah | Input | Expected | Actual | Status | Penguji |
| --- | --- | --- | --- | --- | --- | --- | --- |
| W19-01 | Siapa yang tampil di daftar | Browser A (admin): buka `/admin/staf` | (tanpa input) | Tampil 3 akun: Tian Sakara (Admin, bertanda "(Anda)"), Dewi Anggraini, dan Rahma Aulia (Staf dapur). Tidak ada akun pelanggan | Sesuai | Lulus | Willy |
| W19-02 | Tombol di baris akun sendiri | Lihat baris Tian Sakara | (tanpa input) | Hanya ada tombol Ubah. Baris lain punya Ubah, Nonaktifkan, dan Hapus | Sesuai | Lulus | Willy |
| W19-03 | Tampilan di layar HP | F12 → mode HP, lebar 360px | (tanpa input) | Halaman tidak bergeser ke samping. Email tampil di bawah nama, dan semua tombol terlihat | Sesuai | Lulus | Willy |

## D. Tambah dan ubah akun staf

| ID | Skenario | Langkah | Input | Expected | Actual | Status | Penguji |
| --- | --- | --- | --- | --- | --- | --- | --- |
| W19-04 | Nama hanya spasi (edge case: spasi saja) | 1) Klik Tambah akun<br>2) Isi form, klik Simpan akun | Nama: `"     "` (5 spasi)<br>Kolom lain seperti W19-11 | Pesan "Nama wajib diisi.". Tidak tersimpan | Sesuai | Lulus | Willy |
| W19-05 | Format email salah | Seperti W19-04 | Email: `uji@dapur`<br>Kolom lain seperti W19-11 | Pesan "Format email tidak valid, contoh: nama@yourfoodoo.id." | Sesuai | Lulus | Willy |
| W19-06 | Password kurang dari 8 karakter | Seperti W19-04 | Password dan konfirmasi: `abc1234` (7)<br>Kolom lain seperti W19-11 | Pesan "Password minimal 8 karakter." | Sesuai | Lulus | Willy |
| W19-07 | Password tanpa angka, lalu tanpa huruf | Seperti W19-04, dua kali | 1) `abcdefgh`<br>2) `12345678` | 1) "Password harus memuat minimal satu angka."<br>2) "Password harus memuat minimal satu huruf." | Sesuai | Lulus | Willy |
| W19-08 | Password terlalu panjang (edge case: teks panjang) | Seperti W19-04 | Password dan konfirmasi: 72 huruf `a` + `1` (73)<br>Kolom lain seperti W19-11 | Pesan "Password paling banyak 72 karakter (emoji dan huruf beraksen dihitung lebih dari satu)." | Sesuai | Lulus | Willy |
| W19-09 | Konfirmasi password berbeda | Seperti W19-04 | Password: `UjiStaf123`<br>Konfirmasi: `UjiStaf124` | Pesan "Konfirmasi password tidak sama." | Sesuai | Lulus | Willy |
| W19-10 | Email kembar (edge case: data duplikat) | Seperti W19-04 | Nama: `Uji Kembar`<br>Email: `DEWI.DAPUR@yourfoodoo.id`<br>Peran: Admin<br>Password: `UjiStaf123` (dua kali)<br>Akun aktif: tidak dicentang | Pesan "Email sudah dipakai akun lain." walau huruf besar. Nama, email, peran Admin, dan centang yang mati tetap seperti isian. Kedua kolom password kosong lagi | Sesuai | Lulus | Willy |
| W19-11 | Tambah akun valid | Isi form, klik Simpan akun | Nama: `Uji Staf`<br>Email: `uji.staf@yourfoodoo.id`<br>Peran: Staf dapur<br>Password: `UjiStaf123` (dua kali)<br>Akun aktif: dicentang | Kembali ke daftar dengan pesan "Data berhasil ditambahkan.". Akun tampil berstatus Aktif. Q2: awalan `$2b$`, panjang 60 | Sesuai | Lulus | Willy |
| W19-12 | Akun baru bisa login | Browser B: masuk dengan akun baru | Email: `uji.staf@yourfoodoo.id`<br>Password: `UjiStaf123` | Masuk ke `/dapur` | Sesuai | Lulus | Willy |
| W19-13 | Ubah nama tanpa mengganti password (edge case: tanda kutip) | 1) Browser A: klik Ubah pada akun Uji Staf<br>2) Ganti nama, kosongkan password, simpan<br>3) Browser B: muat ulang | Nama: `O'Neil <b>Uji</b>` | Pesan "Data berhasil diubah.". Nama tampil persis seperti yang diketik, tidak menjadi huruf tebal. Browser B tetap masuk | Sesuai | Lulus | Willy |
| W19-14 | Ganti password mengeluarkan akun | 1) Browser A: ubah password akun uji<br>2) Browser B: muat ulang<br>3) Masuk dengan password lama, lalu yang baru | Password baru: `UjiBaru456` (dua kali) | Browser B diarahkan ke `/masuk`. Password lama: "Email atau password salah". Password baru: berhasil masuk | Sesuai | Lulus | Willy |
| W19-15 | Ubah peran mengeluarkan akun | 1) Browser A: ubah peran akun uji<br>2) Browser B: muat ulang, lalu masuk lagi<br>3) Browser A: kembalikan ke Staf dapur | Peran: Admin | Browser B diarahkan ke `/masuk`. Setelah masuk lagi, akun uji membuka `/admin` | Sesuai | Lulus | Willy |
| W19-16 | Id tidak sah atau milik pelanggan | Browser A: buka URL satu per satu | `/admin/staf/99999/ubah`<br>`/admin/staf/abc/ubah`<br>`/admin/staf/5/ubah` (Bagus, pelanggan) | Ketiganya menampilkan "Halaman ini belum tersedia", bukan halaman galat | Sesuai | Lulus | Willy |

## E. Nonaktifkan dan hapus akun staf

| ID | Skenario | Langkah | Input | Expected | Actual | Status | Penguji |
| --- | --- | --- | --- | --- | --- | --- | --- |
| W19-17 | Menonaktifkan akun sendiri | 1) Browser A: klik Ubah pada Tian Sakara<br>2) Hapus centang "Akun aktif", simpan | (tanpa input) | Pesan "Anda tidak bisa menonaktifkan akun Anda sendiri.". Tian tetap aktif | Sesuai | Lulus | Willy |
| W19-18 | Admin aktif terakhir diturunkan perannya | 1) Pastikan akun uji sudah kembali menjadi Staf dapur<br>2) Ubah Tian Sakara, simpan | Peran: Staf dapur | Pesan "Akun ini admin aktif terakhir. Tambahkan admin lain dulu sebelum menonaktifkan atau mengubah perannya.". Tian tetap Admin | Sesuai | Lulus | Willy |
| W19-19 | Nonaktifkan akun yang sedang masuk | 1) Browser B: masuk dengan akun uji<br>2) Browser A: klik Nonaktifkan pada akun uji<br>3) Browser B: muat ulang, lalu coba masuk lagi | Password: `UjiBaru456` | Toast "Akun dinonaktifkan dan dikeluarkan dari semua perangkat.". Browser B diarahkan ke `/masuk`, dan login ditolak dengan "Email atau password salah" | Sesuai | Lulus | Willy |
| W19-20 | Aktifkan kembali | 1) Browser A: klik Aktifkan<br>2) Browser B: masuk lagi | Password: `UjiBaru456` | Toast "Akun diaktifkan.". Login berhasil | Sesuai | Lulus | Willy |
| W19-21 | Hapus akun yang sudah menjadi pencatat | Browser A: klik Hapus pada Dewi Anggraini, lalu Hapus di dialog | (tanpa input) | Toast "Akun ini sudah dipakai sebagai pencatat sehingga tidak bisa dihapus. Gunakan tombol Nonaktifkan.". Dewi tetap ada | Sesuai | Lulus | Willy |
| W19-22 | Hapus akun yang sedang masuk | 1) Browser A: klik Hapus pada akun uji, lalu Hapus di dialog<br>2) Browser B: muat ulang<br>3) Jalankan Q1 dan Q2 | (tanpa input) | Dialog berjudul "Hapus akun …?". Toast "Akun berhasil dihapus.". Browser B diarahkan ke `/masuk`. Akun dan sesinya hilang dari tabel | Sesuai | Lulus | Willy |

## F. Perbaikan modul Pengeluaran (W-16)

| ID | Skenario | Langkah | Input | Expected | Actual | Status | Penguji |
| --- | --- | --- | --- | --- | --- | --- | --- |
| W16-16 | Bulan tidak masuk akal di URL | Browser A: buka URL satu per satu | `/admin/pengeluaran?bulan=0000-01`<br>`/admin/pengeluaran?bulan=2026-13` | Halaman tampil dengan bulan ini. Sebelum diperbaiki, `0000-01` menampilkan halaman galat | Sesuai | Lulus | Willy |

## Pengingat checklist edge case

- [x] Isian kosong (B1-07)
- [x] Spasi saja (W19-04)
- [x] Teks sangat panjang (W19-08)
- [x] Tanda kutip `'` dan `"` (B1-06, W19-13)
- [x] Data duplikat (W19-10)
- [x] URL dibuka tanpa login dan dengan role salah (B2-01, B2-02)
- [x] Server Action dan endpoint JSON, bukan hanya halaman (B2-05 sampai B2-08)
