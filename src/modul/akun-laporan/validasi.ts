import { z } from 'zod';
import { hariIniWIB } from '@/lib/util/waktu-wib';

// [AI] prompt: "Periksa skema Drizzle tabel pengeluaran_operasional dan pengguna terhadap db/sql/01_akun_laporan.sql, lalu buat skema validasi Zod untuk form pengeluaran operasional di src/modul/akun-laporan/validasi.ts."
// Nilai kategori yang sah, sama persis dengan CHECK ck_pengeluaran_kategori di basis data
// (keputusan klien Tugas 5 L.3 no. 5: hanya dua kategori).
export const NILAI_KATEGORI_PENGELUARAN = ['utilitas', 'transportasi'] as const;

// [AI] prompt: "Periksa skema Drizzle tabel pengeluaran_operasional dan pengguna terhadap db/sql/01_akun_laporan.sql, lalu buat skema validasi Zod untuk form pengeluaran operasional di src/modul/akun-laporan/validasi.ts."
export type KategoriPengeluaran = (typeof NILAI_KATEGORI_PENGELUARAN)[number];

// [AI] prompt: "Periksa skema Drizzle tabel pengeluaran_operasional dan pengguna terhadap db/sql/01_akun_laporan.sql, lalu buat skema validasi Zod untuk form pengeluaran operasional di src/modul/akun-laporan/validasi.ts."
// Label yang dilihat admin di form, filter, dan badge tabel.
export const KATEGORI_PENGELUARAN: Record<KategoriPengeluaran, string> = {
  utilitas: 'Utilitas (gas, listrik, air)',
  transportasi: 'Transportasi (kurir, ambil barang)',
};

// [AI] prompt: "Periksa skema Drizzle tabel pengeluaran_operasional dan pengguna terhadap db/sql/01_akun_laporan.sql, lalu buat skema validasi Zod untuk form pengeluaran operasional di src/modul/akun-laporan/validasi.ts."
// Batas atas nominal satu transaksi, mencegah salah ketik nol berlebih.
export const NOMINAL_MAKSIMUM = 100_000_000;

// [AI] prompt: "Periksa skema Drizzle tabel pengeluaran_operasional dan pengguna terhadap db/sql/01_akun_laporan.sql, lalu buat skema validasi Zod untuk form pengeluaran operasional di src/modul/akun-laporan/validasi.ts."
// Skema form pengeluaran. Dipakai dua kali: di browser (onSubmit) agar admin cepat tahu salahnya,
// dan di Server Action agar data tetap aman walaupun validasi browser dilewati.
// `abort: true` menghentikan pemeriksaan berikutnya, jadi isian kosong hanya memunculkan satu pesan.
export const skemaPengeluaran = z.object({
  tanggal: z
    .string()
    .trim()
    .min(1, { error: 'Tanggal wajib diisi.', abort: true })
    .pipe(z.iso.date({ error: 'Format tanggal tidak valid.' })) // menolak juga 2026-02-30
    // String YYYY-MM-DD bisa dibandingkan langsung. hariIniWIB() dipanggil saat validasi,
    // bukan saat file dimuat, supaya server yang menyala berhari-hari tetap memakai tanggal terbaru.
    .refine((tanggal) => tanggal <= hariIniWIB(), { error: 'Tanggal tidak boleh di masa depan.' }),
  kategori: z.enum(NILAI_KATEGORI_PENGELUARAN, { error: 'Pilih kategori.' }),
  deskripsi: z
    .string()
    .trim() // "   " menjadi "" sehingga ditolak oleh min(3)
    .min(3, { error: 'Deskripsi minimal 3 karakter.' })
    .max(255, { error: 'Deskripsi paling banyak 255 karakter.' }),
  // Regex dulu agar "13.000", "-5000", "1e5", dan "22000,50" ditolak, bukan diam-diam diubah
  // menjadi angka lain oleh Number(). Setelah lolos baru diubah ke number dan dicek rentangnya.
  nominal: z
    .string()
    .trim()
    .min(1, { error: 'Nominal wajib diisi.', abort: true })
    .regex(/^\d+$/, { error: 'Nominal hanya angka bulat tanpa titik atau koma, misalnya 22000.', abort: true })
    .transform((teks) => Number(teks))
    .pipe(
      z
        .number()
        .min(1, { error: 'Nominal harus Rp1 sampai Rp100.000.000.' })
        .max(NOMINAL_MAKSIMUM, { error: 'Nominal harus Rp1 sampai Rp100.000.000.' }),
    ),
});

