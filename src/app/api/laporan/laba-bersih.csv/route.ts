import { wajibPeranApi } from '@/lib/auth';
import { catatGalat } from '@/lib/log';
import { angkaCsv, buatResponsCsv, waktuCsv, type SelCsv } from '@/modul/akun-laporan/csv';
import { LABEL_JENIS_BAYAR, LABEL_JENIS_PEMBELIAN } from '@/modul/akun-laporan/komponen/rincian-laba-bersih';
import {
  ambilRincianLabaBersih,
  ambilRingkasanLabaBersih,
  tentukanFilterBulanLaporan,
} from '@/modul/akun-laporan/queries-laporan';
import { KATEGORI_PENGELUARAN, type KategoriPengeluaran } from '@/modul/akun-laporan/validasi';

// [AI] prompt: "Tambahkan ekspor CSV untuk laporan penjualan dan laba bersih lewat Route Handler yang memakai wajibPeranApi admin dan filter yang sama dengan halaman, dengan pemisah titik koma dan BOM UTF-8 agar terbaca rapi di Excel, lalu jalankan lint dan build."
//   Tugas 9 · Willy
// GET /api/laporan/laba-bersih.csv?bulan=2026-10
// Filter dan query SAMA dengan halaman /admin/laporan/laba-bersih: ringkasan AB-12 lalu rincian tiap komponen,
// sehingga setiap angka ringkasan bisa dicocokkan dengan jumlah baris rinciannya di Excel.
export async function GET(request: Request) {
  // wajibPeranApi menjawab 401 (belum masuk) atau 403 (bukan admin) dalam JSON. Di luar try/catch.
  const pengguna = await wajibPeranApi('admin');
  if (pengguna instanceof Response) return pengguna;

  const hasilFilter = tentukanFilterBulanLaporan(new URL(request.url).searchParams.get('bulan') ?? undefined);
  if (!hasilFilter.sah) {
    return Response.json({ galat: 'Filter bulan tidak sah.', kolom: { bulan: hasilFilter.galat } }, { status: 400 });
  }
  const { filter } = hasilFilter;

  try {
    const [ringkasan, rincian] = await Promise.all([
      ambilRingkasanLabaBersih(filter),
      ambilRincianLabaBersih(filter),
    ]);

    const daftarBaris: SelCsv[][] = [
      ['Laporan laba bersih Yourfoodoo'],
      ['Bulan', filter.bulan],
      [
        'Dihitung',
        'Sesuai AB-12: pembayaran diterima (tanggal verifikasi, WIB) dikurangi belanja bahan (tanggal diterima) dan pengeluaran operasional (tanggal pengeluaran).',
      ],
      [],
      ['Komponen', 'Nilai (Rp)'],
      ['Pembayaran diterima', angkaCsv(ringkasan.pemasukan)],
      ['Belanja bahan', angkaCsv(ringkasan.belanjaBahan)],
      ['Pengeluaran operasional', angkaCsv(ringkasan.operasional)],
      ['Laba bersih', angkaCsv(ringkasan.labaBersih)],
      [],
      ['Rincian pembayaran diterima'],
      ['Diverifikasi (WIB)', 'Kode pesanan', 'Pelanggan', 'Jenis', 'Nominal (Rp)'],
      ...rincian.pemasukan.map((baris) => [
        waktuCsv(baris.waktuVerifikasi),
        baris.kodePesanan,
        baris.namaPelanggan,
        LABEL_JENIS_BAYAR[baris.jenis] ?? baris.jenis,
        angkaCsv(baris.nominal),
      ]),
      ['Total', null, null, null, angkaCsv(ringkasan.pemasukan)],
      [],
      ['Rincian belanja bahan'],
      ['Tanggal diterima', 'Nomor', 'Jenis', 'Supplier', 'Total biaya (Rp)'],
      ...rincian.belanjaBahan.map((baris) => [
        baris.tanggalDiterima,
        baris.nomor,
        LABEL_JENIS_PEMBELIAN[baris.jenis] ?? baris.jenis,
        baris.namaSupplier,
        angkaCsv(baris.totalBiaya),
      ]),
      ['Total', null, null, null, angkaCsv(ringkasan.belanjaBahan)],
      [],
      ['Rincian pengeluaran operasional'],
      ['Tanggal', 'Kategori', 'Deskripsi', 'Nominal (Rp)'],
      ...rincian.operasional.map((baris) => [
        baris.tanggal,
        KATEGORI_PENGELUARAN[baris.kategori as KategoriPengeluaran] ?? baris.kategori,
        baris.deskripsi,
        angkaCsv(baris.nominal),
      ]),
      ['Total', null, null, angkaCsv(ringkasan.operasional)],
    ];

    return buatResponsCsv(`laporan-laba-bersih_${filter.bulan}.csv`, daftarBaris);
  } catch (e) {
    catatGalat('api laporan laba bersih csv', e);
    return Response.json({ galat: 'Terjadi kesalahan pada server. Silakan coba lagi.' }, { status: 500 });
  }
}
