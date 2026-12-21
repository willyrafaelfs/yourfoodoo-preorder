import { z } from 'zod';
import { hariIniWIB } from '@/lib/util/waktu-wib';

// [AI] prompt: "Periksa skema Drizzle tabel supplier dan bahan_baku terhadap db/sql/02_inventori_pembelian.sql, buat skema validasi Zod untuk form supplier dan bahan baku, serta fungsi ubahStokBahan sesuai kontrak untuk dipakai modul lain."
// Tugas 7 · Gerry
export const NILAI_JENIS_BAHAN = ['bahan', 'kemasan'] as const;
export type JenisBahan = (typeof NILAI_JENIS_BAHAN)[number];

export const LABEL_JENIS_BAHAN: Record<JenisBahan, string> = {
  bahan: 'Bahan kue',
  kemasan: 'Kemasan',
};

// Sesuai komentar kolom di db/sql/02_inventori_pembelian.sql dan data awal 14 bahan
export const NILAI_SATUAN_BAHAN = ['kg', 'butir', 'botol', 'pcs'] as const;
export type SatuanBahan = (typeof NILAI_SATUAN_BAHAN)[number];

export const ID_MAKSIMUM = 2_147_483_647;

// [AI] prompt: "Periksa skema Drizzle tabel supplier dan bahan_baku terhadap db/sql/02_inventori_pembelian.sql, buat skema validasi Zod untuk form supplier dan bahan baku, serta fungsi ubahStokBahan sesuai kontrak untuk dipakai modul lain."
// Tugas 7 · Gerry
// Skema validasi form supplier (W-13). Dipakai di browser dan di Server Action.
export const skemaSupplier = z.object({
  namaToko: z
    .string()
    .trim()
    .min(1, { error: 'Nama toko wajib diisi.', abort: true })
    .min(3, { error: 'Nama toko minimal 3 karakter.' })
    .max(100, { error: 'Nama toko paling banyak 100 karakter.' }),
  namaKontak: z
    .string()
    .trim()
    .max(100, { error: 'Nama kontak paling banyak 100 karakter.' })
    .transform((teks) => (teks === '' ? null : teks)),
  noHp: z
    .string()
    .trim()
    .refine((teks) => teks === '' || /^(?:08\d{8,13}|628\d{7,12})$/.test(teks), {
      error: 'Nomor HP harus diawali 08 atau 628, 10–15 digit.',
    })
    .transform((teks) => (teks === '' ? null : teks)),
  alamat: z
    .string()
    .trim()
    .max(500, { error: 'Alamat paling banyak 500 karakter.' })
    .transform((teks) => (teks === '' ? null : teks)),
  barangDipasok: z
    .string()
    .trim()
    .max(255, { error: 'Barang dipasok paling banyak 255 karakter.' })
    .transform((teks) => (teks === '' ? null : teks)),
  statusAktif: z
    .union([z.boolean(), z.string()])
    .optional()
    .transform((nilai) => nilai === undefined || nilai === true || nilai === 'true' || nilai === 'on'),
});

export type DataSupplier = z.infer<typeof skemaSupplier>;

