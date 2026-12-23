# Konvensi Tim — Kelompok 4

Ringkasan Bagian C dan D dokumen Tugas 5. Bila ada perbedaan, dokumen Tugas 5 yang berlaku.

## Alur kerja Git

1. Selalu mulai dari branch modulmu: `git switch feature/<nama>-<modul>` lalu `git pull`.
2. Ambil perubahan terbaru dari dev sebelum mengerjakan fitur baru: `git merge origin/dev`.
3. Commit kecil dan rutin sepanjang minggu (riwayat commit menjadi bukti faktor kontribusi; commit menumpuk di malam tenggat dinilai negatif).
4. Push, lalu buka pull request ke `dev`. Minta satu anggota lain mereviu.
5. `dev` digabung ke `main` hanya saat demo atau rilis, oleh PJM fase berjalan.

<!-- [AI] prompt: "Tulis AGENTS.md, docs/POLA-CRUD.md, dan README.md yang menjadi aturan bersama agar keempat modul dibangun dengan pola, tampilan, dan konvensi yang sama." -->
Aturan tambahan Tugas 7:

- Setiap anggota minimal **5 commit bermakna** di branch modulnya, tersebar di beberapa hari (bukan satu malam).
  Satu commit = satu perubahan yang bisa dijelaskan, misalnya "feat: form tambah supplier dengan validasi Zod".
- Agent AI **tidak boleh commit atau push atas inisiatif sendiri**. Setiap commit dilakukan atas nama anggota pemilik modul,
  setelah ia menjalankan, memeriksa, dan memahami kodenya.

## Pesan commit

Awalan wajib, deskripsi bahasa Indonesia:

```
feat: simpan pesanan dengan kunci baris kuota
fix: kalender masih menampilkan tanggal kurang dari H-2
docs: perbarui README cara menjalankan lokal
test: uji potong stok saat stok kurang
```

## Penamaan

| Objek | Aturan | Contoh |
| --- | --- | --- |
| Tabel, kolom | snake_case, bahasa Indonesia, tunggal | `detail_pesanan`, `stok_saat_ini` |
| Primary key | `id_<entitas>` | `id_pesanan` |
| Foreign key | sama dengan PK yang dirujuk, atau nama peran | `id_kue`, `dicatat_oleh` |
| Constraint, index | `ck_`, `uq_`, `fk_`, `idx_` + tabel + arti | `ck_pesanan_kirim` |
| Objek skema Drizzle | camelCase | `export const detailPesanan = pgTable('detail_pesanan', …)` |
| Variabel | camelCase; boolean diawali `sudah`/`ada`/`bisa` | `stokTersedia`, `sudahLunas` |
| Fungsi | camelCase diawali kata kerja; baca data `ambil…` | `buatPesanan()`, `ambilJadwalProduksi()` |
| Konstanta | UPPER_SNAKE_CASE | `KUOTA_DEFAULT = 15` |
| Komponen React | PascalCase, file kebab-case | `KartuKue` di `kartu-kue.tsx` |
| Rute, folder | kebab-case | `app/admin/laporan/laba-bersih/page.tsx` |
| Aturan bisnis | ditulis di modul pemiliknya, dengan kode aturan di komentar | `// AB-04` |
| Kode dokumen | prefiks + tanggal + urut 3 digit | `YF-261114-004`, `PO-2611-003` |

## Menulis ke tabel milik orang lain

Boleh membaca tabel mana pun. Menulis ke tabel milik anggota lain hanya lewat fungsi yang disediakan pemiliknya:

| Kebutuhan | Fungsi | Pemilik |
| --- | --- | --- |
| Ubah status pesanan | `ubahStatusPesanan(tx, idPesanan, statusBaru)` | Jiyad |
| Ubah stok bahan (`bahan_baku.stok_saat_ini`) | `ubahStokBahan(tx, idBahan, selisih)` | Gerry |
| Catat mutasi stok (`riwayat_stok`), memanggil `ubahStokBahan()` | `catatMutasiStok(tx, idBahan, jumlah, jenis, sumber)` dengan `sumber = { dicatatOleh, idPesanan?, idPembelian?, keterangan? }` | Adelio |
| Kebutuhan bahan dari pesanan | `ambilKebutuhanBahan(tanggalMulai)` | Jiyad |
| Sesi dan peran | `wajibPeran(...peran)`, `wajibPeranApi(...peran)`, `wajibPelangganLengkap(lanjut)`, `ambilPenggunaMasuk()` (lihat bagian berikut) | Willy |

<!-- [AI] prompt: "Tulis AGENTS.md, docs/POLA-CRUD.md, dan README.md yang menjadi aturan bersama agar keempat modul dibangun dengan pola, tampilan, dan konvensi yang sama." -->
`tx` adalah objek transaksi Drizzle (tipe `Transaksi` dari `@/lib/db`), sehingga perubahan stok ikut
dibatalkan bila langkah lain dalam transaksi yang sama gagal. `selisih` dan `jumlah` bernilai positif untuk
stok masuk dan negatif untuk stok keluar.

<!-- [AI] prompt: "Buat wajibPeran dan wajibPeranApi sesuai kontrak, proxy.ts yang menyaring /admin dan /dapur tanpa cookie sesi, halaman /tidak-berhak, tombol keluar dan nama pengguna di layout, lalu pasang wajibPeran di setiap halaman dan aksi modul Pengeluaran." · Tugas 8 · Willy -->
## Autentikasi dan hak akses

