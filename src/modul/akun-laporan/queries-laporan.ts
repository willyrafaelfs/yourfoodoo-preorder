// [AI] prompt: "Buat halaman /admin/laporan/penjualan dengan filter rentang tanggal ambil atau kirim, yang memakai query agregat COUNT, SUM, dan GROUP BY untuk jumlah pesanan, jumlah kue per rasa, dan nilai penjualan."
//   Tugas 9 · Willy
// Query baca untuk laporan (W-17, W-18) dan ekspor CSV-nya. Laporan hanya MEMBACA tabel modul lain.
// Semua penjumlahan dikerjakan PostgreSQL (COUNT, SUM, GROUP BY) supaya angka NUMERIC tidak dijumlah
// sebagai float di JavaScript.
import 'server-only';

import { and, asc, between, count, countDistinct, desc, eq, notInArray, sql, sum } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/lib/db';
import { detailPesanan, kue, kuotaHarian, pesanan } from '@/lib/db/skema';
import { bulanIniWIB, rentangBulan } from '@/lib/util/waktu-wib';
import { skemaFilterRentang, type FilterRentang } from './validasi';

// [AI] prompt: "Buat halaman /admin/laporan/penjualan dengan filter rentang tanggal ambil atau kirim, yang memakai query agregat COUNT, SUM, dan GROUP BY untuk jumlah pesanan, jumlah kue per rasa, dan nilai penjualan."
//   Tugas 9 · Willy
// Hasil membaca filter dari URL: filter sah, atau pesan galat per kolom beserta isian aslinya
// (supaya form bisa menampilkan kembali apa yang diketik admin).
export type HasilFilterRentang =
  | { sah: true; filter: FilterRentang }
  | { sah: false; isian: { awal: string; akhir: string }; galat: { awal?: string[]; akhir?: string[] } };

// [AI] prompt: "Buat halaman /admin/laporan/penjualan dengan filter rentang tanggal ambil atau kirim, yang memakai query agregat COUNT, SUM, dan GROUP BY untuk jumlah pesanan, jumlah kue per rasa, dan nilai penjualan."
//   Tugas 9 · Willy
// Kolom yang tidak ada di URL diisi bulan ini (WIB); kolom yang ADA tetapi salah tidak diganti diam-diam,
// melainkan ditolak dengan pesan, supaya admin tidak mengira sedang melihat periode yang ia ketik.
export function tentukanFilterRentang(
  awalDariUrl: string | string[] | undefined,
  akhirDariUrl: string | string[] | undefined,
): HasilFilterRentang {
  const bawaan = rentangBulan(bulanIniWIB());
  const isian = {
    awal: (Array.isArray(awalDariUrl) ? awalDariUrl[0] : awalDariUrl) ?? bawaan.awal,
    akhir: (Array.isArray(akhirDariUrl) ? akhirDariUrl[0] : akhirDariUrl) ?? bawaan.akhir,
  };

  const hasil = skemaFilterRentang.safeParse(isian);
  if (hasil.success) return { sah: true, filter: hasil.data };
  return { sah: false, isian, galat: z.flattenError(hasil.error).fieldErrors };
}

// [AI] prompt: "Buat halaman /admin/laporan/penjualan dengan filter rentang tanggal ambil atau kirim, yang memakai query agregat COUNT, SUM, dan GROUP BY untuk jumlah pesanan, jumlah kue per rasa, dan nilai penjualan."
//   Tugas 9 · Willy
// Pesanan yang dihitung sebagai penjualan: tanggal ambil/kirim (kuota_harian.tanggal) di dalam periode,
// dan statusnya BUKAN 'menunggu_pembayaran' (belum ada uang masuk, bisa kedaluwarsa) dan BUKAN 'dibatalkan'.
// Status lain (menunggu_verifikasi, terkonfirmasi, diproduksi, siap, selesai) sudah melaporkan pembayaran.
export const STATUS_BUKAN_PENJUALAN = ['menunggu_pembayaran', 'dibatalkan'];

// [AI] prompt: "Buat halaman /admin/laporan/penjualan dengan filter rentang tanggal ambil atau kirim, yang memakai query agregat COUNT, SUM, dan GROUP BY untuk jumlah pesanan, jumlah kue per rasa, dan nilai penjualan."
//   Tugas 9 · Willy
function syaratPenjualan({ awal, akhir }: FilterRentang) {
  return and(
    between(kuotaHarian.tanggal, awal, akhir),
    notInArray(pesanan.statusPesanan, STATUS_BUKAN_PENJUALAN),
  );
}

