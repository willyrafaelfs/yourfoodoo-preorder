import { z } from 'zod';

// [AI] prompt: "TUGAS SEKARANG: LANGKAH 1 — SKEMA DAN VALIDASI: Buat src/modul/pembayaran-produksi/validasi.ts dengan skemaPenyesuaian dan jumlahBertanda(arah, jumlah): string."
//   Tugas 7 · Adelio
// Pilihan arah penyesuaian stok di halaman W-21 (Stok & Penyesuaian).
export const NILAI_ARAH_PENYESUAIAN = ['kurangi', 'tambah'] as const;

// [AI] prompt: "TUGAS SEKARANG: LANGKAH 1 — SKEMA DAN VALIDASI: Buat src/modul/pembayaran-produksi/validasi.ts dengan skemaPenyesuaian dan jumlahBertanda(arah, jumlah): string."
//   Tugas 7 · Adelio
export type ArahPenyesuaian = (typeof NILAI_ARAH_PENYESUAIAN)[number];

// [AI] prompt: "TUGAS SEKARANG: LANGKAH 1 — SKEMA DAN VALIDASI: Buat src/modul/pembayaran-produksi/validasi.ts dengan skemaPenyesuaian dan jumlahBertanda(arah, jumlah): string."
//   Tugas 7 · Adelio
// Label yang ditampilkan pada pilihan arah penyesuaian di form.
export const LABEL_ARAH_PENYESUAIAN: Record<ArahPenyesuaian, string> = {
  kurangi: 'Kurangi stok (rusak, pecah, atau susut)',
  tambah: 'Tambah stok (koreksi hasil hitung ulang)',
};

// [AI] prompt: "TUGAS SEKARANG: LANGKAH 1 — SKEMA DAN VALIDASI: Buat src/modul/pembayaran-produksi/validasi.ts dengan skemaPenyesuaian dan jumlahBertanda(arah, jumlah): string."
//   Tugas 7 · Adelio
// Batas atas jumlah penyesuaian agar mencegah salah ketik angka berlebihan.
export const JUMLAH_MAKSIMUM = 99_999;

// [AI] prompt: "Batasi ubah dan hapus hanya untuk penyesuaian terakhir tiap bahan, baik di daftar riwayat maupun di server."
// Satu kalimat yang sama untuk halaman ubah dan Server Action.
export const PESAN_PENYESUAIAN_TERKUNCI =
  'Hanya penyesuaian terakhir untuk bahan ini yang bisa diubah atau dihapus, karena sudah ada perubahan stok sesudahnya.';

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
// Batas nilai INTEGER PostgreSQL untuk kolom id_bahan, dan integer aman JS untuk BIGINT id_riwayat.
export const ID_MAKSIMUM = 2_147_483_647;

