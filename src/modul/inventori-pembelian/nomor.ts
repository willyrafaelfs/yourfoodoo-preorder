import 'server-only';
import { like } from 'drizzle-orm';
import type { Transaksi } from '@/lib/db';
import { ambilGalatPg } from '@/lib/db/galat';
import { pembelianBahan } from '@/lib/db/skema';

// [AI] prompt: "Buat skema validasi server untuk form PO dan form penerimaan dengan pesan galat spesifik per baris, serta fungsi pembuat nomor PO-yymm-nnn yang mencoba ulang bila nomor bentrok."
//   Tugas 8 · Gerry
const BATAS_COBA_NOMOR_PO = 3;

// [AI] prompt: "Buat skema validasi server untuk form PO dan form penerimaan dengan pesan galat spesifik per baris, serta fungsi pembuat nomor PO-yymm-nnn yang mencoba ulang bila nomor bentrok."
//   Tugas 8 · Gerry
// Menghasilkan nomor PO berikutnya untuk bulan dari tanggal PO (format PO-yymm-nnn).
export async function buatNomorPoBerikutnya(
  tx: Transaksi,
  tanggalPo: string,
): Promise<string> {
  const yy = tanggalPo.slice(2, 4);
  const mm = tanggalPo.slice(5, 7);
  const prefiks = `PO-${yy}${mm}-`;

  const daftar = await tx
    .select({ nomor: pembelianBahan.nomor })
    .from(pembelianBahan)
    .where(like(pembelianBahan.nomor, `${prefiks}%`));

  let urutTerbesar = 0;
  for (const baris of daftar) {
    const bagian = baris.nomor.slice(prefiks.length);
    if (/^\d+$/.test(bagian)) {
      const angka = Number(bagian);
      if (angka > urutTerbesar) urutTerbesar = angka;
    }
  }

  return `${prefiks}${String(urutTerbesar + 1).padStart(3, '0')}`;
}

// [AI] prompt: "Buat skema validasi server untuk form PO dan form penerimaan dengan pesan galat spesifik per baris, serta fungsi pembuat nomor PO-yymm-nnn yang mencoba ulang bila nomor bentrok."
//   Tugas 8 · Gerry
// Jika dua admin menyimpan PO di bulan yang sama pada saat bersamaan, keduanya bisa membaca
// nomor terbesar yang sama lalu salah satunya ditolak constraint UNIQUE `uq_pembelian_nomor` (23505).
// Penanganan: tangkap bentrok nomor itu dan buat ulang nomor PO paling banyak 3 kali.
export async function simpanDenganNomorPo<T>(
  jalankan: (percobaanKe: number) => Promise<T>,
): Promise<T> {
  for (let percobaan = 1; percobaan <= BATAS_COBA_NOMOR_PO; percobaan++) {
    try {
      return await jalankan(percobaan);
    } catch (e) {
      const galatPg = ambilGalatPg(e);
      const bentrokNomor =
        galatPg?.kode === '23505' && galatPg.constraint === 'uq_pembelian_nomor';
      if (!bentrokNomor || percobaan === BATAS_COBA_NOMOR_PO) {
        throw e;
      }
    }
  }
  throw new Error('Gagal membuat nomor PO unik.');
}
