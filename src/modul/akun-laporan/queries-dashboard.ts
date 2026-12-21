// [AI] prompt: "Ganti placeholder dashboard /admin dengan ringkasan dari basis data: pembayaran menunggu verifikasi, pesanan per status untuk 7 hari ke depan, kuota tersisa hari ini dan besok, serta bahan di bawah stok minimum, masing-masing bertautan ke halamannya."
//   Tugas 9 · Willy
// Query baca untuk Dashboard admin (W-07). Dashboard hanya MEMBACA tabel modul lain (boleh menurut
// CONTRIBUTING.md), tidak pernah menulis. Semua angka dihitung di SQL (COUNT, SUM), bukan dijumlah di JavaScript.
import 'server-only';

import { and, asc, between, count, eq, gt, inArray, lte, min, ne, or, sql, sum } from 'drizzle-orm';
import { db } from '@/lib/db';
import { bahanBaku, kuotaHarian, pembayaran, pesanan } from '@/lib/db/skema';

// [AI] prompt: "Ganti placeholder dashboard /admin dengan ringkasan dari basis data: pembayaran menunggu verifikasi, pesanan per status untuk 7 hari ke depan, kuota tersisa hari ini dan besok, serta bahan di bawah stok minimum, masing-masing bertautan ke halamannya."
//   Tugas 9 · Willy
// Urutan status mengikuti perjalanan pesanan, supaya kartu dibaca dari kiri ke kanan seperti alur kerja.
export const URUTAN_STATUS_PESANAN = [
  { status: 'menunggu_pembayaran', label: 'Menunggu pembayaran' },
  { status: 'menunggu_verifikasi', label: 'Menunggu verifikasi' },
  { status: 'terkonfirmasi', label: 'Terkonfirmasi' },
  { status: 'diproduksi', label: 'Diproduksi' },
  { status: 'siap', label: 'Siap' },
  { status: 'selesai', label: 'Selesai' },
  { status: 'dibatalkan', label: 'Dibatalkan' },
] as const;

// [AI] prompt: "Ganti placeholder dashboard /admin dengan ringkasan dari basis data: pembayaran menunggu verifikasi, pesanan per status untuk 7 hari ke depan, kuota tersisa hari ini dan besok, serta bahan di bawah stok minimum, masing-masing bertautan ke halamannya."
//   Tugas 9 · Willy
// "2026-12-31" + 1 → "2027-01-01". Dihitung di UTC agar tidak bergeser karena zona waktu server.
export function tambahHari(tanggal: string, jumlahHari: number): string {
  const [tahun, bulan, hari] = tanggal.split('-').map(Number);
  return new Date(Date.UTC(tahun, bulan - 1, hari + jumlahHari)).toISOString().slice(0, 10);
}

// [AI] prompt: "Ganti placeholder dashboard /admin dengan ringkasan dari basis data: pembayaran menunggu verifikasi, pesanan per status untuk 7 hari ke depan, kuota tersisa hari ini dan besok, serta bahan di bawah stok minimum, masing-masing bertautan ke halamannya."
//   Tugas 9 · Willy
// AB-04: pesanan "menunggu_pembayaran" yang batas_bayar-nya sudah lewat dianggap kedaluwarsa dan slotnya
// sudah dilepas, jadi tidak dihitung. Syarat ini sama dengan hitungan kuota di modul Katalog (Jiyad),
// sehingga angka di dashboard cocok dengan halaman /admin/kuota.
const pesananBelumKedaluwarsa = or(
  ne(pesanan.statusPesanan, 'menunggu_pembayaran'),
  gt(pesanan.batasBayar, sql`now()`),
);

// [AI] prompt: "Ganti placeholder dashboard /admin dengan ringkasan dari basis data: pembayaran menunggu verifikasi, pesanan per status untuk 7 hari ke depan, kuota tersisa hari ini dan besok, serta bahan di bawah stok minimum, masing-masing bertautan ke halamannya."
//   Tugas 9 · Willy
// Setara SQL:
//   SELECT COUNT(*), SUM(nominal), MIN(waktu_lapor) FROM pembayaran WHERE status_verifikasi = 'menunggu';
export async function ambilRingkasanVerifikasi() {
  const [hasil] = await db
    .select({
      jumlah: count(),
      totalNominal: sum(pembayaran.nominal), // NUMERIC → string, atau null bila tidak ada baris
      laporTerlama: min(pembayaran.waktuLapor),
    })
    .from(pembayaran)
    .where(eq(pembayaran.statusVerifikasi, 'menunggu'));

  return {
    jumlah: hasil.jumlah,
    totalNominal: hasil.totalNominal ?? '0',
    laporTerlama: hasil.laporTerlama,
  };
}

// [AI] prompt: "Ganti placeholder dashboard /admin dengan ringkasan dari basis data: pembayaran menunggu verifikasi, pesanan per status untuk 7 hari ke depan, kuota tersisa hari ini dan besok, serta bahan di bawah stok minimum, masing-masing bertautan ke halamannya."
//   Tugas 9 · Willy
// Tanggal pesanan adalah tanggal ambil/kirim, yaitu kuota_harian.tanggal (bukan waktu_pesan).
// Setara SQL:
//   SELECT p.status_pesanan, COUNT(*), SUM(p.total)
//   FROM pesanan p JOIN kuota_harian k ON k.id_kuota = p.id_kuota
//   WHERE k.tanggal BETWEEN $awal AND $akhir
//     AND (p.status_pesanan <> 'menunggu_pembayaran' OR p.batas_bayar > now())
//   GROUP BY p.status_pesanan;
export async function ambilPesananPerStatus(awal: string, akhir: string) {
  const baris = await db
    .select({
      status: pesanan.statusPesanan,
      jumlah: count(),
      nilai: sum(pesanan.total),
    })
    .from(pesanan)
    .innerJoin(kuotaHarian, eq(pesanan.idKuota, kuotaHarian.idKuota))
    .where(and(between(kuotaHarian.tanggal, awal, akhir), pesananBelumKedaluwarsa))
    .groupBy(pesanan.statusPesanan);

  // GROUP BY hanya mengembalikan status yang ada pesanannya; status lain ditampilkan 0.
  return URUTAN_STATUS_PESANAN.map(({ status, label }) => {
    const ditemukan = baris.find((b) => b.status === status);
    return { status, label, jumlah: ditemukan?.jumlah ?? 0, nilai: ditemukan?.nilai ?? '0' };
  });
}