// [AI] prompt: "TUGAS SEKARANG: LANGKAH 1 — SKEMA DAN VALIDASI: Buat src/modul/pembayaran-produksi/validasi.ts dengan skemaPenyesuaian dan jumlahBertanda(arah, jumlah): string."
//   Tugas 7 · Adelio
// Skema validasi form penyesuaian stok (W-21). Dipakai di browser dan di Server Action.
// Catatan: status aktif bahan (status_aktif = true) disaring di pilihan form dan diperiksa ulang di server terhadap tabel bahan_baku.
export const skemaPenyesuaian = z.object({
  idBahan: z
    .string({ error: 'Bahan wajib dipilih.' })
    .trim()
    .min(1, { error: 'Bahan wajib dipilih.', abort: true })
    .regex(/^\d+$/, { error: 'Pilihan bahan tidak valid.', abort: true })
    .transform((teks) => Number(teks))
    .pipe(
      z
        .number({ error: 'Pilihan bahan tidak valid.' })
        .int({ error: 'Pilihan bahan tidak valid.' })
        .min(1, { error: 'Bahan wajib dipilih.' })
        .max(ID_MAKSIMUM, { error: 'Pilihan bahan tidak valid.' }),
    ),
  arah: z.enum(NILAI_ARAH_PENYESUAIAN, {
    error: 'Arah penyesuaian harus tambah atau kurangi.',
  }),
  // Regex memeriksa angka desimal (maks 3 angka di belakang koma) sekaligus menolak teks seperti "12abc" atau "1e999".
  // Tanda minus sementara lolos regex agar angka <= 0 tertangkap dengan pesan "Jumlah harus lebih dari 0.".
  jumlah: z
    .string({ error: 'Jumlah wajib diisi.' })
    .trim()
    .min(1, { error: 'Jumlah wajib diisi.', abort: true })
    // [AI] prompt: "Perbaiki form penyesuaian agar menerima desimal koma, mempertahankan pilihan setelah ditolak server, dan memperingatkan bila pengurangan melebihi stok."
    // Titik ditolak karena ambigu: layar menampilkan seribu lima ratus sebagai "1.500",
    // sedangkan Number("1.500") = 1,5 sehingga stok bisa salah seribu kali lipat tanpa peringatan.
    .refine((teks) => !teks.includes('.'), {
      error: 'Pakai koma untuk desimal dan jangan pakai titik ribuan, misalnya 0,5 atau 1500.',
      abort: true,
    })
    .regex(/^-?\d+(?:,\d{1,3})?$/, {
      error: 'Jumlah harus berupa angka (maksimal 3 angka desimal).',
      abort: true,
    })
    .transform((teks) => Number(teks.replace(',', '.')))
    .pipe(
      z
        .number({ error: 'Jumlah harus berupa angka.' })
        .gt(0, { error: 'Jumlah harus lebih dari 0.' })
        .max(JUMLAH_MAKSIMUM, {
          error: `Jumlah paling banyak ${JUMLAH_MAKSIMUM}.`,
        }),
    ),
  // Keterangan wajib diisi untuk memenuhi constraint ck_riwayat_sumber pada jenis 'penyesuaian'.
  keterangan: z
    .string({ error: 'Keterangan wajib diisi.' })
    .trim()
    .min(1, { error: 'Keterangan wajib diisi.', abort: true })
    .min(5, { error: 'Keterangan minimal 5 karakter.' })
    .max(255, { error: 'Keterangan paling banyak 255 karakter.' }),
});

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
// Skema untuk halaman ubah penyesuaian: idBahan tidak boleh diubah, aturan kolom lain tetap sama.
export const skemaUbahPenyesuaian = skemaPenyesuaian.omit({ idBahan: true });

// [AI] prompt: "TUGAS SEKARANG: LANGKAH 1 — SKEMA DAN VALIDASI: Buat src/modul/pembayaran-produksi/validasi.ts dengan skemaPenyesuaian dan jumlahBertanda(arah, jumlah): string."
//   Tugas 7 · Adelio
export type DataPenyesuaian = z.infer<typeof skemaPenyesuaian>;

// [AI] prompt: "TUGAS SEKARANG: LANGKAH 1 — SKEMA DAN VALIDASI: Buat src/modul/pembayaran-produksi/validasi.ts dengan skemaPenyesuaian dan jumlahBertanda(arah, jumlah): string."
//   Tugas 7 · Adelio
// Mengubah arah dan jumlah positif menjadi string bertanda untuk disimpan ke riwayat_stok dan dikirim ke ubahStokBahan().
export function jumlahBertanda(arah: ArahPenyesuaian, jumlah: number | string): string {
  const angka = typeof jumlah === 'number' ? jumlah : Number(jumlah.trim());
  if (!Number.isFinite(angka) || angka <= 0) {
    throw new Error('Jumlah penyesuaian harus lebih dari 0.');
  }

  const teks = Number(angka.toFixed(3)).toString();
  return arah === 'kurangi' ? `-${teks}` : teks;
}

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
// Mengonversi id riwayat dari URL atau bind ke integer positif aman; hasil null menghasilkan 404.
export function ubahKeIdRiwayat(nilai: string | number): number | null {
  const teks = String(nilai);
  if (!/^\d+$/.test(teks)) return null;
  const id = Number(teks);
  return Number.isSafeInteger(id) && id >= 1 ? id : null;
}

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
// Menghitung selisih (baru - lama) dalam satuan seperseribu agar aritmetika 3 desimal bebas galat floating-point.
export function hitungSelisihMili(
  jumlahLama: string | number,
  arahBaru: ArahPenyesuaian,
  jumlahBaru: number,
): number {
  const miliLama = Math.round(Number(jumlahLama) * 1000);
  const miliBaruAbsolut = Math.round(jumlahBaru * 1000);
  const miliBaru = arahBaru === 'kurangi' ? -miliBaruAbsolut : miliBaruAbsolut;
  return miliBaru - miliLama;
}

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
export function formatSelisihDariMili(selisihMili: number): string {
  return Number((selisihMili / 1000).toFixed(3)).toString();
}

