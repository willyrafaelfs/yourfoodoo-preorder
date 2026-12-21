// [AI] prompt: "Buat halaman /admin/laporan/penjualan dengan filter rentang tanggal ambil atau kirim, yang memakai query agregat COUNT, SUM, dan GROUP BY untuk jumlah pesanan, jumlah kue per rasa, dan nilai penjualan."
//   Tugas 9 · Willy
// Query baca untuk laporan (W-17, W-18) dan ekspor CSV-nya. Laporan hanya MEMBACA tabel modul lain.
// Semua penjumlahan dikerjakan PostgreSQL (COUNT, SUM, GROUP BY) supaya angka NUMERIC tidak dijumlah
// sebagai float di JavaScript.
import 'server-only';

import { and, asc, between, count, countDistinct, desc, eq, notInArray, sql, sum } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/lib/db';
import {
  detailPesanan,
  kue,
  kuotaHarian,
  pembayaran,
  pembelianBahan,
  pengeluaranOperasional,
  pengguna,
  pesanan,
  supplier,
} from '@/lib/db/skema';
import { bulanIniWIB, rentangBulan } from '@/lib/util/waktu-wib';
import { skemaFilterBulan, skemaFilterRentang, type FilterRentang } from './validasi';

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

// [AI] prompt: "Buat halaman /admin/laporan/laba-bersih dengan filter bulan yang menghitung laba bersih sesuai AB-12, yaitu pembayaran diterima dikurangi pembelian bahan yang diterima dan pengeluaran operasional, masing-masing bisa ditelusuri ke daftar transaksinya."
//   Tugas 9 · Willy
// Filter bulan laporan laba bersih: bulan sah beserta tanggal awal-akhirnya, atau pesan galat.
// Bulan yang tidak ada di URL diisi bulan ini (WIB); bulan yang salah ditolak, tidak diganti diam-diam.
export type FilterBulanLaporan = { bulan: string; awal: string; akhir: string };

// [AI] prompt: "Buat halaman /admin/laporan/laba-bersih dengan filter bulan yang menghitung laba bersih sesuai AB-12, yaitu pembayaran diterima dikurangi pembelian bahan yang diterima dan pengeluaran operasional, masing-masing bisa ditelusuri ke daftar transaksinya."
//   Tugas 9 · Willy
export function tentukanFilterBulanLaporan(
  bulanDariUrl: string | string[] | undefined,
): { sah: true; filter: FilterBulanLaporan } | { sah: false; isian: string; galat: string[] } {
  const isian = (Array.isArray(bulanDariUrl) ? bulanDariUrl[0] : bulanDariUrl) ?? bulanIniWIB();
  const hasil = skemaFilterBulan.safeParse({ bulan: isian });
  if (!hasil.success) {
    return { sah: false, isian, galat: z.flattenError(hasil.error).fieldErrors.bulan ?? [] };
  }
  return { sah: true, filter: { bulan: hasil.data.bulan, ...rentangBulan(hasil.data.bulan) } };
}

// [AI] prompt: "Buat halaman /admin/laporan/laba-bersih dengan filter bulan yang menghitung laba bersih sesuai AB-12, yaitu pembayaran diterima dikurangi pembelian bahan yang diterima dan pengeluaran operasional, masing-masing bisa ditelusuri ke daftar transaksinya."
//   Tugas 9 · Willy
// AB-12: tiga komponen, masing-masing dengan tanggal patokannya sendiri.
//   Pemasukan    : pembayaran berstatus 'diterima', menurut TANGGAL VERIFIKASI (uang dipastikan masuk).
//                  Status 'dikembalikan' (refund) dan 'ditolak' tidak ikut, karena uangnya tidak tinggal di toko.
//                  waktu_verifikasi bertipe TIMESTAMPTZ, jadi diubah dulu ke jam WIB sebelum diambil tanggalnya;
//                  tanpa itu, verifikasi pukul 00.30 WIB tanggal 1 bisa terhitung ke bulan sebelumnya (UTC).
//   Belanja bahan: pembelian_bahan berstatus 'diterima' menurut tanggal_diterima, dari total_biaya (PO dan eceran).
//   Operasional  : pengeluaran_operasional menurut tanggal.
function syaratPemasukan({ awal, akhir }: FilterBulanLaporan) {
  return and(
    eq(pembayaran.statusVerifikasi, 'diterima'),
    sql`(${pembayaran.waktuVerifikasi} at time zone 'Asia/Jakarta')::date between ${awal} and ${akhir}`,
  );
}