// [AI] prompt: "Periksa skema Drizzle tabel supplier dan bahan_baku terhadap db/sql/02_inventori_pembelian.sql, buat skema validasi Zod untuk form supplier dan bahan baku, serta fungsi ubahStokBahan sesuai kontrak untuk dipakai modul lain."
// Tugas 7 · Gerry
// Skema validasi form bahan baku (W-12). Stok saat ini dan harga terakhir tidak ada di form.
export const skemaBahan = z.object({
  namaBahan: z
    .string()
    .trim()
    .min(1, { error: 'Nama bahan wajib diisi.', abort: true })
    .min(2, { error: 'Nama bahan minimal 2 karakter.' })
    .max(100, { error: 'Nama bahan paling banyak 100 karakter.' }),
  jenis: z.enum(NILAI_JENIS_BAHAN, { error: 'Pilih jenis bahan atau kemasan.' }),
  satuan: z.enum(NILAI_SATUAN_BAHAN, { error: 'Pilih satuan bahan.' }),
  stokMinimum: z
    .string()
    .trim()
    .min(1, { error: 'Stok minimum wajib diisi.', abort: true })
    .regex(/^-?\d+(?:\.\d{1,3})?$/, {
      error: 'Stok minimum harus berupa angka (maksimal 3 desimal).',
      abort: true,
    })
    .transform((teks) => Number(teks))
    .pipe(
      z
        .number({ error: 'Stok minimum harus berupa angka.' })
        .min(0, { error: 'Stok minimum tidak boleh negatif.' })
        .max(999_999, { error: 'Stok minimum paling banyak 999999.' }),
    ),
  kelipatanBeli: z
    .string()
    .trim()
    .min(1, { error: 'Kelipatan beli wajib diisi.', abort: true })
    .regex(/^-?\d+(?:\.\d{1,3})?$/, {
      error: 'Kelipatan beli harus berupa angka (maksimal 3 desimal).',
      abort: true,
    })
    .transform((teks) => Number(teks))
    .pipe(
      z
        .number({ error: 'Kelipatan beli harus berupa angka.' })
        .gt(0, { error: 'Kelipatan beli harus lebih dari 0.' })
        .max(999_999, { error: 'Kelipatan beli paling banyak 999999.' }),
    ),
  idSupplier: z
    .string()
    .trim()
    .refine((teks) => teks === '' || /^\d+$/.test(teks), {
      error: 'Pilihan supplier tidak valid.',
      abort: true,
    })
    .transform((teks) => {
      if (teks === '') return null;
      const angka = Number(teks);
      return angka >= 1 && angka <= ID_MAKSIMUM ? angka : null;
    }),
  statusAktif: z
    .union([z.boolean(), z.string()])
    .optional()
    .transform((nilai) => nilai === undefined || nilai === true || nilai === 'true' || nilai === 'on'),
});

export type DataBahan = z.infer<typeof skemaBahan>;

// [AI] prompt: "Buat form tambah dan ubah supplier di /admin/supplier/baru dan /admin/supplier/[id]/ubah dengan validasi di browser, serta Server Action tambahSupplier dan ubahSupplier."
// Tugas 7 · Gerry
// Mengonversi parameter id dari URL atau bind ke integer positif; hasil null menghasilkan 404.
export function ubahKeId(nilai: string | number): number | null {
  const teks = String(nilai);
  if (!/^\d+$/.test(teks)) return null;
  const id = Number(teks);
  return id >= 1 && id <= ID_MAKSIMUM ? id : null;
}

// [AI] prompt: "Buat skema validasi server untuk form PO dan form penerimaan dengan pesan galat spesifik per baris, serta fungsi pembuat nomor PO-yymm-nnn yang mencoba ulang bila nomor bentrok."
//   Tugas 8 · Gerry
export const NILAI_CARA_TERIMA = ['ambil', 'kirim'] as const;
// [AI] prompt: "Buat skema validasi server untuk form PO dan form penerimaan dengan pesan galat spesifik per baris, serta fungsi pembuat nomor PO-yymm-nnn yang mencoba ulang bila nomor bentrok."
//   Tugas 8 · Gerry
export type CaraTerima = (typeof NILAI_CARA_TERIMA)[number];

// [AI] prompt: "Buat skema validasi server untuk form PO dan form penerimaan dengan pesan galat spesifik per baris, serta fungsi pembuat nomor PO-yymm-nnn yang mencoba ulang bila nomor bentrok."
//   Tugas 8 · Gerry
export const MAKS_BARIS_PO = 20;
// [AI] prompt: "Buat skema validasi server untuk form PO dan form penerimaan dengan pesan galat spesifik per baris, serta fungsi pembuat nomor PO-yymm-nnn yang mencoba ulang bila nomor bentrok."
//   Tugas 8 · Gerry
export const MAKS_QTY_BELI = 99_999;
// [AI] prompt: "Buat skema validasi server untuk form PO dan form penerimaan dengan pesan galat spesifik per baris, serta fungsi pembuat nomor PO-yymm-nnn yang mencoba ulang bila nomor bentrok."
//   Tugas 8 · Gerry
export const MAKS_HARGA_SATUAN = 100_000_000;
// [AI] prompt: "Total di atas kapasitas NUMERIC(12,2) hanya memunculkan 'Terjadi kesalahan pada server'. Periksa totalnya di validasi dengan pesan yang jelas."
//   Tugas 8 · Gerry
export const MAKS_TOTAL_BIAYA = 9_999_999_999.99;