// [AI] prompt: "Periksa skema Drizzle tabel pembayaran terhadap db/sql/04_pembayaran_produksi.sql, buat skema validasi server untuk form catat pembayaran dan verifikasi, serta fungsi ambilTagihanPesanan yang menghitung jenis dan nominal tagihan berikutnya sesuai aturan DP, lunas, dan pelunasan."
//   Tugas 8 · Adelio
// Sama dengan isi ck_bayar_jenis di basis data.
export const NILAI_JENIS_PEMBAYARAN = ['dp', 'pelunasan', 'lunas'] as const;

// [AI] prompt: "Periksa skema Drizzle tabel pembayaran terhadap db/sql/04_pembayaran_produksi.sql, buat skema validasi server untuk form catat pembayaran dan verifikasi, serta fungsi ambilTagihanPesanan yang menghitung jenis dan nominal tagihan berikutnya sesuai aturan DP, lunas, dan pelunasan."
//   Tugas 8 · Adelio
export type JenisPembayaran = (typeof NILAI_JENIS_PEMBAYARAN)[number];

// [AI] prompt: "Periksa skema Drizzle tabel pembayaran terhadap db/sql/04_pembayaran_produksi.sql, buat skema validasi server untuk form catat pembayaran dan verifikasi, serta fungsi ambilTagihanPesanan yang menghitung jenis dan nominal tagihan berikutnya sesuai aturan DP, lunas, dan pelunasan."
//   Tugas 8 · Adelio
export const LABEL_JENIS_PEMBAYARAN: Record<JenisPembayaran, string> = {
  dp: 'DP',
  pelunasan: 'Pelunasan',
  lunas: 'Lunas',
};

// [AI] prompt: "Periksa skema Drizzle tabel pembayaran terhadap db/sql/04_pembayaran_produksi.sql, buat skema validasi server untuk form catat pembayaran dan verifikasi, serta fungsi ambilTagihanPesanan yang menghitung jenis dan nominal tagihan berikutnya sesuai aturan DP, lunas, dan pelunasan."
//   Tugas 8 · Adelio
// Dipisah dari skema form karena endpoint tagihan (B.5) memeriksa kode dari URL dengan aturan yang sama.
// Huruf kecil diterima, sebab admin sering menyalin kode dari chat WhatsApp.
export const skemaKodePesanan = z
  .string({ error: 'Kode pesanan wajib diisi.' })
  .trim()
  .toUpperCase()
  .min(1, { error: 'Kode pesanan wajib diisi.', abort: true })
  .regex(/^YF-\d{6}-\d{3}$/, { error: 'Format kode pesanan harus YF-yymmdd-nnn.' });

// [AI] prompt: "Periksa skema Drizzle tabel pembayaran terhadap db/sql/04_pembayaran_produksi.sql, buat skema validasi server untuk form catat pembayaran dan verifikasi, serta fungsi ambilTagihanPesanan yang menghitung jenis dan nominal tagihan berikutnya sesuai aturan DP, lunas, dan pelunasan."
//   Tugas 8 · Adelio
// Batas kolom NUMERIC(12,2). Tanpa batas ini, angka terlalu besar baru ditolak PostgreSQL dengan pesan umum.
const NOMINAL_PEMBAYARAN_MAKSIMUM = 9_999_999_999;

