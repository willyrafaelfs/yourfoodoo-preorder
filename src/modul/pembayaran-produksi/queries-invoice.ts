import 'server-only';
import { and, asc, eq, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { detailPesanan, kue, kuotaHarian, pembayaran, pengguna, pesanan } from '@/lib/db/skema';

// [AI] prompt: "Buat halaman /pesanan/[kode]/invoice dengan komponen DokumenInvoice yang mengikuti tampilan dokumen PO, berisi rincian pesanan, pembayaran yang sudah diterima, sisa tagihan, dan status, lengkap dengan tombol cetak atau simpan PDF, lalu tambahkan tautan Lihat invoice di judul halaman detail pesanan."
//   Revisi dosen · Willy
export type StatusInvoice =
  | 'Dibatalkan'
  | 'Lunas'
  | 'DP diterima'
  | 'Menunggu verifikasi'
  | 'Kedaluwarsa'
  | 'Belum dibayar';

// [AI] prompt: "Buat halaman /pesanan/[kode]/invoice dengan komponen DokumenInvoice yang mengikuti tampilan dokumen PO, berisi rincian pesanan, pembayaran yang sudah diterima, sisa tagihan, dan status, lengkap dengan tombol cetak atau simpan PDF, lalu tambahkan tautan Lihat invoice di judul halaman detail pesanan."
//   Revisi dosen · Willy
// Diperiksa berurutan dari atas; yang pertama cocok dipakai.
function tentukanStatusInvoice(data: {
  statusPesanan: string;
  statusPembayaran: string;
  adaLaporanMenunggu: boolean;
  sudahLewatBatasBayar: boolean;
}): StatusInvoice {
  if (data.statusPesanan === 'dibatalkan') return 'Dibatalkan';
  if (data.statusPembayaran === 'lunas') return 'Lunas';
  if (data.statusPembayaran === 'dp') return 'DP diterima';
  if (data.adaLaporanMenunggu) return 'Menunggu verifikasi';
  if (data.statusPesanan === 'menunggu_pembayaran' && data.sudahLewatBatasBayar) return 'Kedaluwarsa';
  return 'Belum dibayar';
}

// [AI] prompt: "Buat halaman /pesanan/[kode]/invoice dengan komponen DokumenInvoice yang mengikuti tampilan dokumen PO, berisi rincian pesanan, pembayaran yang sudah diterima, sisa tagihan, dan status, lengkap dengan tombol cetak atau simpan PDF, lalu tambahkan tautan Lihat invoice di judul halaman detail pesanan."
//   Revisi dosen · Willy
// Data satu invoice milik pelanggan yang meminta. Filter id_pelanggan ada di query, jadi pesanan orang lain
// menghasilkan null (halaman menjawab 404).
export async function ambilDataInvoice(kodePesanan: string, idPelanggan: number) {
  // Setara SQL: SELECT ps.*, u.nama, k.tanggal, ps.batas_bayar < now() FROM pesanan ps
  //             JOIN pengguna u ON ps.id_pelanggan = u.id_pengguna
  //             JOIN kuota_harian k ON ps.id_kuota = k.id_kuota
  //             WHERE ps.kode_pesanan = $1 AND ps.id_pelanggan = $2;
  const [dasar] = await db
    .select({
      idPesanan: pesanan.idPesanan,
      kodePesanan: pesanan.kodePesanan,
      waktuPesan: pesanan.waktuPesan,
      namaPelanggan: pengguna.nama,
      metodeTerima: pesanan.metodeTerima,
      tanggal: kuotaHarian.tanggal,
      subtotal: pesanan.subtotal,
      ongkir: pesanan.ongkir,
      total: pesanan.total,
      statusPesanan: pesanan.statusPesanan,
      statusPembayaran: pesanan.statusPembayaran,
      sudahLewatBatasBayar: sql<boolean>`${pesanan.batasBayar} < now()`,
    })
    .from(pesanan)
    .innerJoin(pengguna, eq(pesanan.idPelanggan, pengguna.idPengguna))
    .innerJoin(kuotaHarian, eq(pesanan.idKuota, kuotaHarian.idKuota))
    .where(and(eq(pesanan.kodePesanan, kodePesanan), eq(pesanan.idPelanggan, idPelanggan)))
    .limit(1);

  if (!dasar) return null;

  const isi = await db
    .select({
      namaKue: kue.namaKue,
      qty: detailPesanan.qty,
      hargaSatuan: detailPesanan.hargaSatuan,
      subtotal: detailPesanan.subtotal,
    })
    .from(detailPesanan)
    .innerJoin(kue, eq(detailPesanan.idKue, kue.idKue))
    .where(eq(detailPesanan.idPesanan, dasar.idPesanan))
    .orderBy(asc(kue.namaKue));

  const semuaBayar = await db
    .select({
      idPembayaran: pembayaran.idPembayaran,
      jenis: pembayaran.jenis,
      nominal: pembayaran.nominal,
      waktuVerifikasi: pembayaran.waktuVerifikasi,
      statusVerifikasi: pembayaran.statusVerifikasi,
    })
    .from(pembayaran)
    .where(eq(pembayaran.idPesanan, dasar.idPesanan))
    .orderBy(asc(pembayaran.waktuVerifikasi), asc(pembayaran.idPembayaran));

  // Hanya 'diterima' yang menjadi uang masuk. Bukti yang baru diunggah belum menjadi bukti pembayaran.
  const diterima = semuaBayar.filter((bayar) => bayar.statusVerifikasi === 'diterima');
  // NUMERIC dibaca sebagai string, jadi dijumlahkan sebagai rupiah bulat.
  const sudahDibayar = diterima.reduce((jumlah, bayar) => jumlah + Math.round(Number(bayar.nominal)), 0);
  const status = tentukanStatusInvoice({
    ...dasar,
    adaLaporanMenunggu: semuaBayar.some((bayar) => bayar.statusVerifikasi === 'menunggu'),
  });
  // Pesanan batal atau kedaluwarsa tidak lagi punya tagihan.
  const sisa =
    status === 'Dibatalkan' || status === 'Kedaluwarsa' ? 0 : Math.max(Math.round(Number(dasar.total)) - sudahDibayar, 0);

  return { ...dasar, isi, pembayaranDiterima: diterima, sudahDibayar, sisa, status };
}

// [AI] prompt: "Buat halaman /pesanan/[kode]/invoice dengan komponen DokumenInvoice yang mengikuti tampilan dokumen PO, berisi rincian pesanan, pembayaran yang sudah diterima, sisa tagihan, dan status, lengkap dengan tombol cetak atau simpan PDF, lalu tambahkan tautan Lihat invoice di judul halaman detail pesanan."
//   Revisi dosen · Willy
export type DataInvoice = NonNullable<Awaited<ReturnType<typeof ambilDataInvoice>>>;
