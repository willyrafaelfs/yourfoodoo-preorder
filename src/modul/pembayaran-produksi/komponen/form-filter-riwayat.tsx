import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Pilihan } from '@/components/umum/pilihan';
import type { ambilDaftarStokBahan } from '../queries';

// [AI] prompt: "Tambahkan filter bahan lewat ?bahan=<id> dan batasi riwayat penyesuaian menjadi 30 baris terbaru di halaman /dapur/stok."
type PropsFormFilterRiwayat = {
  daftarBahan: Awaited<ReturnType<typeof ambilDaftarStokBahan>>;
  idBahan?: number; // filter yang sedang aktif
};

// [AI] prompt: "Tambahkan filter bahan lewat ?bahan=<id> dan batasi riwayat penyesuaian menjadi 30 baris terbaru di halaman /dapur/stok."
// Form GET biasa: tombol Tampilkan mengubah URL menjadi /dapur/stok?bahan=5.
// #riwayat membawa layar HP kembali ke bagian riwayat, bukan ke atas halaman.
export function FormFilterRiwayat({ daftarBahan, idBahan }: PropsFormFilterRiwayat) {
  return (
    <form method="get" action="/dapur/stok#riwayat" className="flex items-end gap-2 pt-2">
      <div className="grid min-w-0 flex-1 gap-1.5">
        <Label htmlFor="filter-bahan">Bahan</Label>
        <Pilihan id="filter-bahan" name="bahan" defaultValue={idBahan ?? ''} className="h-11 text-base">
          <option value="">Semua bahan</option>
          {daftarBahan.map((bahan) => (
            <option key={bahan.idBahan} value={bahan.idBahan}>
              {bahan.namaBahan}
            </option>
          ))}
        </Pilihan>
      </div>
      <Button type="submit" variant="outline" className="h-11">
        Tampilkan
      </Button>
    </form>
  );
}
