import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { GalatKolom } from '@/components/umum/galat-kolom';

// [AI] prompt: "Buat halaman /admin/laporan/penjualan dengan filter rentang tanggal ambil atau kirim, yang memakai query agregat COUNT, SUM, dan GROUP BY untuk jumlah pesanan, jumlah kue per rasa, dan nilai penjualan."
//   Tugas 9 · Willy
// Form GET biasa: Tampilkan mengubah URL menjadi ?awal=2026-12-01&akhir=2026-12-31, sehingga laporan bisa
// dimuat ulang, dibagikan, dan dipakai ekspor CSV dengan periode yang sama. Validasi dikerjakan server
// (tentukanFilterRentang); galatnya dikirim ke sini dan ditampilkan di bawah kolomnya.
export function FormFilterRentang({
  action,
  awal,
  akhir,
  galat,
}: {
  action: string;
  awal: string;
  akhir: string;
  galat?: { awal?: string[]; akhir?: string[] };
}) {
  return (
    <form method="get" action={action} className="mb-6 flex flex-wrap items-start gap-3">
      <div className="grid gap-1.5">
        <Label htmlFor="filter-awal">Tanggal awal</Label>
        <Input
          id="filter-awal"
          name="awal"
          type="date"
          required
          defaultValue={awal}
          aria-invalid={!!galat?.awal}
          className="w-44"
        />
        <GalatKolom pesan={galat?.awal} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="filter-akhir">Tanggal akhir</Label>
        <Input
          id="filter-akhir"
          name="akhir"
          type="date"
          required
          defaultValue={akhir}
          aria-invalid={!!galat?.akhir}
          className="w-44"
        />
        <GalatKolom pesan={galat?.akhir} />
      </div>
      {/* sm:mt-6 menyejajarkan tombol dengan kotak isian; di HP tombol turun ke baris sendiri */}
      <div className="flex gap-2 sm:mt-6">
        <Button type="submit" variant="outline">
          Tampilkan
        </Button>
        <Button variant="ghost" asChild>
          <Link href={action}>Bulan ini</Link>
        </Button>
      </div>
    </form>
  );
}
