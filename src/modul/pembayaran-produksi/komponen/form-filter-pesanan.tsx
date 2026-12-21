import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Pilihan } from '@/components/umum/pilihan';
import { LABEL_STATUS_PESANAN } from '@/modul/katalog-pesanan/label-status';
import { NILAI_STATUS_PESANAN, type FilterStatusPesanan } from '../validasi';

// [AI] prompt: "Buat halaman /admin/pesanan dengan filter tanggal ambil atau kirim dan status yang tidak menampilkan pesanan belum bayar yang sudah kedaluwarsa, serta halaman detail /admin/pesanan/[kode] berisi rincian kue, pelanggan, alamat, dan riwayat pembayaran."
//   Tugas 9 · Adelio
// Form GET biasa, jadi filter tersimpan di URL (/admin/pesanan?tanggal=2026-12-30&status=siap) dan bisa dimuat ulang.
// key mengikuti filter agar isian ikut berubah saat pengguna memakai tautan "7 hari ke depan".
export function FormFilterPesanan({ tanggal, status }: { tanggal: string | null; status: FilterStatusPesanan }) {
  return (
    <form key={`${tanggal}-${status}`} method="get" action="/admin/pesanan" className="mb-4 flex flex-wrap items-end gap-3">
      <div className="grid gap-1.5">
        <Label htmlFor="filter-tanggal">Tanggal ambil/kirim</Label>
        <Input id="filter-tanggal" name="tanggal" type="date" defaultValue={tanggal ?? ''} className="w-44" />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="filter-status">Status</Label>
        <Pilihan id="filter-status" name="status" defaultValue={status} className="w-52">
          <option value="semua">Semua status</option>
          {NILAI_STATUS_PESANAN.map((nilai) => (
            <option key={nilai} value={nilai}>
              {LABEL_STATUS_PESANAN[nilai]}
            </option>
          ))}
        </Pilihan>
      </div>
      <Button type="submit" variant="outline">
        Tampilkan
      </Button>
      {(tanggal || status !== 'semua') && (
        <Button asChild variant="ghost">
          <Link href="/admin/pesanan">7 hari ke depan</Link>
        </Button>
      )}
    </form>
  );
}