// [AI] prompt: "Buat halaman /admin/laporan/laba-bersih dengan filter bulan yang menghitung laba bersih sesuai AB-12, yaitu pembayaran diterima dikurangi pembelian bahan yang diterima dan pengeluaran operasional, masing-masing bisa ditelusuri ke daftar transaksinya."
//   Tugas 9 · Willy
function syaratBelanjaBahan({ awal, akhir }: FilterBulanLaporan) {
  return and(eq(pembelianBahan.status, 'diterima'), between(pembelianBahan.tanggalDiterima, awal, akhir));
}

// [AI] prompt: "Buat halaman /admin/laporan/laba-bersih dengan filter bulan yang menghitung laba bersih sesuai AB-12, yaitu pembayaran diterima dikurangi pembelian bahan yang diterima dan pengeluaran operasional, masing-masing bisa ditelusuri ke daftar transaksinya."
//   Tugas 9 · Willy
function syaratOperasional({ awal, akhir }: FilterBulanLaporan) {
  return between(pengeluaranOperasional.tanggal, awal, akhir);
}

// [AI] prompt: "Buat halaman /admin/laporan/laba-bersih dengan filter bulan yang menghitung laba bersih sesuai AB-12, yaitu pembayaran diterima dikurangi pembelian bahan yang diterima dan pengeluaran operasional, masing-masing bisa ditelusuri ke daftar transaksinya."
//   Tugas 9 · Willy
// Ringkasan laba bersih. Bentuknya sama dengan query 4f Tugas 6 (db/sql/05_uji_integritas.sql): tiga subquery
// SUM, lalu laba dihitung di SQL agar pengurangan NUMERIC tetap tepat sampai sen.
// Setara SQL:
//   SELECT pemasukan, belanja_bahan, operasional, pemasukan - (belanja_bahan + operasional) AS laba_bersih
//   FROM (SELECT (SELECT COALESCE(SUM(nominal), 0) FROM pembayaran WHERE <syarat pemasukan>) AS pemasukan,
//                (SELECT COALESCE(SUM(total_biaya), 0) FROM pembelian_bahan WHERE <syarat belanja>) AS belanja_bahan,
//                (SELECT COALESCE(SUM(nominal), 0) FROM pengeluaran_operasional WHERE <syarat operasional>) AS operasional
//        ) AS ringkas;
export async function ambilRingkasanLabaBersih(filter: FilterBulanLaporan) {
  const pemasukan = db
    .select({ jumlah: sql`coalesce(sum(${pembayaran.nominal}), 0)` })
    .from(pembayaran)
    .where(syaratPemasukan(filter));
  const belanjaBahan = db
    .select({ jumlah: sql`coalesce(sum(${pembelianBahan.totalBiaya}), 0)` })
    .from(pembelianBahan)
    .where(syaratBelanjaBahan(filter));
  const operasional = db
    .select({ jumlah: sql`coalesce(sum(${pengeluaranOperasional.nominal}), 0)` })
    .from(pengeluaranOperasional)
    .where(syaratOperasional(filter));

  const hasil = await db.execute<{
    pemasukan: string;
    belanja_bahan: string;
    operasional: string;
    laba_bersih: string;
  }>(sql`
    select pemasukan, belanja_bahan, operasional, pemasukan - (belanja_bahan + operasional) as laba_bersih
    from (select (${pemasukan}) as pemasukan, (${belanjaBahan}) as belanja_bahan, (${operasional}) as operasional) as ringkas
  `);

  const baris = hasil.rows[0];
  return {
    pemasukan: baris.pemasukan,
    belanjaBahan: baris.belanja_bahan,
    operasional: baris.operasional,
    labaBersih: baris.laba_bersih,
  };
}

