// [AI] prompt: "Buat fungsi ubahStatusPesanan sesuai kontrak yang mengunci baris pesanan dan hanya mengizinkan transisi status yang sah, lalu buat skema validasi server untuk form kuota harian."
//   Tugas 8 · Jiyad
import 'server-only';

import { eq, sql } from 'drizzle-orm';
import type { Transaksi } from '@/lib/db';
import { GalatAplikasi } from '@/lib/db/galat';
import { pesanan } from '@/lib/db/skema';

// [AI] prompt: "Buat fungsi ubahStatusPesanan sesuai kontrak yang mengunci baris pesanan dan hanya mengizinkan transisi status yang sah, lalu buat skema validasi server untuk form kuota harian."
//   Tugas 8 · Jiyad
export type StatusPesanan =
  | 'menunggu_pembayaran'
  | 'menunggu_verifikasi'
  | 'terkonfirmasi'
  | 'diproduksi'
  | 'siap'
  | 'selesai'
  | 'dibatalkan';

// [AI] prompt: "Buat fungsi ubahStatusPesanan sesuai kontrak yang mengunci baris pesanan dan hanya mengizinkan transisi status yang sah, lalu buat skema validasi server untuk form kuota harian."
//   Tugas 8 · Jiyad
export type StatusPembayaranPesanan = 'belum_bayar' | 'dp' | 'lunas';

// [AI] prompt: "Buat fungsi ubahStatusPesanan sesuai kontrak yang mengunci baris pesanan dan hanya mengizinkan transisi status yang sah, lalu buat skema validasi server untuk form kuota harian."
//   Tugas 8 · Jiyad
const TRANSISI_STATUS: Record<StatusPesanan, readonly StatusPesanan[]> = {
  menunggu_pembayaran: ['menunggu_verifikasi', 'dibatalkan'],
  menunggu_verifikasi: ['terkonfirmasi', 'menunggu_pembayaran', 'dibatalkan'],
  terkonfirmasi: ['diproduksi', 'dibatalkan'],
  diproduksi: ['siap'],
  siap: ['selesai'],
  selesai: [],
  dibatalkan: [],
};

// [AI] prompt: "Buat fungsi ubahStatusPesanan sesuai kontrak yang mengunci baris pesanan dan hanya mengizinkan transisi status yang sah, lalu buat skema validasi server untuk form kuota harian."
//   Tugas 8 · Jiyad
/** Memastikan perubahan status konsisten dan mengunci baris sampai transaksi selesai. */
export async function ubahStatusPesanan(
  tx: Transaksi,
  idPesanan: number,
  statusBaru: StatusPesanan,
  opsi?: { statusPembayaran?: StatusPembayaranPesanan; alasanBatal?: string },
): Promise<void> {
  const [dataPesanan] = await tx
    .select({
      statusPesanan: pesanan.statusPesanan,
      statusPembayaran: pesanan.statusPembayaran,
    })
    .from(pesanan)
    .where(eq(pesanan.idPesanan, idPesanan))
    .for('update');

  if (!dataPesanan) {
    throw new GalatAplikasi('PESANAN_TIDAK_ADA', 'Pesanan tidak ditemukan.');
  }

  const statusSekarang = dataPesanan.statusPesanan as StatusPesanan;
  const pembayaranBaru = opsi?.statusPembayaran ?? dataPesanan.statusPembayaran;
  const hanyaUbahPembayaran =
    statusBaru === statusSekarang &&
    opsi?.statusPembayaran !== undefined &&
    opsi.statusPembayaran !== dataPesanan.statusPembayaran &&
    opsi.alasanBatal === undefined;

  if (statusBaru === statusSekarang ? !hanyaUbahPembayaran : !TRANSISI_STATUS[statusSekarang].includes(statusBaru)) {
    throw new GalatAplikasi(
      'TRANSISI_TIDAK_SAH',
      `Status pesanan tidak bisa diubah dari ${statusSekarang} ke ${statusBaru}.`,
    );
  }

  if (statusBaru === 'dibatalkan' && !opsi?.alasanBatal?.trim()) {
    throw new GalatAplikasi('ALASAN_BATAL_WAJIB', 'Alasan pembatalan wajib diisi.');
  }

  if (statusBaru === 'dibatalkan' && (opsi?.alasanBatal?.trim().length ?? 0) > 255) {
    throw new GalatAplikasi('ALASAN_BATAL_TERLALU_PANJANG', 'Alasan pembatalan maksimal 255 karakter.');
  }

  if (statusBaru === 'selesai' && pembayaranBaru !== 'lunas') {
    throw new GalatAplikasi('PESANAN_BELUM_LUNAS', 'Pesanan hanya bisa diselesaikan setelah pembayaran lunas.');
  }

  await tx
    .update(pesanan)
    .set({
      statusPesanan: statusBaru,
      ...(opsi?.statusPembayaran !== undefined
        ? { statusPembayaran: opsi.statusPembayaran }
        : {}),
      ...(statusBaru === 'dibatalkan'
        ? { alasanBatal: opsi?.alasanBatal?.trim() }
        : {}),
    })
    .where(eq(pesanan.idPesanan, idPesanan));
}