// [AI] prompt: "Periksa skema Drizzle tabel pengeluaran_operasional dan pengguna terhadap db/sql/01_akun_laporan.sql, lalu buat skema validasi Zod untuk form pengeluaran operasional di src/modul/akun-laporan/validasi.ts."
// Data setelah lolos validasi: { tanggal: string, kategori: 'utilitas' | 'transportasi', deskripsi: string, nominal: number }
export type DataPengeluaran = z.infer<typeof skemaPengeluaran>;

// [AI] prompt: "Buat halaman /admin/pengeluaran/[id]/ubah yang memuat data pengeluaran dari basis data ke form, serta Server Action ubahPengeluaran."
// Batas kolom INTEGER PostgreSQL. Id di atas ini tidak mungkin ada dan akan membuat query galat.
export const ID_MAKSIMUM = 2_147_483_647;

// [AI] prompt: "Buat halaman /admin/pengeluaran/[id]/ubah yang memuat data pengeluaran dari basis data ke form, serta Server Action ubahPengeluaran."
// Id datang dari URL (/admin/pengeluaran/abc/ubah) atau dari form, jadi bisa berisi apa saja.
// Hasil null berarti "tidak ditemukan", bukan galat server.
export function ubahKeIdPengeluaran(nilai: string | number): number | null {
  const teks = String(nilai);
  if (!/^\d+$/.test(teks)) return null;
  const id = Number(teks);
  return id >= 1 && id <= ID_MAKSIMUM ? id : null;
}

// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
// Dipakai form login dan form akun staf, supaya email yang disimpan dan yang dicari dibersihkan dengan cara sama.
const isianEmail = z
  .string()
  .trim()
  .toLowerCase() // email disimpan huruf kecil, jadi "Dewi.Dapur@..." tetap cocok
  .min(1, { error: 'Email wajib diisi.', abort: true })
  .max(100, { error: 'Email paling banyak 100 karakter.', abort: true })
  .pipe(z.email({ error: 'Format email tidak valid, contoh: nama@yourfoodoo.id.' }));

// [AI] prompt: "Buat halaman /masuk dan Server Action masuk yang memeriksa email dan password dengan bcrypt, membuat sesi di tabel sesi dengan token acak di cookie HttpOnly berumur 8 jam, serta aksi keluar yang menghapus sesi dan cookie."
//   Tugas 8 · Willy
// Skema form login (W-02), dipakai di browser dan di server. Password hanya dicek "terisi": aturan panjang dan
// isinya berlaku saat akun dibuat, dan di sini hanya akan membantu penebak. Password tidak di-trim karena
// spasi boleh menjadi bagian password.
export const skemaMasuk = z.object({
  email: isianEmail,
  password: z.string().min(1, { error: 'Password wajib diisi.' }),
});

// [AI] prompt: "Buat query dan halaman daftar akun staf di /admin/staf sesuai wireframe W-19 yang hanya menampilkan akun admin dan staf dapur dan hanya bisa dibuka admin."
//   Tugas 8 · Willy
// Peran yang dikelola di halaman Akun staf (W-19). 'pelanggan' tidak termasuk: akunnya dibuat lewat login Google.
export const NILAI_PERAN_STAF = ['admin', 'staf_dapur'] as const;

// [AI] prompt: "Buat query dan halaman daftar akun staf di /admin/staf sesuai wireframe W-19 yang hanya menampilkan akun admin dan staf dapur dan hanya bisa dibuka admin."
//   Tugas 8 · Willy
export type PeranStafDikelola = (typeof NILAI_PERAN_STAF)[number];

// [AI] prompt: "Buat query dan halaman daftar akun staf di /admin/staf sesuai wireframe W-19 yang hanya menampilkan akun admin dan staf dapur dan hanya bisa dibuka admin."
//   Tugas 8 · Willy
// Label yang dilihat admin di tabel dan form.
export const LABEL_PERAN_STAF: Record<PeranStafDikelola, string> = {
  admin: 'Admin',
  staf_dapur: 'Staf dapur',
};

// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
// Aturan password baru. Teks kosong diloloskan di sini karena pada form ubah berarti "password tidak diganti";
// form tambah menolak kosong lebih dulu. Semua aturan diperiksa sekaligus agar admin langsung tahu semua kekurangannya.
const isianPassword = z
  .string()
  .refine((teks) => teks === '' || teks.length >= 8, { error: 'Password minimal 8 karakter.' })
  // bcrypt hanya membaca 72 byte pertama dan mengabaikan sisanya. Yang dihitung byte, karena huruf beraksen
  // dan emoji memakai lebih dari satu byte.
  .refine((teks) => new TextEncoder().encode(teks).length <= 72, {
    error: 'Password paling banyak 72 karakter (emoji dan huruf beraksen dihitung lebih dari satu).',
  })
  .refine((teks) => teks === '' || /[A-Za-z]/.test(teks), { error: 'Password harus memuat minimal satu huruf.' })
  .refine((teks) => teks === '' || /[0-9]/.test(teks), { error: 'Password harus memuat minimal satu angka.' });

// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
const isianStaf = z.object({
  nama: z
    .string()
    .trim()
    .min(1, { error: 'Nama wajib diisi.', abort: true })
    .min(3, { error: 'Nama minimal 3 karakter.' })
    .max(100, { error: 'Nama paling banyak 100 karakter.' }),
  email: isianEmail,
  peran: z.enum(NILAI_PERAN_STAF, { error: 'Pilih peran admin atau staf dapur.' }),
  password: isianPassword,
  konfirmasiPassword: z.string(),
  // Checkbox yang dicentang mengirim 'true'; yang tidak dicentang tidak dikirim sama sekali, jadi dianggap 'false'.
  statusAktif: z
    .enum(['true', 'false'], { error: 'Status tidak valid.' })
    .default('false')
    .transform((teks) => teks === 'true'),
});

// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
const cekPasswordSama = (data: { password: string; konfirmasiPassword: string }) =>
  data.password === data.konfirmasiPassword;

// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
// Tanpa `when`, Zod melewati pengecekan ini selama ada kolom lain yang salah (misalnya nama kosong), sehingga
// admin baru tahu konfirmasinya salah pada percobaan kedua.
const OPSI_PASSWORD_SAMA: Parameters<typeof isianStaf.refine>[1] = {
  error: 'Konfirmasi password tidak sama.',
  path: ['konfirmasiPassword'],
  when: (payload) =>
    isianStaf.pick({ password: true, konfirmasiPassword: true }).safeParse(payload.value).success,
};

// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
// Form ubah: password boleh kosong (tidak diganti).
export const skemaUbahStaf = isianStaf.refine(cekPasswordSama, OPSI_PASSWORD_SAMA);

// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
// Form tambah: sama, tetapi password wajib diisi (ck_pengguna_login juga menolak staf tanpa password).
export const skemaTambahStaf = isianStaf
  .extend({ password: z.string().min(1, { error: 'Password wajib diisi.', abort: true }).pipe(isianPassword) })
  .refine(cekPasswordSama, OPSI_PASSWORD_SAMA);

// [AI] prompt: "Buat halaman /profil untuk melengkapi nama, nomor WhatsApp, alamat, dan patokan pelanggan dengan validasi server, fungsi wajibPelangganLengkap sesuai kontrak, serta perluas proxy dan layout toko untuk halaman pelanggan."
//   Tugas 9 · Willy
// Skema form profil pelanggan (/profil), dipakai di browser dan di Server Action.
export const skemaProfil = z.object({
  nama: z
    .string()
    .trim()
    .min(1, { error: 'Nama wajib diisi.', abort: true })
    .min(3, { error: 'Nama minimal 3 karakter.' })
    .max(100, { error: 'Nama paling banyak 100 karakter.' }),
  // Spasi dan tanda hubung dibuang dulu, karena orang biasa mengetik "0812-3456-7890".
  // Hanya 08… atau 628… yang diterima, agar tombol WhatsApp toko bisa membuka nomor ini.
  noHp: z
    .string()
    .transform((teks) => teks.replace(/[\s-]/g, ''))
    .pipe(
      z
        .string()
        .min(1, { error: 'Nomor WhatsApp wajib diisi.', abort: true })
        .regex(/^\d+$/, { error: 'Nomor WhatsApp hanya boleh angka, contoh: 081234567890.', abort: true })
        .regex(/^(08|628)/, { error: 'Nomor WhatsApp diawali 08 atau 628.', abort: true })
        .min(10, { error: 'Nomor WhatsApp 10 sampai 15 digit.' })
        .max(15, { error: 'Nomor WhatsApp 10 sampai 15 digit.' }), // sama dengan VARCHAR(15) kolom no_hp
    ),
  alamat: z
    .string()
    .trim()
    .min(1, { error: 'Alamat wajib diisi.', abort: true })
    .min(10, { error: 'Alamat minimal 10 karakter agar kurir bisa menemukannya.' })
    .max(500, { error: 'Alamat paling banyak 500 karakter.' }),
  // Opsional: kosong disimpan sebagai NULL oleh Server Action.
  patokanAlamat: z.string().trim().max(150, { error: 'Patokan paling banyak 150 karakter.' }),
});