// [AI] prompt: "Ganti placeholder dashboard /admin dengan ringkasan dari basis data: pembayaran menunggu verifikasi, pesanan per status untuk 7 hari ke depan, kuota tersisa hari ini dan besok, serta bahan di bawah stok minimum, masing-masing bertautan ke halamannya."
//   Tugas 9 · Willy
// Terisi = pesanan aktif pada tanggal itu: bukan dibatalkan dan belum kedaluwarsa (AB-02, AB-04).
// Syarat pesanan aktif diletakkan di ON milik LEFT JOIN, supaya tanggal tanpa pesanan tetap muncul dengan 0.
// Setara SQL:
//   SELECT k.id_kuota, k.tanggal, k.kapasitas, COUNT(p.id_pesanan) AS terisi,
//          GREATEST(k.kapasitas - COUNT(p.id_pesanan), 0) AS sisa
//   FROM kuota_harian k
//   LEFT JOIN pesanan p ON p.id_kuota = k.id_kuota AND p.status_pesanan <> 'dibatalkan'
//                      AND (p.status_pesanan <> 'menunggu_pembayaran' OR p.batas_bayar > now())
//   WHERE k.tanggal IN ($hariIni, $besok)
//   GROUP BY k.id_kuota;
export async function ambilKuotaTersisa(daftarTanggal: string[]) {
  const baris = await db
    .select({
      idKuota: kuotaHarian.idKuota,
      tanggal: kuotaHarian.tanggal,
      kapasitas: kuotaHarian.kapasitas,
      terisi: count(pesanan.idPesanan),
      sisa: sql<number>`greatest(${kuotaHarian.kapasitas} - count(${pesanan.idPesanan}), 0)::int`,
    })
    .from(kuotaHarian)
    .leftJoin(
      pesanan,
      and(
        eq(pesanan.idKuota, kuotaHarian.idKuota),
        ne(pesanan.statusPesanan, 'dibatalkan'),
        pesananBelumKedaluwarsa,
      ),
    )
    .where(inArray(kuotaHarian.tanggal, daftarTanggal))
    .groupBy(kuotaHarian.idKuota);

  // Tanggal yang belum punya baris kuota_harian tetap ditampilkan (null), supaya admin tahu harus membukanya.
  return daftarTanggal.map((tanggal) => ({
    tanggal,
    kuota: baris.find((b) => b.tanggal === tanggal) ?? null,
  }));
}

// [AI] prompt: "Ganti placeholder dashboard /admin dengan ringkasan dari basis data: pembayaran menunggu verifikasi, pesanan per status untuk 7 hari ke depan, kuota tersisa hari ini dan besok, serta bahan di bawah stok minimum, masing-masing bertautan ke halamannya."
//   Tugas 9 · Willy
// Batasnya "stok ≤ minimum", sama dengan penanda stok kritis di /admin/bahan (modul Inventori, AB-08),
// supaya jumlah di dashboard cocok dengan halaman yang ditautkan. Bahan nonaktif tidak dihitung.
const syaratStokKritis = and(
  eq(bahanBaku.statusAktif, true),
  lte(bahanBaku.stokSaatIni, bahanBaku.stokMinimum),
);

// [AI] prompt: "Ganti placeholder dashboard /admin dengan ringkasan dari basis data: pembayaran menunggu verifikasi, pesanan per status untuk 7 hari ke depan, kuota tersisa hari ini dan besok, serta bahan di bawah stok minimum, masing-masing bertautan ke halamannya."
//   Tugas 9 · Willy
// Jumlah dihitung dengan COUNT, lalu daftar dibatasi beberapa bahan yang paling kritis
// (stok dibagi minimum paling kecil; NULLIF mencegah pembagian dengan nol bila minimum 0).
// Setara SQL:
//   SELECT COUNT(*) FROM bahan_baku WHERE status_aktif AND stok_saat_ini <= stok_minimum;
//   SELECT ... FROM bahan_baku WHERE (syarat sama)
//   ORDER BY stok_saat_ini / NULLIF(stok_minimum, 0) NULLS FIRST, nama_bahan LIMIT $batas;
export async function ambilBahanStokKritis(batas: number) {
  const [[hasilJumlah], daftar] = await Promise.all([
    db.select({ jumlah: count() }).from(bahanBaku).where(syaratStokKritis),
    db
      .select({
        idBahan: bahanBaku.idBahan,
        namaBahan: bahanBaku.namaBahan,
        satuan: bahanBaku.satuan,
        stokSaatIni: bahanBaku.stokSaatIni,
        stokMinimum: bahanBaku.stokMinimum,
      })
      .from(bahanBaku)
      .where(syaratStokKritis)
      .orderBy(
        sql`${bahanBaku.stokSaatIni} / nullif(${bahanBaku.stokMinimum}, 0) nulls first`,
        asc(bahanBaku.namaBahan),
      )
      .limit(batas),
  ]);

  return { jumlah: hasilJumlah.jumlah, daftar };
}