<!-- [AI] prompt: "Siapkan basis data yourfoodoo_uji dari nol dengan skrip persiapan, jalankan tsc, lint, dan build, lalu perbarui README, AGENTS.md, dan CONTRIBUTING.md hanya di bagian yang tidak lagi sesuai dengan sistem, dan tulis daftar uji revisi di docs/uji/revisi-dosen.md dengan kolom hasil kosong."
     Revisi dosen · Willy -->
Sebelum memakai, jalankan `db/sql/06_sesi.sql` dan `db/sql/09_bukti_transfer.sql` di basis data lokalmu, lalu `npm install`.
Setiap halaman dan setiap Server Action di `/admin` dan `/dapur` wajib mengecek peran sendiri, di baris paling atas.

Halaman (`page.tsx`):

```tsx
import { wajibPeran } from '@/lib/auth';

export default async function HalamanDaftarKue() {
  await wajibPeran('admin'); // boleh lebih dari satu: wajibPeran('admin', 'staf_dapur')
  const daftar = await ambilDaftarKue();
  // ...
}
```

Server Action (`actions.ts`), di luar `try/catch`:

```ts
export async function tambahPenyesuaian(_stateSebelum: HasilAksi, formData: FormData): Promise<HasilAksi> {
  const staf = await wajibPeran('staf_dapur');
  // ... validasi Zod ...
  try {
    // dicatatOleh: staf.idPengguna  → dari sesi, bukan dari form
  } catch (e) { /* ... */ }
}
```

Route Handler (`route.ts`, endpoint JSON):

```ts
import { wajibPeranApi } from '@/lib/auth';

export async function GET() {
  const hasil = await wajibPeranApi('admin');
  if (hasil instanceof Response) return hasil; // 401 belum masuk, 403 tidak berhak
  return Response.json({ dibukaOleh: hasil.nama });
}
```

<!-- [AI] prompt: "Perbarui README dengan variabel lingkungan Google OAuth, cara membuat OAuth Client untuk localhost, akun uji pelanggan, dan bagian Putaran integrasi berisi lima putaran beserta integratornya, lalu jalankan lint dan build."
     Tugas 9 · Willy -->
Halaman dan aksi pelanggan (Tugas 9). Pelanggan masuk dengan Google (admin dan staf juga bisa); akun pelanggan dibuat otomatis tanpa nomor
WhatsApp dan alamat, jadi pilih penjaga sesuai kebutuhan halaman:

```tsx
import { wajibPeran, wajibPelangganLengkap } from '@/lib/auth';

// Cukup login sebagai pelanggan, misalnya /pesanan
const pelanggan = await wajibPeran('pelanggan');

// Butuh no_hp dan alamat, misalnya /checkout dan unggah bukti bayar.
// Tanpa sesi → /masuk?lanjut=/checkout; bukan pelanggan → /tidak-berhak;
// profil belum lengkap → /profil?lanjut=/checkout (setelah disimpan kembali ke /checkout).
const pemesan = await wajibPelangganLengkap('/checkout');
```

Di Server Action, panggil fungsi yang sama di baris paling atas. Untuk id pelanggan pada pesanan, pakai
`pemesan.idPengguna` dari hasil fungsi ini, bukan dari form. Saat menangkap galat di Route Handler, catat
detailnya dengan `catatGalat('konteks', e)` dari `@/lib/log` dan kembalikan pesan umum ke pengguna.

Cara menguji: buka URL-nya tanpa login (harus ke `/masuk`), lalu dengan peran yang salah (harus ke `/tidak-berhak`).

## Komentar kode bantuan AI (Buku Panduan Bab 8)

Setiap blok kode atau SQL yang dibantu AI wajib diberi komentar prompt **tepat di atas bloknya**. Tanpa komentar, komponen terkait bernilai 0 untuk seluruh kelompok.

<!-- [AI] prompt: "Tulis AGENTS.md, docs/POLA-CRUD.md, dan README.md yang menjadi aturan bersama agar keempat modul dibangun dengan pola, tampilan, dan konvensi yang sama." -->
Mulai Tugas 7, kalimat prompt ditulis **persis** seperti yang diberikan ke AI, di dalam tanda kutip.
Jangan meringkas atau mengubah kalimatnya. Satu prompt boleh menghasilkan banyak blok; setiap blok tetap diberi komentar yang sama.

```ts
// [AI] prompt: "Buatkan Server Action yang mengunci baris kuota_harian lalu menyimpan pesanan bila slot masih ada."
export async function buatPesanan(data: DataCheckout) { … }
```

File hasil generator (create-next-app, shadcn CLI, drizzle-kit pull) bukan tulisan AI: cukup satu baris di atas file,
misalnya `// Dibuat oleh shadcn CLI (bukan AI).`. Bagian yang kemudian diubah dengan bantuan AI tetap diberi komentar `[AI]`.

```sql
-- [AI] prompt: buatkan CREATE TABLE pesanan dengan CHECK status dan FK ke kuota_harian
-- Pemilik tabel: Muhammad Jiyad Al Islamy Putra Liony (23083000162) · Modul Katalog & Pemesanan
CREATE TABLE pesanan ( … );
```

Pemilik modul wajib menguji blok tersebut dengan kasus uji sendiri dan mampu menjelaskannya tanpa AI.

## Rahasia

Jangan commit `.env` atau `.env.local`. Yang di-commit hanya `.env.example`.