// [AI] prompt: "Tambahkan fungsi isiOngkirPesanan sesuai kontrak yang mengunci baris pesanan, memeriksa metode kirim, status, dan status pembayaran, lalu mengisi ongkir dan menghitung ulang total."
//   Tugas 9 · Jiyad
/** AB-11. Mengisi ongkir pesanan dikirim dan menghitung ulang total = subtotal + ongkir. WAJIB di dalam transaksi tx.
 *  Hanya untuk metode 'kirim', status terkonfirmasi/diproduksi/siap, dan status pembayaran 'dp'.
 *  ongkir: string rupiah bulat 0–500000. Melempar GalatAplikasi 'ONGKIR_TIDAK_SAH' dengan pesan yang jelas. */
export async function isiOngkirPesanan(tx: Transaksi, idPesanan: number, ongkir: string): Promise<void> {
  // Hanya digit (rupiah bulat): menolak "", "12,5", "-1", dan "1e3" sebelum menyentuh basis data.
  if (!/^\d{1,7}$/.test(ongkir) || Number(ongkir) > 500000) {
    throw new GalatAplikasi('ONGKIR_TIDAK_SAH', 'Ongkir harus berupa rupiah bulat antara 0 dan 500.000.');
  }

  // Kunci baris supaya status dan pembayaran yang diperiksa tidak berubah sebelum UPDATE di bawah.
  const [dataPesanan] = await tx
    .select({
      metodeTerima: pesanan.metodeTerima,
      statusPesanan: pesanan.statusPesanan,
      statusPembayaran: pesanan.statusPembayaran,
    })
    .from(pesanan)
    .where(eq(pesanan.idPesanan, idPesanan))
    .for('update');

  if (!dataPesanan) {
    throw new GalatAplikasi('PESANAN_TIDAK_ADA', 'Pesanan tidak ditemukan.');
  }

  if (dataPesanan.metodeTerima !== 'kirim') {
    throw new GalatAplikasi('ONGKIR_TIDAK_SAH', 'Ongkir hanya untuk pesanan yang dikirim.');
  }

  if (!['terkonfirmasi', 'diproduksi', 'siap'].includes(dataPesanan.statusPesanan)) {
    throw new GalatAplikasi(
      'ONGKIR_TIDAK_SAH',
      'Ongkir hanya bisa diisi untuk pesanan yang sudah terkonfirmasi, diproduksi, atau siap.',
    );
  }

  if (dataPesanan.statusPembayaran !== 'dp') {
    throw new GalatAplikasi('ONGKIR_TIDAK_SAH', 'Ongkir hanya bisa diisi saat pembayaran baru berstatus DP.');
  }

  // Total dihitung di basis data dengan NUMERIC agar tidak ada selisih pembulatan angka desimal JavaScript.
  await tx
    .update(pesanan)
    .set({ ongkir, total: sql`${pesanan.subtotal} + ${ongkir}::numeric` })
    .where(eq(pesanan.idPesanan, idPesanan));
}
