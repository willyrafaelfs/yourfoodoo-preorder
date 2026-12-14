import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Pilihan } from '@/components/umum/pilihan';
import type { FilterPengeluaran } from '../queries';
import { KATEGORI_PENGELUARAN, NILAI_KATEGORI_PENGELUARAN } from '../validasi';

// [AI] prompt: "Buat query pembaca pengeluaran operasional dengan filter bulan dan kategori beserta ringkasan jumlah dan totalnya, lalu halaman daftar di /admin/pengeluaran sesuai wireframe W-16."
// Form GET biasa: tombol Tampilkan mengubah URL menjadi /admin/pengeluaran?bulan=2026-10&kategori=utilitas.
// Karena filter tersimpan di URL, halaman bisa dimuat ulang atau dibagikan dengan filter yang sama,
// dan defaultValue dari filter aktif membuat pilihan tetap terpasang setelah dikirim.
export function FormFilterPengeluaran({ filter }: { filter: FilterPengeluaran }) {
  return (
    <form method="get" action="/admin/pengeluaran" className="mb-4 flex flex-wrap items-end gap-3">
      <div className="grid gap-1.5">
        <Label htmlFor="filter-bulan">Bulan</Label>
        <Input id="filter-bulan" name="bulan" type="month" defaultValue={filter.bulan} className="w-44" />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="filter-kategori">Kategori</Label>
        <Pilihan id="filter-kategori" name="kategori" defaultValue={filter.kategori} className="w-64">
          <option value="semua">Semua kategori</option>
          {NILAI_KATEGORI_PENGELUARAN.map((nilai) => (
            <option key={nilai} value={nilai}>
              {KATEGORI_PENGELUARAN[nilai]}
            </option>
          ))}
        </Pilihan>
      </div>
      <Button type="submit" variant="outline">
        Tampilkan
      </Button>
    </form>
  );
}
