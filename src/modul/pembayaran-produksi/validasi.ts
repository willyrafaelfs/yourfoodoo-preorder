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

// [AI] prompt: "TUGAS SEKARANG: LANGKAH 1 — SKEMA DAN VALIDASI: Buat src/modul/pembayaran-produksi/validasi.ts dengan skemaPenyesuaian dan jumlahBertanda(arah, jumlah): string."
//   Tugas 7 · Adelio
// Batas nilai INTEGER PostgreSQL untuk kolom id_bahan.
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
    .regex(/^-?\d+(?:\.\d{1,3})?$/, {
      error: 'Jumlah harus berupa angka (maksimal 3 angka desimal).',
      abort: true,
    })
    .transform((teks) => Number(teks))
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