// [AI] prompt: "Buat skema validasi server untuk form PO dan form penerimaan dengan pesan galat spesifik per baris, serta fungsi pembuat nomor PO-yymm-nnn yang mencoba ulang bila nomor bentrok."
//   Tugas 8 · Gerry
export function batas30HariLaluWIB(): string {
  const [tahun, bulan, hari] = hariIniWIB().split('-').map(Number);
  const tgl = new Date(Date.UTC(tahun, bulan - 1, hari - 30));
  return tgl.toISOString().slice(0, 10);
}

// [AI] prompt: "Perbaiki batas tanggal PO agar tambah tetap maksimal 30 hari, sedangkan ubah boleh mempertahankan tanggal lama yang sama."
//   Tugas 8 · Gerry
export function tanggalPoBolehDipakai(tanggal: string, tanggalLama?: string): boolean {
  return tanggal >= batas30HariLaluWIB() || tanggal === tanggalLama;
}

// [AI] prompt: "Buat skema validasi server untuk form PO dan form penerimaan dengan pesan galat spesifik per baris, serta fungsi pembuat nomor PO-yymm-nnn yang mencoba ulang bila nomor bentrok."
//   Tugas 8 · Gerry
const POLA_DESIMAL_3 = /^-?(?:\d+(?:[.,]\d{1,3})?|\d{1,3}(?:\.\d{3})+(?:,\d{1,3})?)$/;
// [AI] prompt: "Buat skema validasi server untuk form PO dan form penerimaan dengan pesan galat spesifik per baris, serta fungsi pembuat nomor PO-yymm-nnn yang mencoba ulang bila nomor bentrok."
//   Tugas 8 · Gerry
const POLA_DESIMAL_2 = /^-?(?:\d+(?:[.,]\d{1,2})?|\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?)$/;

// [AI] prompt: "Buat skema validasi server untuk form PO dan form penerimaan dengan pesan galat spesifik per baris, serta fungsi pembuat nomor PO-yymm-nnn yang mencoba ulang bila nomor bentrok."
//   Tugas 8 · Gerry
export function parseAngkaLokal(teks: string): number {
  const angka = teks.trim();
  if (angka.includes(',')) {
    return Number(angka.replace(/\./g, '').replace(',', '.'));
  }

  const angkaTanpaTanda = angka.startsWith('-') ? angka.slice(1) : angka;
  const memakaiPemisahRibuan =
    !angkaTanpaTanda.startsWith('0.') && /^\d{1,3}(?:\.\d{3})+$/.test(angkaTanpaTanda);
  return Number(memakaiPemisahRibuan ? angka.replace(/\./g, '') : angka);
}

// [AI] prompt: "Tidak usah mari kita perbaiki" (memperbaiki: jumlah PO berdesimal menjadi 1.000 kali lipat di form ubah dan penerimaan)
//   Tugas 8 · Willy
// Kebalikan parseAngkaLokal, untuk isian awal form dari kolom NUMERIC. Desimalnya harus koma, karena
// "1.125" (titik dari basis data) akan dibaca parseAngkaLokal sebagai seribu seratus dua puluh lima.
export function ubahKeIsianAngka(nilai: string | number): string {
  return String(Number(nilai)).replace('.', ',');
}

