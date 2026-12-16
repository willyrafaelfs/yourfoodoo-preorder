import { z } from 'zod';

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
