import type { ReactNode } from 'react';
import { InfoIcon } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { wajibPeran } from '@/lib/auth';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { FormFilterBulan } from '@/modul/akun-laporan/komponen/form-filter-bulan';
import {
  LABEL_JENIS_BAYAR,
  LABEL_JENIS_PEMBELIAN,
  RincianBelanjaBahan,
  RincianOperasional,
  RincianPemasukan,
} from '@/modul/akun-laporan/komponen/rincian-laba-bersih';
import { TabLaporan } from '@/modul/akun-laporan/komponen/tab-laporan';
import { TombolUnduhCsv } from '@/modul/akun-laporan/komponen/tombol-unduh-csv';
import { formatNamaBulan } from '@/modul/akun-laporan/komponen/tabel-pengeluaran';
import {
  ambilPecahanLabaBersih,
  ambilRincianLabaBersih,
  ambilRingkasanLabaBersih,
  tentukanFilterBulanLaporan,
} from '@/modul/akun-laporan/queries-laporan';
import { KATEGORI_PENGELUARAN } from '@/modul/akun-laporan/validasi';

// [AI] prompt: "Buat halaman /admin/laporan/laba-bersih dengan filter bulan yang menghitung laba bersih sesuai AB-12, yaitu pembayaran diterima dikurangi pembelian bahan yang diterima dan pengeluaran operasional, masing-masing bisa ditelusuri ke daftar transaksinya."
//   Tugas 9 · Willy
export const metadata = { title: 'Laporan laba bersih' };

// [AI] prompt: "Buat halaman /admin/laporan/laba-bersih dengan filter bulan yang menghitung laba bersih sesuai AB-12, yaitu pembayaran diterima dikurangi pembelian bahan yang diterima dan pengeluaran operasional, masing-masing bisa ditelusuri ke daftar transaksinya."
//   Tugas 9 · Willy
// "DP Rp325.000 · Pelunasan Rp277.000 · Lunas Rp676.000" dari hasil GROUP BY, diurutkan menurut `urutan`
// (GROUP BY tidak menjamin urutan). Kosong bila komponen itu tidak punya transaksi.
function tulisPecahan(daftar: { kunci: string; nilai: string }[], label: Record<string, string>): string {
  const urutan = Object.keys(label);
  return [...daftar]
    .sort((a, b) => urutan.indexOf(a.kunci) - urutan.indexOf(b.kunci))
    .map((baris) => `${label[baris.kunci] ?? baris.kunci} ${formatRupiah(baris.nilai)}`)
    .join(' · ');
}

// [AI] prompt: "Buat halaman /admin/laporan/laba-bersih dengan filter bulan yang menghitung laba bersih sesuai AB-12, yaitu pembayaran diterima dikurangi pembelian bahan yang diterima dan pengeluaran operasional, masing-masing bisa ditelusuri ke daftar transaksinya."
//   Tugas 9 · Willy
// Satu komponen laba: judul dan angka sebaris, keterangan pecahan, lalu rincian transaksinya.
function BarisKomponen({
  judul,
  nilai,
  keterangan,
  children,
}: {
  judul: string;
  nilai: string;
  keterangan: string;
  children: ReactNode;
}) {
  return (
    <section className="py-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-medium">{judul}</h2>
        <p className="tabular-nums font-medium">{nilai}</p>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{keterangan}</p>
      {children}
    </section>
  );
}