// [AI] prompt: "Buat skema validasi server untuk form PO dan form penerimaan dengan pesan galat spesifik per baris, serta fungsi pembuat nomor PO-yymm-nnn yang mencoba ulang bila nomor bentrok."
//   Tugas 8 · Gerry
export const skemaBarisPo = z.object({
  idBahan: z
    .string()
    .trim()
    .min(1, { error: 'Bahan wajib dipilih.', abort: true })
    .regex(/^\d+$/, { error: 'Pilihan bahan tidak valid.' })
    .transform((teks) => Number(teks)),
  qtyDipesan: z
    .string()
    .trim()
    .min(1, { error: 'Jumlah wajib diisi.', abort: true })
    .regex(POLA_DESIMAL_3, {
      error: 'Jumlah harus berupa angka positif (maksimal 3 desimal).',
      abort: true,
    })
    .transform(parseAngkaLokal)
    .pipe(
      z
        .number({ error: 'Jumlah harus berupa angka.' })
        .gt(0, { error: 'Jumlah harus lebih dari 0 sampai 99.999.' })
        .max(MAKS_QTY_BELI, { error: 'Jumlah harus lebih dari 0 sampai 99.999.' }),
    ),
  hargaSatuan: z
    .string()
    .trim()
    .min(1, { error: 'Harga satuan wajib diisi.', abort: true })
    .regex(POLA_DESIMAL_2, {
      error: 'Harga satuan harus angka >= 0 (maksimal 2 desimal).',
      abort: true,
    })
    .transform(parseAngkaLokal)
    .pipe(
      z
        .number({ error: 'Harga satuan harus berupa angka.' })
        .min(0, { error: 'Harga satuan harus 0 sampai 100.000.000.' })
        .max(MAKS_HARGA_SATUAN, { error: 'Harga satuan harus 0 sampai 100.000.000.' }),
    ),
});

// [AI] prompt: "Buat skema validasi server untuk form PO dan form penerimaan dengan pesan galat spesifik per baris, serta fungsi pembuat nomor PO-yymm-nnn yang mencoba ulang bila nomor bentrok."
//   Tugas 8 · Gerry
export const skemaFormPo = z.object({
  idSupplier: z
    .string()
    .trim()
    .min(1, { error: 'Pilih supplier yang masih aktif.', abort: true })
    .regex(/^\d+$/, { error: 'Pilih supplier yang masih aktif.' })
    .transform((teks) => Number(teks)),
  tanggal: z
    .string()
    .trim()
    .min(1, { error: 'Tanggal PO wajib diisi.', abort: true })
    .pipe(z.iso.date({ error: 'Format tanggal PO tidak valid.' }))
    .refine((tgl) => tgl <= hariIniWIB(), {
      error: 'Tanggal PO tidak boleh di masa depan.',
    }),
  caraTerima: z.enum(NILAI_CARA_TERIMA, { error: 'Pilih cara terima (ambil atau kirim).' }),
  catatan: z
    .string()
    .trim()
    .max(255, { error: 'Catatan paling banyak 255 karakter.' })
    .transform((teks) => (teks === '' ? null : teks)),
  items: z
    .array(skemaBarisPo)
    .min(1, { error: 'Minimal 1 baris bahan harus diisi.' })
    .max(MAKS_BARIS_PO, { error: 'Maksimal 20 baris bahan dalam satu PO.' }),
}).superRefine((data, context) => {
  const totalBiaya = Number(
    data.items
      .reduce((total, item) => total + item.qtyDipesan * item.hargaSatuan, 0)
      .toFixed(2),
  );
  if (totalBiaya > MAKS_TOTAL_BIAYA) {
    // [AI] prompt: "tutup PR nya, kemudian punya gerry yang sudah benar kita approve lalu perbaikannya aku yang buat" (memperbaiki: pesan "Invalid input" saat total terlalu besar atau semua jumlah 0)
    //   Tugas 8 · Willy
    context.addIssue({
      code: 'custom',
      message: 'Perkiraan total PO melebihi kapasitas penyimpanan (maksimal Rp9.999.999.999,99).',
      path: ['items'],
    });
  }
});

// [AI] prompt: "Buat skema validasi server untuk form PO dan form penerimaan dengan pesan galat spesifik per baris, serta fungsi pembuat nomor PO-yymm-nnn yang mencoba ulang bila nomor bentrok."
//   Tugas 8 · Gerry
export type DataFormPo = z.infer<typeof skemaFormPo>;

