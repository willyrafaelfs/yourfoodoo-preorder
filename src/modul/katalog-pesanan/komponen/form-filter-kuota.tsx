import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { bulanIniWIB } from '@/lib/util/waktu-wib';

// [AI] prompt: "Buat query daftar kuota harian dengan jumlah terisi dan sisa yang dihitung dari pesanan aktif, lalu halaman /admin/kuota sesuai wireframe W-10 dengan filter bulan."
//   Tugas 8 · Jiyad
// Filter memakai form GET agar bulan aktif tersimpan di URL dan mudah dimuat ulang.
// key={bulan} memastikan nilai input mengikuti URL saat pengguna kembali ke bulan ini.
export function FormFilterKuota({ bulan }: { bulan: string }) {
  const bulanIni = bulanIniWIB();

  return (
    <form
      key={bulan}
      method="get"
      action="/admin/kuota"
      className="mb-4 flex flex-wrap items-end gap-3"
    >
      <div className="grid gap-1.5">
        <Label htmlFor="filter-bulan">Bulan</Label>
        <Input
          id="filter-bulan"
          name="bulan"
          type="month"
          defaultValue={bulan}
          className="w-44"
        />
      </div>
      <Button type="submit" variant="outline">
        Tampilkan
      </Button>
      {bulan !== bulanIni && (
        <Button asChild variant="ghost">
          <Link href="/admin/kuota">Bulan ini</Link>
        </Button>
      )}
    </form>
  );
}
