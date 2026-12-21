import { wajibPeranApi } from '@/lib/auth';
import { catatGalat } from '@/lib/log';
import { angkaCsv, buatResponsCsv, type SelCsv } from '@/modul/akun-laporan/csv';
import {
  ambilPenjualanPerRasa,
  ambilPenjualanPerTanggal,
  ambilTotalPenjualan,
  tentukanFilterRentang,
} from '@/modul/akun-laporan/queries-laporan';

// [AI] prompt: "Tambahkan ekspor CSV untuk laporan penjualan dan laba bersih lewat Route Handler yang memakai wajibPeranApi admin dan filter yang sama dengan halaman, dengan pemisah titik koma dan BOM UTF-8 agar terbaca rapi di Excel, lalu jalankan lint dan build."
//   Tugas 9 · Willy
// GET /api/laporan/penjualan.csv?awal=2026-10-01&akhir=2026-10-31
// Filter dan query SAMA dengan halaman /admin/laporan/penjualan (tentukanFilterRentang dan tiga query ambil…),
// jadi angka di berkas pasti sama dengan angka di halaman. Isinya tiga bagian: ringkasan, per rasa, per tanggal.
export async function GET(request: Request) {
  // wajibPeranApi menjawab 401 (belum masuk) atau 403 (bukan admin) dalam JSON. Di luar try/catch.
  const pengguna = await wajibPeranApi('admin');
  if (pengguna instanceof Response) return pengguna;

  const parameter = new URL(request.url).searchParams;
  const hasilFilter = tentukanFilterRentang(parameter.get('awal') ?? undefined, parameter.get('akhir') ?? undefined);
  if (!hasilFilter.sah) {
    return Response.json({ galat: 'Filter periode tidak sah.', kolom: hasilFilter.galat }, { status: 400 });
  }
  const { filter } = hasilFilter;

  try {
    const [total, perRasa, perTanggal] = await Promise.all([
      ambilTotalPenjualan(filter),
      ambilPenjualanPerRasa(filter),
      ambilPenjualanPerTanggal(filter),
    ]);

    const daftarBaris: SelCsv[][] = [
      ['Laporan penjualan Yourfoodoo'],
      ['Periode tanggal ambil/kirim', filter.awal, filter.akhir],
      ['Dihitung', 'Pesanan selain menunggu pembayaran dan dibatalkan. Penjualan = harga kue, tanpa ongkir.'],
      [],
      ['Ringkasan'],
      ['Pesanan', 'Kue terjual (pcs)', 'Penjualan (Rp)', 'Ongkir (Rp)'],
      [total.jumlahPesanan, total.jumlahKue, angkaCsv(total.nilaiPenjualan), angkaCsv(total.ongkir)],
      [],
      ['Per rasa'],
      ['Kue', 'Pesanan', 'Kue terjual (pcs)', 'Penjualan (Rp)'],
      ...perRasa.map((baris) => [baris.namaKue, baris.jumlahPesanan, baris.jumlahKue, angkaCsv(baris.nilaiPenjualan)]),
      // Kolom Pesanan di baris total dikosongkan seperti di halaman: satu pesanan bisa berisi beberapa rasa.
      ['Total', null, total.jumlahKue, angkaCsv(total.nilaiPenjualan)],
      [],
      ['Per tanggal'],
      ['Tanggal', 'Pesanan', 'Penjualan (Rp)', 'Ongkir (Rp)'],
      ...perTanggal.map((baris) => [
        baris.tanggal,
        baris.jumlahPesanan,
        angkaCsv(baris.nilaiPenjualan),
        angkaCsv(baris.ongkir),
      ]),
      ['Total', total.jumlahPesanan, angkaCsv(total.nilaiPenjualan), angkaCsv(total.ongkir)],
    ];

    return buatResponsCsv(`laporan-penjualan_${filter.awal}_${filter.akhir}.csv`, daftarBaris);
  } catch (e) {
    catatGalat('api laporan penjualan csv', e);
    return Response.json({ galat: 'Terjadi kesalahan pada server. Silakan coba lagi.' }, { status: 500 });
  }
}
