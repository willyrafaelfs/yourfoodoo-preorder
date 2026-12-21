import { InfoIcon } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { wajibPeran } from '@/lib/auth';
import { formatAngka } from '@/lib/util/format-angka';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { formatTanggal } from '@/lib/util/waktu-wib';
import { FormFilterRentang } from '@/modul/akun-laporan/komponen/form-filter-rentang';
import { TabLaporan } from '@/modul/akun-laporan/komponen/tab-laporan';
import { TombolUnduhCsv } from '@/modul/akun-laporan/komponen/tombol-unduh-csv';
import { TabelPenjualanPerRasa, TabelPenjualanPerTanggal } from '@/modul/akun-laporan/komponen/tabel-penjualan';
import {
  ambilPenjualanPerRasa,
  ambilPenjualanPerTanggal,
  ambilTotalPenjualan,
  tentukanFilterRentang,
} from '@/modul/akun-laporan/queries-laporan';

// [AI] prompt: "Buat halaman /admin/laporan/penjualan dengan filter rentang tanggal ambil atau kirim, yang memakai query agregat COUNT, SUM, dan GROUP BY untuk jumlah pesanan, jumlah kue per rasa, dan nilai penjualan."
//   Tugas 9 · Willy
export const metadata = { title: 'Laporan penjualan' };

// [AI] prompt: "Buat halaman /admin/laporan/penjualan dengan filter rentang tanggal ambil atau kirim, yang memakai query agregat COUNT, SUM, dan GROUP BY untuk jumlah pesanan, jumlah kue per rasa, dan nilai penjualan."
//   Tugas 9 · Willy
// W-17. Filter dibaca dari URL dan divalidasi di server. Bila filter salah, laporan TIDAK ditampilkan
// (hanya form dengan pesan galat), supaya angka yang terlihat selalu milik periode yang sah.
export default async function HalamanLaporanPenjualan({ searchParams }: PageProps<'/admin/laporan/penjualan'>) {
  await wajibPeran('admin'); // paling atas, sebelum data apa pun dibaca

  const { awal, akhir } = await searchParams; // Next.js 16: searchParams adalah Promise
  const hasilFilter = tentukanFilterRentang(awal, akhir);

  if (!hasilFilter.sah) {
    return (
      <>
        <JudulHalaman judul="Laporan penjualan" deskripsi="Periksa kembali periode yang dipilih." />
        <TabLaporan aktif="penjualan" />
        <FormFilterRentang
          action="/admin/laporan/penjualan"
          awal={hasilFilter.isian.awal}
          akhir={hasilFilter.isian.akhir}
          galat={hasilFilter.galat}
        />
      </>
    );
  }

  const { filter } = hasilFilter;
  // Tiga query tidak saling bergantung, jadi dijalankan bersamaan.
  const [total, perRasa, perTanggal] = await Promise.all([
    ambilTotalPenjualan(filter),
    ambilPenjualanPerRasa(filter),
    ambilPenjualanPerTanggal(filter),
  ]);

  return (
    <>
      <JudulHalaman
        judul="Laporan penjualan"
        deskripsi={`Tanggal ambil/kirim ${formatTanggal(filter.awal)} sampai ${formatTanggal(filter.akhir)}.`}
        aksi={<TombolUnduhCsv href={`/api/laporan/penjualan.csv?${new URLSearchParams(filter)}`} />}
      />
      <TabLaporan aktif="penjualan" />
      <FormFilterRentang action="/admin/laporan/penjualan" awal={filter.awal} akhir={filter.akhir} />

      <Alert className="mb-6">
        <InfoIcon />
        <AlertDescription>
          Yang dihitung: pesanan dengan tanggal ambil/kirim di periode ini, kecuali yang masih{' '}
          <strong>menunggu pembayaran</strong> (belum ada uang masuk dan bisa kedaluwarsa) dan yang{' '}
          <strong>dibatalkan</strong>. Penjualan = harga kue × jumlah, tanpa ongkir.
        </AlertDescription>
      </Alert>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Pesanan</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{formatAngka(total.jumlahPesanan)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Kue terjual</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{formatAngka(total.jumlahKue)} pcs</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Penjualan</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{formatRupiah(total.nilaiPenjualan)}</CardTitle>
            <p className="text-xs text-muted-foreground">Ongkir terpisah: {formatRupiah(total.ongkir)}</p>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Per rasa</CardTitle>
            <CardDescription>Paling laris di atas.</CardDescription>
          </CardHeader>
          <CardContent>
            <TabelPenjualanPerRasa daftar={perRasa} total={total} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Per tanggal</CardTitle>
            <CardDescription>Hanya tanggal yang ada penjualannya.</CardDescription>
          </CardHeader>
          <CardContent>
            <TabelPenjualanPerTanggal daftar={perTanggal} total={total} />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
