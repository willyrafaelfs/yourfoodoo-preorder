import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { GalatKolom } from '@/components/umum/galat-kolom';

// [AI] prompt: "Buat halaman /admin/laporan/laba-bersih dengan filter bulan yang menghitung laba bersih sesuai AB-12, yaitu pembayaran diterima dikurangi pembelian bahan yang diterima dan pengeluaran operasional, masing-masing bisa ditelusuri ke daftar transaksinya."
//   Tugas 9 · Willy
// Form GET: Tampilkan mengubah URL menjadi ?bulan=2026-10. Validasinya di server (tentukanFilterBulanLaporan);
// pesan galatnya dikirim ke sini dan tampil di bawah kolom.
export function FormFilterBulan({ action, bulan, galat }: { action: string; bulan: string; galat?: string[] }) {
  return (
    <form method="get" action={action} className="mb-6 flex flex-wrap items-start gap-3">
      <div className="grid gap-1.5">
        <Label htmlFor="filter-bulan">Bulan</Label>
        <Input
          id="filter-bulan"
          name="bulan"
          type="month"
          required
          defaultValue={bulan}
          aria-invalid={!!galat?.length}
          className="w-44"
        />
        <GalatKolom pesan={galat} />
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
