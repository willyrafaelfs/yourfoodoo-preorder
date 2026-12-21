import { z } from 'zod';
import { formatTanggal, hariIniWIB } from '@/lib/util/waktu-wib';

// [AI] prompt: "Buat fungsi ubahStatusPesanan sesuai kontrak yang mengunci baris pesanan dan hanya mengizinkan transisi status yang sah, lalu buat skema validasi server untuk form kuota harian."
//   Tugas 8 · Jiyad
function tanggalKalenderValid(tanggal: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return false;
  const waktu = new Date(`${tanggal}T00:00:00.000Z`);
  return !Number.isNaN(waktu.getTime()) && waktu.toISOString().slice(0, 10) === tanggal;
}

// [AI] prompt: "Buat fungsi ubahStatusPesanan sesuai kontrak yang mengunci baris pesanan dan hanya mengizinkan transisi status yang sah, lalu buat skema validasi server untuk form kuota harian."
//   Tugas 8 · Jiyad
// [AI] prompt: "Lengkapi komentar prompt AI di setiap blok status-pesanan.ts dan ubah keterangan kosong pada skemaKuota menjadi null agar bisa dikosongkan saat kuota diubah."
//   Tugas 8 · Jiyad
export const skemaKuota = z.object({
  tanggal: z
    .string({ error: 'Tanggal wajib diisi' })
    .trim()
    .min(1, { error: 'Tanggal wajib diisi', abort: true })
    .refine(tanggalKalenderValid, 'Tanggal harus berupa tanggal kalender yang valid')
    .refine(
      (tanggal) => !tanggalKalenderValid(tanggal) || tanggal >= hariIniWIB(),
      'Tanggal tidak boleh sebelum hari ini',
    ),
  kapasitas: z.preprocess(
    (nilai) => (typeof nilai === 'string' && nilai.trim() === '' ? undefined : nilai),
    z
      .union([
        z.string().regex(/^\d+$/, 'Kapasitas harus 0 sampai 100'),
        z.number().int('Kapasitas harus 0 sampai 100'),
      ], { error: 'Kapasitas harus 0 sampai 100' })
      .transform(Number)
      .pipe(
        z
          .number()
          .int('Kapasitas harus 0 sampai 100')
          .min(0, 'Kapasitas harus 0 sampai 100')
          .max(100, 'Kapasitas harus 0 sampai 100'),
      ),
  ),
  keterangan: z
    .string()
    .trim()
    .max(150, { error: 'Keterangan maksimal 150 karakter' })
    .transform((teks) => (teks === '' ? null : teks)),
});

// [AI] prompt: "Buat fungsi ubahStatusPesanan sesuai kontrak yang mengunci baris pesanan dan hanya mengizinkan transisi status yang sah, lalu buat skema validasi server untuk form kuota harian."
//   Tugas 8 · Jiyad
export type DataKuota = z.infer<typeof skemaKuota>;
// [AI] prompt: "Buat fungsi ubahStatusPesanan sesuai kontrak yang mengunci baris pesanan dan hanya mengizinkan transisi status yang sah, lalu buat skema validasi server untuk form kuota harian."
//   Tugas 8 · Jiyad
export type MasukanKuota = z.input<typeof skemaKuota>;

// [AI] prompt: "Buat form tambah dan ubah kuota harian dengan validasi server lengkap, pengecekan tanggal ganda, dan larangan kapasitas di bawah jumlah pesanan yang sudah terisi."
//   Tugas 8 · Jiyad
// Dipakai saat mengubah kuota yang tanggalnya tidak berubah agar tanggal lama tetap bisa diedit.
export const skemaUbahKuotaTetap = skemaKuota.pick({
  kapasitas: true,
  keterangan: true,
});

// [AI] prompt: "belum aku merge sekarang yang jiyad masih kurang yang mana saja biar kita kerjakan saja" (memperbaiki: id terlalu besar di URL menghasilkan galat 500)
//   Tugas 8 · Willy
// Batas atas kolom INTEGER. Id yang lebih besar ditolak PostgreSQL dengan galat, bukan "tidak ditemukan".
const ID_MAKSIMUM = 2_147_483_647;

// [AI] prompt: "belum aku merge sekarang yang jiyad masih kurang yang mana saja biar kita kerjakan saja" (memperbaiki: id terlalu besar di URL menghasilkan galat 500)
//   Tugas 8 · Willy
// Id dari URL bisa diketik siapa saja. null berarti id tidak mungkin ada, sehingga halaman menampilkan 404.
export function ubahKeId(nilai: string): number | null {
  if (!/^\d+$/.test(nilai)) return null;
  const id = Number(nilai);
  return id >= 1 && id <= ID_MAKSIMUM ? id : null;
}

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