// [AI] prompt: "Buat halaman /admin/laporan/penjualan dengan filter rentang tanggal ambil atau kirim, yang memakai query agregat COUNT, SUM, dan GROUP BY untuk jumlah pesanan, jumlah kue per rasa, dan nilai penjualan."
//   Tugas 9 · Willy
// Rentang laporan paling panjang 366 hari (satu tahun kabisat penuh), supaya satu permintaan tidak
// membuat server menjumlah data bertahun-tahun.
export const RENTANG_LAPORAN_MAKSIMUM_HARI = 366;

// [AI] prompt: "Buat halaman /admin/laporan/penjualan dengan filter rentang tanggal ambil atau kirim, yang memakai query agregat COUNT, SUM, dan GROUP BY untuk jumlah pesanan, jumlah kue per rasa, dan nilai penjualan."
//   Tugas 9 · Willy
// Jumlah hari dari awal sampai akhir, kedua tanggal ikut dihitung: 1–31 Okt = 31 hari.
// Dihitung di UTC agar tidak bergeser karena zona waktu atau pergantian jam.
export function hitungJumlahHari(awal: string, akhir: string): number {
  const keMilidetik = (tanggal: string) => {
    const [tahun, bulan, hari] = tanggal.split('-').map(Number);
    return Date.UTC(tahun, bulan - 1, hari);
  };
  return Math.round((keMilidetik(akhir) - keMilidetik(awal)) / 86_400_000) + 1;
}

// [AI] prompt: "Buat halaman /admin/laporan/penjualan dengan filter rentang tanggal ambil atau kirim, yang memakai query agregat COUNT, SUM, dan GROUP BY untuk jumlah pesanan, jumlah kue per rasa, dan nilai penjualan."
//   Tugas 9 · Willy
// Satu tanggal dari URL. z.iso.date() menolak tanggal yang tidak ada (2026-02-30), tetapi menerima tahun
// 0000 yang ditolak PostgreSQL, jadi tahun wajib diawali angka 1–9 (pelajaran dari perbaikan bulan 0000).
const tanggalLaporan = z
  .string()
  .trim()
  .min(1, { error: 'Tanggal wajib diisi.', abort: true })
  .regex(/^[1-9]\d{3}-\d{2}-\d{2}$/, { error: 'Format tanggal harus YYYY-MM-DD, misalnya 2026-12-01.', abort: true })
  .pipe(z.iso.date({ error: 'Tanggal tidak ada di kalender.' }));

// [AI] prompt: "Buat halaman /admin/laporan/penjualan dengan filter rentang tanggal ambil atau kirim, yang memakai query agregat COUNT, SUM, dan GROUP BY untuk jumlah pesanan, jumlah kue per rasa, dan nilai penjualan."
//   Tugas 9 · Willy
// Filter rentang laporan penjualan. Dipakai halaman /admin/laporan/penjualan dan ekspor CSV-nya,
// supaya keduanya menolak dan menerima isian yang sama. Galat rentang ditempel di kolom "akhir".
export const skemaFilterRentang = z
  .object({ awal: tanggalLaporan, akhir: tanggalLaporan })
  .refine((f) => f.awal <= f.akhir, {
    error: 'Tanggal akhir tidak boleh sebelum tanggal awal.',
    path: ['akhir'],
    abort: true,
  })
  .refine((f) => hitungJumlahHari(f.awal, f.akhir) <= RENTANG_LAPORAN_MAKSIMUM_HARI, {
    error: `Rentang paling panjang ${RENTANG_LAPORAN_MAKSIMUM_HARI} hari.`,
    path: ['akhir'],
  });

// [AI] prompt: "Buat halaman /admin/laporan/penjualan dengan filter rentang tanggal ambil atau kirim, yang memakai query agregat COUNT, SUM, dan GROUP BY untuk jumlah pesanan, jumlah kue per rasa, dan nilai penjualan."
//   Tugas 9 · Willy
export type FilterRentang = z.infer<typeof skemaFilterRentang>;

// [AI] prompt: "Buat halaman /admin/laporan/laba-bersih dengan filter bulan yang menghitung laba bersih sesuai AB-12, yaitu pembayaran diterima dikurangi pembelian bahan yang diterima dan pengeluaran operasional, masing-masing bisa ditelusuri ke daftar transaksinya."
//   Tugas 9 · Willy
// Filter bulan laporan laba bersih (?bulan=2026-10). Tahun diawali 1–9 karena PostgreSQL menolak tahun 0000.
// Dipakai halaman /admin/laporan/laba-bersih dan ekspor CSV-nya.
export const skemaFilterBulan = z.object({
  bulan: z
    .string()
    .trim()
    .min(1, { error: 'Bulan wajib diisi.', abort: true })
    .regex(/^[1-9]\d{3}-(0[1-9]|1[0-2])$/, { error: 'Format bulan harus YYYY-MM, misalnya 2026-10.' }),
});
