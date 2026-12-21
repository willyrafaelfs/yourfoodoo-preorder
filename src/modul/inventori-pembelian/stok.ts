import 'server-only';
import { eq, sql } from 'drizzle-orm';
import type { Transaksi } from '@/lib/db';
import { ambilGalatPg, GalatAplikasi } from '@/lib/db/galat';
import { bahanBaku } from '@/lib/db/skema';

// [AI] prompt: "Periksa skema Drizzle tabel supplier dan bahan_baku terhadap db/sql/02_inventori_pembelian.sql, buat skema validasi Zod untuk form supplier dan bahan baku, serta fungsi ubahStokBahan sesuai kontrak untuk dipakai modul lain."
// Tugas 7 · Gerry
const POLA_SELISIH_DESIMAL = /^-?(?:\d+|\d+\.\d{1,3})$/;

// [AI] prompt: "Periksa skema Drizzle tabel supplier dan bahan_baku terhadap db/sql/02_inventori_pembelian.sql, buat skema validasi Zod untuk form supplier dan bahan baku, serta fungsi ubahStokBahan sesuai kontrak untuk dipakai modul lain."
// Tugas 7 · Gerry
/**
 * Menambah atau mengurangi stok satu bahan. WAJIB dipanggil di dalam transaksi (tx).
 * selisih: desimal dalam string, boleh negatif, ≠ 0, maks 3 desimal (contoh "-0.048").
 * Mengembalikan stok_saat_ini sesudah perubahan (string).
 * Riwayat stok TIDAK ditulis di sini; itu tugas catatMutasiStok milik modul Pembayaran & Produksi.
 */
export async function ubahStokBahan(
  tx: Transaksi,
  idBahan: number,
  selisih: string,
): Promise<string> {
  const selisihBersih = selisih.trim();
  if (!POLA_SELISIH_DESIMAL.test(selisihBersih) || Number(selisihBersih) === 0) {
    throw new GalatAplikasi(
      'SELISIH_TIDAK_VALID',
      'Selisih stok harus berupa angka desimal tidak nol (maksimal 3 desimal).',
    );
  }

  try {
    const diubah = await tx
      .update(bahanBaku)
      .set({ stokSaatIni: sql`${bahanBaku.stokSaatIni} + ${selisihBersih}` })
      .where(eq(bahanBaku.idBahan, idBahan))
      .returning({ stokSaatIni: bahanBaku.stokSaatIni });

    if (diubah.length === 0) {
      throw new GalatAplikasi('BAHAN_TIDAK_ADA', 'Bahan baku tidak ditemukan.');
    }

    return diubah[0].stokSaatIni;
  } catch (e) {
    if (e instanceof GalatAplikasi) throw e;
    const galatPg = ambilGalatPg(e);
    if (galatPg?.kode === '23514' && galatPg.constraint === 'ck_bahan_stok') {
      throw new GalatAplikasi(
        'STOK_KURANG',
        'Stok bahan tidak mencukupi untuk pengurangan ini.',
      );
    }
    throw e;
  }
}