// [AI] prompt: "Buat halaman /admin/laporan/laba-bersih dengan filter bulan yang menghitung laba bersih sesuai AB-12, yaitu pembayaran diterima dikurangi pembelian bahan yang diterima dan pengeluaran operasional, masing-masing bisa ditelusuri ke daftar transaksinya."
//   Tugas 9 · Willy
// W-18. Laba bersih = pembayaran diterima − (belanja bahan + pengeluaran operasional), dihitung per bulan (WIB).
// Bulan yang salah tidak menampilkan angka apa pun, hanya pesan galat di form.
export default async function HalamanLabaBersih({ searchParams }: PageProps<'/admin/laporan/laba-bersih'>) {
  await wajibPeran('admin'); // paling atas, sebelum data apa pun dibaca

  const { bulan } = await searchParams; // Next.js 16: searchParams adalah Promise
  const hasilFilter = tentukanFilterBulanLaporan(bulan);

  if (!hasilFilter.sah) {
    return (
      <>
        <JudulHalaman judul="Laporan laba bersih" deskripsi="Periksa kembali bulan yang dipilih." />
        <TabLaporan aktif="laba-bersih" />
        <FormFilterBulan action="/admin/laporan/laba-bersih" bulan={hasilFilter.isian} galat={hasilFilter.galat} />
      </>
    );
  }

  const { filter } = hasilFilter;
  const [ringkasan, pecahan, rincian] = await Promise.all([
    ambilRingkasanLabaBersih(filter),
    ambilPecahanLabaBersih(filter),
    ambilRincianLabaBersih(filter),
  ]);
  const sudahRugi = Number(ringkasan.labaBersih) < 0;

  return (
    <>
      <JudulHalaman
        judul="Laporan laba bersih"
        deskripsi={`Bulan ${formatNamaBulan(filter.bulan)}.`}
        aksi={<TombolUnduhCsv href={`/api/laporan/laba-bersih.csv?${new URLSearchParams({ bulan: filter.bulan })}`} />}
      />
      <TabLaporan aktif="laba-bersih" />
      <FormFilterBulan action="/admin/laporan/laba-bersih" bulan={filter.bulan} />

      <Alert className="mb-6">
        <InfoIcon />
        <AlertDescription>
          Sesuai AB-12. Pemasukan dihitung dari tanggal pembayaran <strong>diverifikasi</strong> (WIB), belanja bahan
          dari tanggal bahan <strong>diterima</strong>, dan operasional dari tanggal pengeluaran. Buka rincian untuk
          melihat transaksi di balik setiap angka.
        </AlertDescription>
      </Alert>

      <Card className="max-w-3xl">
        <CardContent>
          <BarisKomponen
            judul="Pembayaran diterima"
            nilai={formatRupiah(ringkasan.pemasukan)}
            keterangan={[
              tulisPecahan(pecahan.pemasukanPerJenis, LABEL_JENIS_BAYAR),
              'dana yang dikembalikan atau ditolak tidak dihitung',
            ]
              .filter(Boolean)
              .join('; ')}
          >
            <RincianPemasukan daftar={rincian.pemasukan} />
          </BarisKomponen>
          <Separator />
          <BarisKomponen
            judul="− Belanja bahan"
            nilai={formatRupiah(ringkasan.belanjaBahan)}
            keterangan={
              tulisPecahan(pecahan.belanjaPerJenis, LABEL_JENIS_PEMBELIAN) ||
              'Tidak ada pembelian diterima bulan ini.'
            }
          >
            <RincianBelanjaBahan daftar={rincian.belanjaBahan} />
          </BarisKomponen>
          <Separator />
          <BarisKomponen
            judul="− Pengeluaran operasional"
            nilai={formatRupiah(ringkasan.operasional)}
            keterangan={
              tulisPecahan(pecahan.operasionalPerKategori, KATEGORI_PENGELUARAN) ||
              'Tidak ada pengeluaran operasional bulan ini.'
            }
          >
            <RincianOperasional daftar={rincian.operasional} />
          </BarisKomponen>
          <Separator className="bg-foreground/40" />
          <div className="flex items-baseline justify-between gap-4 pt-4">
            <h2 className="text-lg font-semibold">{sudahRugi ? 'Laba bersih (rugi)' : 'Laba bersih'}</h2>
            <p className={`text-xl font-semibold tabular-nums ${sudahRugi ? 'text-destructive' : ''}`}>
              {formatRupiah(ringkasan.labaBersih)}
            </p>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