// [AI] prompt: "Tambahkan unggah foto pada form kue dengan whitelist ekstensi, pengecekan MIME dari isi berkas, batas 2 MB, dan nama acak, simpan path serta metadata di tabel kue, lalu buat Route Handler /api/foto/[kunci] untuk menampilkannya dengan aman."
//   Tugas 8 · Jiyad
// Batas ini sama dengan ck_kue_foto_ukuran di basis data.
const UKURAN_FOTO_MAKS = 2 * 1024 * 1024;

// [AI] prompt: "Tambahkan unggah foto pada form kue dengan whitelist ekstensi, pengecekan MIME dari isi berkas, batas 2 MB, dan nama acak, simpan path serta metadata di tabel kue, lalu buat Route Handler /api/foto/[kunci] untuk menampilkannya dengan aman."
//   Tugas 8 · Jiyad
export const MIME_PER_EKSTENSI: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

// [AI] prompt: "Tambahkan unggah foto pada form kue dengan whitelist ekstensi, pengecekan MIME dari isi berkas, batas 2 MB, dan nama acak, simpan path serta metadata di tabel kue, lalu buat Route Handler /api/foto/[kunci] untuk menampilkannya dengan aman."
//   Tugas 8 · Jiyad
export function ambilEkstensi(namaBerkas: string): string {
  return namaBerkas.split('.').pop()?.toLowerCase() ?? '';
}

// [AI] prompt: "Tambahkan unggah foto pada form kue dengan whitelist ekstensi, pengecekan MIME dari isi berkas, batas 2 MB, dan nama acak, simpan path serta metadata di tabel kue, lalu buat Route Handler /api/foto/[kunci] untuk menampilkannya dengan aman."
//   Tugas 8 · Jiyad
// Dipakai browser (sebelum form dikirim) dan server. Isi berkas diperiksa terpisah, hanya di server.
export function periksaBerkasFoto(berkas: File): string | null {
  if (!Object.hasOwn(MIME_PER_EKSTENSI, ambilEkstensi(berkas.name))) {
    return 'Format foto harus JPG, PNG, atau WEBP.';
  }
  if (berkas.size === 0) return 'Berkas foto kosong.';
  if (berkas.size > UKURAN_FOTO_MAKS) return 'Ukuran foto maksimal 2 MB.';
  return null;
}

// [AI] prompt: "Buat halaman /checkout dan Server Action buatPesanan yang memvalidasi keranjang, tanggal H-2, kuota, metode terima, dan skema bayar di server, lalu dalam satu transaksi mengunci baris kuota dengan SELECT FOR UPDATE, menghitung pesanan aktif, dan menyimpan pesanan beserta detailnya hanya bila masih ada slot."
//   Tugas 9 · Jiyad
// Kuota bawaan per tanggal (default kolom kuota_harian.kapasitas) dan panjang jendela pilihan tanggal di checkout.
export const KAPASITAS_BAWAAN = 15;
export const JUMLAH_HARI_PILIHAN = 21;

// [AI] prompt: "Buat halaman /checkout dan Server Action buatPesanan yang memvalidasi keranjang, tanggal H-2, kuota, metode terima, dan skema bayar di server, lalu dalam satu transaksi mengunci baris kuota dengan SELECT FOR UPDATE, menghitung pesanan aktif, dan menyimpan pesanan beserta detailnya hanya bila masih ada slot."
//   Tugas 9 · Jiyad
// "2026-12-23" + 2 → "2026-12-25". Dihitung di UTC agar tidak bergeser oleh zona waktu server.
export function tambahHari(tanggal: string, selisih: number): string {
  const waktu = new Date(`${tanggal}T00:00:00.000Z`);
  waktu.setUTCDate(waktu.getUTCDate() + selisih);
  return waktu.toISOString().slice(0, 10);
}

// [AI] prompt: "Buat halaman /checkout dan Server Action buatPesanan yang memvalidasi keranjang, tanggal H-2, kuota, metode terima, dan skema bayar di server, lalu dalam satu transaksi mengunci baris kuota dengan SELECT FOR UPDATE, menghitung pesanan aktif, dan menyimpan pesanan beserta detailnya hanya bila masih ada slot."
//   Tugas 9 · Jiyad
// AB-01: pesanan paling lambat H-2, jadi tanggal ambil/kirim paling cepat adalah hari ini (WIB) + 2 hari.
export function tanggalPalingCepat(): string {
  return tambahHari(hariIniWIB(), 2);
}

