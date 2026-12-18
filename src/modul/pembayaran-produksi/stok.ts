import 'server-only';
import type { Transaksi } from '@/lib/db';
import { GalatAplikasi } from '@/lib/db/galat';
import { riwayatStok } from '@/lib/db/skema';
import { ubahStokBahan } from '@/modul/inventori-pembelian/stok';

// [AI] prompt: "Lanjutkan ke LANGKAH 3 sesuai panduan project: implementasikan catatMutasiStok, buat Server Action pada actions.ts, form penyesuaian stok, dan halaman /dapur/stok/penyesuaian/baru secara transaksional serta cegah stok negatif."
//   Tugas 7 · Adelio
// Nilai jenis mutasi yang sah sesuai constraint ck_riwayat_jenis di basis data.
export type JenisMutasiStok =
  | 'masuk_pembelian'
  | 'keluar_produksi'
  | 'penyesuaian';

// [AI] prompt: "Lanjutkan ke LANGKAH 3 sesuai panduan project: implementasikan catatMutasiStok, buat Server Action pada actions.ts, form penyesuaian stok, dan halaman /dapur/stok/penyesuaian/baru secara transaksional serta cegah stok negatif."
//   Tugas 7 · Adelio
// Sumber mutasi sesuai constraint ck_riwayat_sumber:
// - keluar_produksi wajib menyertakan idPesanan
// - masuk_pembelian wajib menyertakan idPembelian
// - penyesuaian wajib menyertakan keterangan
export type SumberMutasiStok = {
  dicatatOleh: number;
  idPesanan?: number | null;
  idPembelian?: number | null;
  keterangan?: string | null;
};

// [AI] prompt: "Lanjutkan ke LANGKAH 3 sesuai panduan project: implementasikan catatMutasiStok, buat Server Action pada actions.ts, form penyesuaian stok, dan halaman /dapur/stok/penyesuaian/baru secara transaksional serta cegah stok negatif."
//   Tugas 7 · Adelio
/**
 * Mengubah stok bahan dan menulis log ke riwayat_stok dalam satu transaksi (tx).
 * Kontrak integrasi antarmodul (Tugas 5 D.2): dipakai oleh penyesuaian dapur,
 * potong stok produksi, serta penerimaan PO dan belanja eceran.
 */
export async function catatMutasiStok(
  tx: Transaksi,
  idBahan: number,
  jumlah: string,
  jenis: JenisMutasiStok,
  sumber: SumberMutasiStok,
): Promise<{ idRiwayat: number; stokSesudah: string }> {
  const jumlahBersih = jumlah.trim();
  const angkaJumlah = Number(jumlahBersih);

  if (!Number.isInteger(sumber.dicatatOleh) || sumber.dicatatOleh <= 0) {
    throw new GalatAplikasi(
      'PENCATAT_TIDAK_VALID',
      'Pengguna pencatat mutasi stok tidak valid.',
    );
  }

  if (jenis === 'masuk_pembelian') {
    if (!Number.isFinite(angkaJumlah) || angkaJumlah <= 0) {
      throw new GalatAplikasi(
        'JUMLAH_TIDAK_VALID',
        'Mutasi masuk pembelian harus bernilai positif.',
      );
    }
    if (!sumber.idPembelian) {
      throw new GalatAplikasi(
        'SUMBER_TIDAK_VALID',
        'Mutasi masuk pembelian wajib menyertakan data pembelian.',
      );
    }
  } else if (jenis === 'keluar_produksi') {
    if (!Number.isFinite(angkaJumlah) || angkaJumlah >= 0) {
      throw new GalatAplikasi(
        'JUMLAH_TIDAK_VALID',
        'Mutasi keluar produksi harus bernilai negatif.',
      );
    }
    if (!sumber.idPesanan) {
      throw new GalatAplikasi(
        'SUMBER_TIDAK_VALID',
        'Mutasi keluar produksi wajib menyertakan data pesanan.',
      );
    }
  } else if (!sumber.keterangan || sumber.keterangan.trim() === '') {
    throw new GalatAplikasi(
      'SUMBER_TIDAK_VALID',
      'Penyesuaian stok wajib menyertakan keterangan.',
    );
  }

  // Ubah stok di bahan_baku terlebih dahulu agar constraint stok >= 0 dan kunci baris berjalan atomik.
  const stokSesudah = await ubahStokBahan(tx, idBahan, jumlahBersih);

  const [riwayatBaru] = await tx
    .insert(riwayatStok)
    .values({
      idBahan,
      jenis,
      jumlah: jumlahBersih,
      stokSesudah,
      idPesanan: sumber.idPesanan ?? null,
      idPembelian: sumber.idPembelian ?? null,
      dicatatOleh: sumber.dicatatOleh,
      keterangan: sumber.keterangan?.trim() || null,
    })
    .returning({
      idRiwayat: riwayatStok.idRiwayat,
      stokSesudah: riwayatStok.stokSesudah,
    });

  return riwayatBaru;
}