// [AI] prompt: "Periksa skema Drizzle tabel pembayaran terhadap db/sql/04_pembayaran_produksi.sql, buat skema validasi server untuk form catat pembayaran dan verifikasi, serta fungsi ambilTagihanPesanan yang menghitung jenis dan nominal tagihan berikutnya sesuai aturan DP, lunas, dan pelunasan."
//   Tugas 8 · Adelio
// Form "Catat laporan bayar". Skema ini hanya memeriksa bentuk isian; kecocokan jenis dan nominal dengan
// tagihan diperiksa di Server Action, karena butuh data pesanan dari basis data.
export const skemaPembayaran = z.object({
  kodePesanan: skemaKodePesanan,
  jenis: z.enum(NILAI_JENIS_PEMBAYARAN, { error: 'Pilih jenis pembayaran.' }),
  // Regex dulu agar "78.000", "-5000", dan "1e5" ditolak, bukan diam-diam menjadi angka lain oleh Number().
  nominal: z
    .string({ error: 'Nominal wajib diisi.' })
    .trim()
    .min(1, { error: 'Nominal wajib diisi.', abort: true })
    .regex(/^\d+$/, {
      error: 'Nominal hanya angka bulat tanpa titik atau koma, misalnya 78000.',
      abort: true,
    })
    .transform((teks) => Number(teks))
    .pipe(
      z
        .number()
        .min(1, { error: 'Nominal harus lebih dari Rp0.' })
        .max(NOMINAL_PEMBAYARAN_MAKSIMUM, { error: 'Nominal terlalu besar.' }),
    ),
});

// [AI] prompt: "Periksa skema Drizzle tabel pembayaran terhadap db/sql/04_pembayaran_produksi.sql, buat skema validasi server untuk form catat pembayaran dan verifikasi, serta fungsi ambilTagihanPesanan yang menghitung jenis dan nominal tagihan berikutnya sesuai aturan DP, lunas, dan pelunasan."
//   Tugas 8 · Adelio
// Form verifikasi. Catatan wajib saat menolak karena menjadi penjelasan untuk pelanggan; saat menerima opsional.
export const skemaVerifikasi = z
  .object({
    keputusan: z.enum(['terima', 'tolak'], { error: 'Pilih terima atau tolak.' }),
    catatan: z.string().trim().max(255, { error: 'Catatan paling banyak 255 karakter.' }),
  })
  .refine((data) => data.keputusan !== 'tolak' || data.catatan.length >= 5, {
    path: ['catatan'], // tanpa path, pesannya tidak muncul di bawah isian catatan
    error: 'Tulis alasan penolakan (minimal 5 karakter), misalnya nominal tidak sesuai mutasi.',
  });

// [AI] prompt: "Buat query daftar pembayaran dengan pesanan, pelanggan, dan pemverifikasi, lalu halaman /admin/verifikasi sesuai wireframe W-09 dengan filter status verifikasi."
//   Tugas 8 · Adelio
// Sama dengan isi ck_bayar_status di basis data.
export const NILAI_STATUS_VERIFIKASI = ['menunggu', 'diterima', 'ditolak', 'dikembalikan'] as const;

// [AI] prompt: "Buat query daftar pembayaran dengan pesanan, pelanggan, dan pemverifikasi, lalu halaman /admin/verifikasi sesuai wireframe W-09 dengan filter status verifikasi."
//   Tugas 8 · Adelio
export type StatusVerifikasi = (typeof NILAI_STATUS_VERIFIKASI)[number];

// [AI] prompt: "Buat query daftar pembayaran dengan pesanan, pelanggan, dan pemverifikasi, lalu halaman /admin/verifikasi sesuai wireframe W-09 dengan filter status verifikasi."
//   Tugas 8 · Adelio
export const LABEL_STATUS_VERIFIKASI: Record<StatusVerifikasi, string> = {
  menunggu: 'Menunggu',
  diterima: 'Diterima',
  ditolak: 'Ditolak',
  dikembalikan: 'Dikembalikan',
};

// [AI] prompt: "Buat halaman /admin/verifikasi/baru dan Server Action tambahPembayaran yang memvalidasi kode pesanan, jenis, dan nominal di server terhadap tagihan saat ini, lalu menyimpan pembayaran menunggu dan mengubah status pesanan lewat ubahStatusPesanan dalam satu transaksi."
//   Tugas 8 · Adelio
// Data laporan bayar setelah lolos validasi: kode huruf besar, nominal sudah number.
export type DataPembayaran = z.infer<typeof skemaPembayaran>;

// [AI] prompt: "Buat halaman /admin/verifikasi/[id] dengan pilihan terima atau tolak beserta catatan, Server Action verifikasiPembayaran yang mengubah status pembayaran dan pesanan dalam satu transaksi, serta aksi hapus untuk laporan yang masih menunggu."
//   Tugas 8 · Adelio
// Id dari URL atau bind bisa berisi apa saja. Null berarti "tidak ditemukan", bukan galat server.
export function ubahKeIdPembayaran(nilai: string | number): number | null {
  const id = ubahKeIdRiwayat(nilai); // aturan angkanya sama, hanya batas atas kolomnya berbeda (INTEGER)
  return id !== null && id <= ID_MAKSIMUM ? id : null;
}