// [AI] prompt: "Buat halaman /checkout dan Server Action buatPesanan yang memvalidasi keranjang, tanggal H-2, kuota, metode terima, dan skema bayar di server, lalu dalam satu transaksi mengunci baris kuota dengan SELECT FOR UPDATE, menghitung pesanan aktif, dan menyimpan pesanan beserta detailnya hanya bila masih ada slot."
//   Tugas 9 · Jiyad
// Jendela pilihan di checkout: 21 hari mulai dari tanggal paling cepat. Server menolak tanggal di luar jendela
// agar tidak ada baris kuota_harian liar untuk tanggal yang jauh di masa depan.
export function tanggalPalingLambat(): string {
  return tambahHari(tanggalPalingCepat(), JUMLAH_HARI_PILIHAN - 1);
}

// [AI] prompt: "Buat halaman /checkout dan Server Action buatPesanan yang memvalidasi keranjang, tanggal H-2, kuota, metode terima, dan skema bayar di server, lalu dalam satu transaksi mengunci baris kuota dengan SELECT FOR UPDATE, menghitung pesanan aktif, dan menyimpan pesanan beserta detailnya hanya bila masih ada slot."
//   Tugas 9 · Jiyad
// Keranjang datang dari browser sebagai JSON. Hanya id kue dan jumlah yang dipercaya; harga selalu dari server.
const skemaItemKeranjang = z.object({
  idKue: z
    .number({ error: 'Keranjang berisi kue yang tidak valid' })
    .int({ error: 'Keranjang berisi kue yang tidak valid' })
    .positive({ error: 'Keranjang berisi kue yang tidak valid' }),
  jumlah: z
    .number({ error: 'Jumlah per rasa harus 1 sampai 50' })
    .int({ error: 'Jumlah per rasa harus 1 sampai 50' })
    .min(1, { error: 'Jumlah per rasa harus 1 sampai 50' })
    .max(50, { error: 'Jumlah per rasa harus 1 sampai 50' }),
});

// [AI] prompt: "Buat halaman /checkout dan Server Action buatPesanan yang memvalidasi keranjang, tanggal H-2, kuota, metode terima, dan skema bayar di server, lalu dalam satu transaksi mengunci baris kuota dengan SELECT FOR UPDATE, menghitung pesanan aktif, dan menyimpan pesanan beserta detailnya hanya bila masih ada slot."
//   Tugas 9 · Jiyad
export const skemaCheckout = z
  .object({
    keranjang: z
      .array(skemaItemKeranjang, { error: 'Keranjang tidak valid' })
      .min(1, { error: 'Keranjang masih kosong. Pilih minimal 1 rasa kue.' }),
    tanggal: z
      .string({ error: 'Tanggal ambil atau kirim wajib dipilih' })
      .trim()
      .min(1, { error: 'Tanggal ambil atau kirim wajib dipilih', abort: true })
      .refine(tanggalKalenderValid, { error: 'Tanggal tidak valid', abort: true })
      .refine((tanggal) => tanggal >= tanggalPalingCepat(), {
        error: () => `Pemesanan paling lambat H-2: tanggal paling cepat ${formatTanggal(tanggalPalingCepat())}`,
        abort: true,
      })
      .refine((tanggal) => tanggal <= tanggalPalingLambat(), {
        error: () => `Tanggal paling lambat yang bisa dipilih adalah ${formatTanggal(tanggalPalingLambat())}`,
      }),
    metodeTerima: z.enum(['ambil', 'kirim'], { error: 'Cara terima harus diambil atau dikirim' }),
    skemaBayar: z.enum(['dp', 'lunas'], { error: 'Skema bayar harus DP atau lunas' }),
    alamatKirim: z.string().trim(),
    catatan: z
      .string()
      .trim()
      .max(255, { error: 'Catatan maksimal 255 karakter' })
      .transform((teks) => (teks === '' ? null : teks)),
  })
  .superRefine((nilai, konteks) => {
    // Satu kue hanya boleh satu baris, sesuai uq_detail_pesanan (id_pesanan, id_kue).
    const idDipakai = new Set<number>();
    for (const item of nilai.keranjang) {
      if (idDipakai.has(item.idKue)) {
        konteks.addIssue({ code: 'custom', path: ['keranjang'], message: 'Keranjang berisi rasa yang sama dua kali' });
        break;
      }
      idDipakai.add(item.idKue);
    }

    if (nilai.metodeTerima === 'kirim') {
      // AB-03: pesanan dikirim wajib alamat dan wajib DP (ongkir baru diketahui saat pelunasan).
      if (nilai.alamatKirim.length < 10 || nilai.alamatKirim.length > 500) {
        konteks.addIssue({ code: 'custom', path: ['alamatKirim'], message: 'Alamat kirim harus 10 sampai 500 karakter' });
      }
      if (nilai.skemaBayar !== 'dp') {
        konteks.addIssue({ code: 'custom', path: ['skemaBayar'], message: 'Pesanan yang dikirim wajib memakai DP 50%' });
      }
    }
  });

export type DataCheckout = z.infer<typeof skemaCheckout>;
