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

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
// Awalan khusus pada kolom keterangan untuk menandai mutasi koreksi dan pembatalan tanpa mengubah skema.
export const AWALAN_BATAL = '[Batal #';
export const AWALAN_KOREKSI = '[Koreksi #';

// [AI] prompt: "Lanjut" (langkah 1: kunci penyesuaian lama, hanya penyesuaian terakhir tiap bahan yang bisa diubah atau dihapus)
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
  // Awalan [Batal # dicadangkan untuk sistem agar penanda pembatalan tidak dipalsukan pengguna.
  keterangan: z
    .string({ error: 'Keterangan wajib diisi.' })
    .trim()
    .min(1, { error: 'Keterangan wajib diisi.', abort: true })
    .min(5, { error: 'Keterangan minimal 5 karakter.' })
    .max(255, { error: 'Keterangan paling banyak 255 karakter.' })
    .refine((teks) => !teks.startsWith(AWALAN_BATAL), {
      error: 'Keterangan tidak boleh diawali [Batal #.',
    }),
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

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
// Penanda sistem di keterangan untuk melacak baris pembatalan & koreksi dalam skema yang ada.
export function buatKeteranganBatal(
  idRiwayat: number,
  keteranganAsal: string | null,
): string {
  const isi = keteranganAsal?.trim() || 'Penyesuaian dibatalkan';
  return `${AWALAN_BATAL}${idRiwayat}] ${isi}`.slice(0, 255);
}

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
export function buatKeteranganKoreksi(
  idRiwayat: number,
  keteranganBaru: string,
): string {
  return `${AWALAN_KOREKSI}${idRiwayat}] ${keteranganBaru.trim()}`.slice(0, 255);
}

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
export function ambilIdYangDibatalkan(
  keterangan: string | null,
): number | null {
  if (!keterangan) return null;
  const cocok = /^\[Batal #(\d+)\]\s/.exec(keterangan);
  return cocok ? ubahKeIdRiwayat(cocok[1]) : null;
}

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
export function sudahBarisPembatalan(keterangan: string | null): boolean {
  return ambilIdYangDibatalkan(keterangan) !== null;
}

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
export function sudahBarisKoreksi(keterangan: string | null): boolean {
  return !!keterangan && /^\[Koreksi #\d+\]\s/.test(keterangan);
}