// [AI] prompt: "Buat halaman /admin/laporan/laba-bersih dengan filter bulan yang menghitung laba bersih sesuai AB-12, yaitu pembayaran diterima dikurangi pembelian bahan yang diterima dan pengeluaran operasional, masing-masing bisa ditelusuri ke daftar transaksinya."
//   Tugas 9 · Willy
// Pecahan tiap komponen untuk keterangan di bawah angkanya (wireframe W-18), masing-masing GROUP BY:
// pemasukan per jenis bayar, belanja per jenis pembelian (PO/eceran), operasional per kategori.
export async function ambilPecahanLabaBersih(filter: FilterBulanLaporan) {
  const [pemasukanPerJenis, belanjaPerJenis, operasionalPerKategori] = await Promise.all([
    db
      .select({ kunci: pembayaran.jenis, jumlahTransaksi: count(), nilai: sum(pembayaran.nominal).mapWith(String) })
      .from(pembayaran)
      .where(syaratPemasukan(filter))
      .groupBy(pembayaran.jenis),
    db
      .select({
        kunci: pembelianBahan.jenis,
        jumlahTransaksi: count(),
        nilai: sum(pembelianBahan.totalBiaya).mapWith(String),
      })
      .from(pembelianBahan)
      .where(syaratBelanjaBahan(filter))
      .groupBy(pembelianBahan.jenis),
    db
      .select({
        kunci: pengeluaranOperasional.kategori,
        jumlahTransaksi: count(),
        nilai: sum(pengeluaranOperasional.nominal).mapWith(String),
      })
      .from(pengeluaranOperasional)
      .where(syaratOperasional(filter))
      .groupBy(pengeluaranOperasional.kategori),
  ]);
  return { pemasukanPerJenis, belanjaPerJenis, operasionalPerKategori };
}

// [AI] prompt: "Buat halaman /admin/laporan/laba-bersih dengan filter bulan yang menghitung laba bersih sesuai AB-12, yaitu pembayaran diterima dikurangi pembelian bahan yang diterima dan pengeluaran operasional, masing-masing bisa ditelusuri ke daftar transaksinya."
//   Tugas 9 · Willy
// Rincian transaksi tiap komponen, supaya setiap angka bisa ditelusuri sampai ke barisnya.
// Syaratnya memakai fungsi yang SAMA dengan ringkasan, jadi jumlah rincian pasti sama dengan angkanya.
// Setara SQL (pemasukan):
//   SELECT b.id_pembayaran, b.waktu_verifikasi, b.jenis, b.nominal, p.kode_pesanan, u.nama
//   FROM pembayaran b JOIN pesanan p ON p.id_pesanan = b.id_pesanan JOIN pengguna u ON u.id_pengguna = p.id_pelanggan
//   WHERE <syarat pemasukan> ORDER BY b.waktu_verifikasi;
export async function ambilRincianLabaBersih(filter: FilterBulanLaporan) {
  const [pemasukan, belanjaBahan, operasional] = await Promise.all([
    db
      .select({
        idPembayaran: pembayaran.idPembayaran,
        waktuVerifikasi: pembayaran.waktuVerifikasi,
        jenis: pembayaran.jenis,
        nominal: pembayaran.nominal,
        kodePesanan: pesanan.kodePesanan,
        namaPelanggan: pengguna.nama,
      })
      .from(pembayaran)
      .innerJoin(pesanan, eq(pembayaran.idPesanan, pesanan.idPesanan))
      .innerJoin(pengguna, eq(pesanan.idPelanggan, pengguna.idPengguna))
      .where(syaratPemasukan(filter))
      .orderBy(asc(pembayaran.waktuVerifikasi), asc(pembayaran.idPembayaran)),
    db
      .select({
        idPembelian: pembelianBahan.idPembelian,
        nomor: pembelianBahan.nomor,
        jenis: pembelianBahan.jenis,
        tanggalDiterima: pembelianBahan.tanggalDiterima,
        namaSupplier: supplier.namaToko,
        totalBiaya: pembelianBahan.totalBiaya,
      })
      .from(pembelianBahan)
      .innerJoin(supplier, eq(pembelianBahan.idSupplier, supplier.idSupplier))
      .where(syaratBelanjaBahan(filter))
      .orderBy(asc(pembelianBahan.tanggalDiterima), asc(pembelianBahan.nomor)),
    db
      .select({
        idPengeluaran: pengeluaranOperasional.idPengeluaran,
        tanggal: pengeluaranOperasional.tanggal,
        kategori: pengeluaranOperasional.kategori,
        deskripsi: pengeluaranOperasional.deskripsi,
        nominal: pengeluaranOperasional.nominal,
      })
      .from(pengeluaranOperasional)
      .where(syaratOperasional(filter))
      .orderBy(asc(pengeluaranOperasional.tanggal), asc(pengeluaranOperasional.idPengeluaran)),
  ]);
  return { pemasukan, belanjaBahan, operasional };
}