// [AI] prompt: "Aktifkan tab Catat eceran di /admin/pembelian dengan form supplier atau toko eceran, tanggal, dan baris bahan yang disimpan sebagai pembelian jenis eceran berstatus diterima dengan nomor EC-yymm-nnn, lalu dalam satu transaksi menambah stok lewat catatMutasiStok dan memperbarui harga terakhir bahan."
//   Tugas 9 · Gerry
// Form belanja eceran (W-14 tab Catat eceran). Aturannya sama dengan form PO (B.3 Tugas 8), bedanya:
// tidak ada cara terima, dan ada ongkos (opsional, kosong = 0) yang ikut masuk total biaya.
// Baris bahan memakai skemaBarisPo yang sama; qtyDipesan di sini berarti jumlah yang dibeli.
export const skemaFormEceran = z.object({
  idSupplier: z
    .string()
    .trim()
    .min(1, { error: 'Pilih supplier atau toko eceran yang masih aktif.', abort: true })
    .regex(/^\d+$/, { error: 'Pilih supplier atau toko eceran yang masih aktif.' })
    .transform((teks) => Number(teks)),
  tanggal: z
    .string()
    .trim()
    .min(1, { error: 'Tanggal belanja wajib diisi.', abort: true })
    .pipe(z.iso.date({ error: 'Format tanggal belanja tidak valid.' }))
    .refine((tgl) => tgl <= hariIniWIB(), {
      error: 'Tanggal belanja tidak boleh di masa depan.',
    }),
  ongkos: z
    .string()
    .trim()
    .refine((teks) => teks === '' || POLA_DESIMAL_2.test(teks), {
      error: 'Ongkos harus angka >= 0 (maksimal 2 desimal).',
      abort: true,
    })
    .transform((teks) => (teks === '' ? 0 : parseAngkaLokal(teks)))
    .pipe(
      z
        .number({ error: 'Ongkos harus berupa angka.' })
        .min(0, { error: 'Ongkos tidak boleh negatif.' })
        .max(MAKS_HARGA_SATUAN, { error: 'Ongkos terlalu besar.' }),
    ),
  catatan: z
    .string()
    .trim()
    .max(255, { error: 'Catatan paling banyak 255 karakter.' })
    .transform((teks) => (teks === '' ? null : teks)),
  items: z
    .array(skemaBarisPo)
    .min(1, { error: 'Minimal 1 baris bahan harus diisi.' })
    .max(MAKS_BARIS_PO, { error: 'Maksimal 20 baris bahan dalam satu belanja eceran.' }),
}).superRefine((data, context) => {
  const subtotal = data.items.reduce((total, item) => total + item.qtyDipesan * item.hargaSatuan, 0);
  if (Number((subtotal + data.ongkos).toFixed(2)) > MAKS_TOTAL_BIAYA) {
    context.addIssue({
      code: 'custom',
      message: 'Total belanja melebihi kapasitas penyimpanan (maksimal Rp9.999.999.999,99).',
      path: ['items'],
    });
  }
});

// [AI] prompt: "Aktifkan tab Catat eceran di /admin/pembelian dengan form supplier atau toko eceran, tanggal, dan baris bahan yang disimpan sebagai pembelian jenis eceran berstatus diterima dengan nomor EC-yymm-nnn, lalu dalam satu transaksi menambah stok lewat catatMutasiStok dan memperbarui harga terakhir bahan."
//   Tugas 9 · Gerry
export type DataFormEceran = z.infer<typeof skemaFormEceran>;

