import { z } from 'zod';

// [AI] prompt: "Periksa skema Drizzle tabel kue dan resep_kue terhadap db/sql/03_katalog_pesanan.sql, lalu buat skema validasi Zod untuk form kue beserta resepnya di src/modul/katalog-pesanan/validasi.ts."
//   Tugas 7 · Jiyad
export const skemaBarisResep = z.object({
  idBahan: z.coerce
    .number()
    .int('Bahan wajib dipilih')
    .positive('Bahan wajib dipilih'),
  takaran: z.preprocess(
    (nilai) =>
      typeof nilai === 'number'
        ? String(nilai)
        : typeof nilai === 'string'
          ? nilai.trim().replace(',', '.')
          : nilai,
    z
      .string({ error: 'Takaran harus lebih dari 0' })
      .trim()
      .refine(
        (nilai) => {
          if (!/^(?:\d+)(?:\.\d{1,4})?$/.test(nilai)) return false;
          const angka = Number(nilai);
          return angka > 0 && angka <= 9999;
        },
        { message: 'Takaran harus lebih dari 0' },
      ),
  ),
});

export type DataBarisResep = z.infer<typeof skemaBarisResep>;

// [AI] prompt: "Periksa skema Drizzle tabel kue dan resep_kue terhadap db/sql/03_katalog_pesanan.sql, lalu buat skema validasi Zod untuk form kue beserta resepnya di src/modul/katalog-pesanan/validasi.ts."
//   Tugas 7 · Jiyad
export const skemaKue = z
  .object({
    namaKue: z
      .string({ error: 'Nama kue wajib diisi' })
      .trim()
      .min(1, 'Nama kue wajib diisi')
      .min(3, 'Nama kue minimal 3 karakter')
      .max(100, 'Nama kue maksimal 100 karakter'),
    deskripsi: z.preprocess(
      (nilai) =>
        typeof nilai === 'string' && nilai.trim() === '' ? undefined : nilai,
      z
        .string()
        .trim()
        .max(500, 'Deskripsi maksimal 500 karakter')
        .optional(),
    ),
    beratGram: z.preprocess(
      (nilai) => {
        if (nilai === undefined) return 45;
        return typeof nilai === 'string' ? nilai.trim() : nilai;
      },
      z
        .union([
          z.string().regex(/^\d+$/, 'Berat harus 1 sampai 1000 gram'),
          z.number().int(),
        ])
        .transform(Number)
        .pipe(
          z
            .number()
            .int()
            .min(1, 'Berat harus 1 sampai 1000 gram')
            .max(1000, 'Berat harus 1 sampai 1000 gram'),
        ),
    ),
    harga: z.preprocess(
      (nilai) => (typeof nilai === 'string' ? nilai.trim() : nilai),
      z
        .union([
          z
            .string()
            .regex(/^\d+$/, 'Harga harus Rp1 sampai Rp1.000.000'),
          z.number().int(),
        ])
        .transform(Number)
        .pipe(
          z
            .number()
            .int()
            .min(1, 'Harga harus Rp1 sampai Rp1.000.000')
            .max(1_000_000, 'Harga harus Rp1 sampai Rp1.000.000'),
        ),
    ),
    statusAktif: z.preprocess(
      (nilai) => {
        if (nilai === undefined) return true;
        if (typeof nilai === 'boolean') return nilai;
        if (nilai === 'true' || nilai === 'on') return true;
        if (nilai === 'false' || nilai === '') return false;
        return nilai;
      },
      z.boolean(),
    ),
    resep: z
      .array(skemaBarisResep)
      .min(1, 'Resep minimal berisi 1 bahan'),
  })
  .superRefine((nilai, konteks) => {
    const bahanDipakai = new Set<number>();
    nilai.resep.forEach((baris, indeks) => {
      if (bahanDipakai.has(baris.idBahan)) {
        konteks.addIssue({
          code: 'custom',
          path: ['resep', indeks, 'idBahan'],
          message: 'Satu bahan hanya boleh muncul sekali di resep',
        });
      } else {
        bahanDipakai.add(baris.idBahan);
      }
    });
  });

export type DataKue = z.infer<typeof skemaKue>;
export type MasukanKue = z.input<typeof skemaKue>;