// [AI] prompt: "Buat halaman /admin/laporan/penjualan dengan filter rentang tanggal ambil atau kirim, yang memakai query agregat COUNT, SUM, dan GROUP BY untuk jumlah pesanan, jumlah kue per rasa, dan nilai penjualan."
//   Tugas 9 · Willy
// Nilai penjualan = harga kue × jumlah (subtotal), TANPA ongkir: ongkir adalah titipan biaya kurir,
// bukan hasil jual kue. Ongkir ditampilkan terpisah.
// Setara SQL:
//   SELECT COUNT(*), COALESCE(SUM(p.subtotal), 0), COALESCE(SUM(p.ongkir), 0)
//   FROM pesanan p JOIN kuota_harian k ON k.id_kuota = p.id_kuota
//   WHERE k.tanggal BETWEEN $awal AND $akhir
//     AND p.status_pesanan NOT IN ('menunggu_pembayaran', 'dibatalkan');
//   SELECT COALESCE(SUM(d.qty), 0) FROM detail_pesanan d JOIN pesanan p ... (syarat sama);
export async function ambilTotalPenjualan(filter: FilterRentang) {
  const [[pesananTotal], [kueTotal]] = await Promise.all([
    db
      .select({
        jumlahPesanan: count(),
        nilaiPenjualan: sql<string>`coalesce(sum(${pesanan.subtotal}), 0)`,
        ongkir: sql<string>`coalesce(sum(${pesanan.ongkir}), 0)`,
      })
      .from(pesanan)
      .innerJoin(kuotaHarian, eq(pesanan.idKuota, kuotaHarian.idKuota))
      .where(syaratPenjualan(filter)),
    db
      .select({ jumlahKue: sql<number>`coalesce(sum(${detailPesanan.qty}), 0)::int` })
      .from(detailPesanan)
      .innerJoin(pesanan, eq(detailPesanan.idPesanan, pesanan.idPesanan))
      .innerJoin(kuotaHarian, eq(pesanan.idKuota, kuotaHarian.idKuota))
      .where(syaratPenjualan(filter)),
  ]);

  return { ...pesananTotal, jumlahKue: kueTotal.jumlahKue };
}

// [AI] prompt: "Buat halaman /admin/laporan/penjualan dengan filter rentang tanggal ambil atau kirim, yang memakai query agregat COUNT, SUM, dan GROUP BY untuk jumlah pesanan, jumlah kue per rasa, dan nilai penjualan."
//   Tugas 9 · Willy
// Per rasa: satu baris per kue yang terjual di periode itu, paling laris di atas.
// Setara SQL:
//   SELECT u.id_kue, u.nama_kue, COUNT(DISTINCT p.id_pesanan), SUM(d.qty), SUM(d.subtotal)
//   FROM detail_pesanan d
//   JOIN pesanan p ON p.id_pesanan = d.id_pesanan
//   JOIN kuota_harian k ON k.id_kuota = p.id_kuota
//   JOIN kue u ON u.id_kue = d.id_kue
//   WHERE (syarat penjualan)
//   GROUP BY u.id_kue, u.nama_kue
//   ORDER BY SUM(d.qty) DESC, u.nama_kue;
export async function ambilPenjualanPerRasa(filter: FilterRentang) {
  const jumlahKue = sql<number>`sum(${detailPesanan.qty})::int`;
  return db
    .select({
      idKue: kue.idKue,
      namaKue: kue.namaKue,
      jumlahPesanan: countDistinct(pesanan.idPesanan),
      jumlahKue,
      nilaiPenjualan: sum(detailPesanan.subtotal).mapWith(String),
    })
    .from(detailPesanan)
    .innerJoin(pesanan, eq(detailPesanan.idPesanan, pesanan.idPesanan))
    .innerJoin(kuotaHarian, eq(pesanan.idKuota, kuotaHarian.idKuota))
    .innerJoin(kue, eq(detailPesanan.idKue, kue.idKue))
    .where(syaratPenjualan(filter))
    .groupBy(kue.idKue, kue.namaKue)
    .orderBy(desc(jumlahKue), asc(kue.namaKue));
}

// [AI] prompt: "Buat halaman /admin/laporan/penjualan dengan filter rentang tanggal ambil atau kirim, yang memakai query agregat COUNT, SUM, dan GROUP BY untuk jumlah pesanan, jumlah kue per rasa, dan nilai penjualan."
//   Tugas 9 · Willy
// Per tanggal ambil/kirim: hanya tanggal yang punya penjualan, urut dari yang paling awal.
// Setara SQL:
//   SELECT k.tanggal, COUNT(*), SUM(p.subtotal), COALESCE(SUM(p.ongkir), 0)
//   FROM pesanan p JOIN kuota_harian k ON k.id_kuota = p.id_kuota
//   WHERE (syarat penjualan)
//   GROUP BY k.tanggal ORDER BY k.tanggal;
export async function ambilPenjualanPerTanggal(filter: FilterRentang) {
  return db
    .select({
      tanggal: kuotaHarian.tanggal,
      jumlahPesanan: count(),
      nilaiPenjualan: sum(pesanan.subtotal).mapWith(String),
      ongkir: sql<string>`coalesce(sum(${pesanan.ongkir}), 0)`,
    })
    .from(pesanan)
    .innerJoin(kuotaHarian, eq(pesanan.idKuota, kuotaHarian.idKuota))
    .where(syaratPenjualan(filter))
    .groupBy(kuotaHarian.tanggal)
    .orderBy(asc(kuotaHarian.tanggal));
}