// [AI] prompt: "Buat skema validasi server untuk form PO dan form penerimaan dengan pesan galat spesifik per baris, serta fungsi pembuat nomor PO-yymm-nnn yang mencoba ulang bila nomor bentrok."
//   Tugas 8 · Gerry
export const skemaBarisTerimaPo = z.object({
  idDetailPembelian: z.number().int().positive(),
  idBahan: z.number().int().positive(),
  namaBahan: z.string().max(100).optional(),
  qtyDiterima: z
    .string()
    .trim()
    .min(1, { error: 'Jumlah diterima wajib diisi.', abort: true })
    .regex(POLA_DESIMAL_3, {
      error: 'Jumlah diterima harus angka >= 0 (maksimal 3 desimal).',
      abort: true,
    })
    .transform(parseAngkaLokal)
    .pipe(
      z
        .number({ error: 'Jumlah diterima harus berupa angka.' })
        .min(0, { error: 'Jumlah diterima harus 0 sampai 99.999.' })
        .max(MAKS_QTY_BELI, { error: 'Jumlah diterima harus 0 sampai 99.999.' }),
    ),
  hargaSatuan: z
    .string()
    .trim()
    .min(1, { error: 'Harga satuan wajib diisi.', abort: true })
    .regex(POLA_DESIMAL_2, {
      error: 'Harga satuan harus angka >= 0 (maksimal 2 desimal).',
      abort: true,
    })
    .transform(parseAngkaLokal)
    .pipe(
      z
        .number({ error: 'Harga satuan harus berupa angka.' })
        .min(0, { error: 'Harga satuan harus 0 sampai 100.000.000.' })
        .max(MAKS_HARGA_SATUAN, { error: 'Harga satuan harus 0 sampai 100.000.000.' }),
    ),
});

// [AI] prompt: "Buat skema validasi server untuk form PO dan form penerimaan dengan pesan galat spesifik per baris, serta fungsi pembuat nomor PO-yymm-nnn yang mencoba ulang bila nomor bentrok."
//   Tugas 8 · Gerry
export const skemaTerimaPo = z
  .object({
    tanggalDiterima: z
      .string()
      .trim()
      .min(1, { error: 'Tanggal diterima wajib diisi.', abort: true })
      .pipe(z.iso.date({ error: 'Format tanggal diterima tidak valid.' }))
      .refine((tgl) => tgl <= hariIniWIB(), {
        error: 'Tanggal diterima tidak boleh di masa depan.',
      }),
    ongkirSupplier: z
      .string()
      .trim()
      .min(1, { error: 'Ongkir supplier wajib diisi.', abort: true })
      .regex(POLA_DESIMAL_2, {
        error: 'Ongkir supplier harus angka >= 0 (maksimal 2 desimal).',
        abort: true,
      })
      .transform(parseAngkaLokal)
      .pipe(
        z
          .number({ error: 'Ongkir supplier harus berupa angka.' })
          .min(0, { error: 'Ongkir supplier tidak boleh negatif.' })
          .max(MAKS_HARGA_SATUAN, { error: 'Ongkir supplier terlalu besar.' }),
      ),
    items: z.array(skemaBarisTerimaPo).min(1, { error: 'Minimal 1 item penerimaan.' }),
  })
  .superRefine((data, context) => {
    if (!data.items.some((item) => item.qtyDiterima > 0)) {
      // [AI] prompt: "tutup PR nya, kemudian punya gerry yang sudah benar kita approve lalu perbaikannya aku yang buat" (memperbaiki: pesan "Invalid input" saat total terlalu besar atau semua jumlah 0)
      //   Tugas 8 · Willy
      context.addIssue({
        code: 'custom',
        message: 'Minimal satu bahan harus memiliki jumlah diterima lebih dari 0.',
        path: ['items'],
      });
    }

    const subtotal = data.items.reduce(
      (total, item) => total + item.qtyDiterima * item.hargaSatuan,
      0,
    );
    const totalBiaya = Number((subtotal + data.ongkirSupplier).toFixed(2));
    if (totalBiaya > MAKS_TOTAL_BIAYA) {
      // [AI] prompt: "tutup PR nya, kemudian punya gerry yang sudah benar kita approve lalu perbaikannya aku yang buat" (memperbaiki: pesan "Invalid input" saat total terlalu besar atau semua jumlah 0)
      //   Tugas 8 · Willy
      context.addIssue({
        code: 'custom',
        message: 'Total biaya penerimaan melebihi kapasitas penyimpanan (maksimal Rp9.999.999.999,99).',
        path: ['items'],
      });
    }
  });

  // [AI] prompt: "Buat skema validasi server untuk form PO dan form penerimaan dengan pesan galat spesifik per baris, serta fungsi pembuat nomor PO-yymm-nnn yang mencoba ulang bila nomor bentrok."
  //   Tugas 8 · Gerry
export type DataTerimaPo = z.infer<typeof skemaTerimaPo>;