// [AI] prompt: "Buat halaman /admin/pesanan dengan filter tanggal ambil atau kirim dan status yang tidak menampilkan pesanan belum bayar yang sudah kedaluwarsa, serta halaman detail /admin/pesanan/[kode] berisi rincian kue, pelanggan, alamat, dan riwayat pembayaran."
//   Tugas 9 · Adelio
// Nilai status_pesanan yang boleh dipakai sebagai filter di /admin/pesanan. Urutannya mengikuti alur pesanan.
export const NILAI_STATUS_PESANAN = [
  'menunggu_pembayaran',
  'menunggu_verifikasi',
  'terkonfirmasi',
  'diproduksi',
  'siap',
  'selesai',
  'dibatalkan',
] as const;

// [AI] prompt: "Buat halaman /admin/pesanan dengan filter tanggal ambil atau kirim dan status yang tidak menampilkan pesanan belum bayar yang sudah kedaluwarsa, serta halaman detail /admin/pesanan/[kode] berisi rincian kue, pelanggan, alamat, dan riwayat pembayaran."
//   Tugas 9 · Adelio
export type FilterStatusPesanan = (typeof NILAI_STATUS_PESANAN)[number] | 'semua';

// [AI] prompt: "Buat halaman /admin/pesanan dengan filter tanggal ambil atau kirim dan status yang tidak menampilkan pesanan belum bayar yang sudah kedaluwarsa, serta halaman detail /admin/pesanan/[kode] berisi rincian kue, pelanggan, alamat, dan riwayat pembayaran."
//   Tugas 9 · Adelio
// Tanggal dari URL harus tanggal kalender yang nyata; tahun diawali 0 ditolak karena PostgreSQL menolaknya.
export function tanggalFilterValid(tanggal: string): boolean {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(tanggal)) return false;
  const waktu = new Date(`${tanggal}T00:00:00.000Z`);
  return !Number.isNaN(waktu.getTime()) && waktu.toISOString().slice(0, 10) === tanggal;
}

// [AI] prompt: "Tambahkan aksi admin di detail pesanan untuk mengisi ongkir lewat isiOngkirPesanan, menyelesaikan pesanan yang sudah lunas, dan membatalkan pesanan sebelum diproduksi dengan alasan wajib serta menandai pembayaran yang sudah diterima sebagai dikembalikan dalam satu transaksi."
//   Tugas 9 · Adelio
// Ongkir: rupiah bulat 0–500.000 (AB-11). Regex dulu agar "15.000", "-5", dan "1e4" ditolak, bukan diubah diam-diam.
export const skemaOngkir = z.object({
  ongkir: z
    .string({ error: 'Ongkir wajib diisi.' })
    .trim()
    .min(1, { error: 'Ongkir wajib diisi.', abort: true })
    .regex(/^\d+$/, { error: 'Ongkir hanya angka bulat tanpa titik atau koma, misalnya 15000.', abort: true })
    .refine((teks) => Number(teks) <= 500000, { error: 'Ongkir paling besar Rp500.000.' }),
});

// [AI] prompt: "Tambahkan aksi admin di detail pesanan untuk mengisi ongkir lewat isiOngkirPesanan, menyelesaikan pesanan yang sudah lunas, dan membatalkan pesanan sebelum diproduksi dengan alasan wajib serta menandai pembayaran yang sudah diterima sebagai dikembalikan dalam satu transaksi."
//   Tugas 9 · Adelio
// Alasan batal tampil di halaman pelanggan, jadi wajib jelas: 5–255 karakter (ck_pesanan_batal dan kolom VARCHAR(255)).
export const skemaBatalAdmin = z.object({
  alasan: z
    .string({ error: 'Alasan pembatalan wajib diisi.' })
    .trim()
    .min(5, { error: 'Tulis alasan pembatalan minimal 5 karakter.' })
    .max(255, { error: 'Alasan pembatalan paling banyak 255 karakter.' }),
});
