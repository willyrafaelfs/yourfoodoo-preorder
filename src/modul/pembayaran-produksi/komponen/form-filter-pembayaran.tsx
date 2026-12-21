import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Pilihan } from '@/components/umum/pilihan';
import type { FilterStatusVerifikasi } from '../queries';
import { LABEL_STATUS_VERIFIKASI, NILAI_STATUS_VERIFIKASI } from '../validasi';

// [AI] prompt: "Buat query daftar pembayaran dengan pesanan, pelanggan, dan pemverifikasi, lalu halaman /admin/verifikasi sesuai wireframe W-09 dengan filter status verifikasi."
//   Tugas 8 · Adelio
// Form GET biasa, jadi filter tersimpan di URL (/admin/verifikasi?status=diterima) dan bisa dimuat ulang.
export function FormFilterPembayaran({ status }: { status: FilterStatusVerifikasi }) {
  return (
    <form method="get" action="/admin/verifikasi" className="mb-4 flex flex-wrap items-end gap-3">
      <div className="grid gap-1.5">
        <Label htmlFor="filter-status">Status verifikasi</Label>
        <Pilihan id="filter-status" name="status" defaultValue={status} className="w-48">
          {NILAI_STATUS_VERIFIKASI.map((nilai) => (
            <option key={nilai} value={nilai}>
              {LABEL_STATUS_VERIFIKASI[nilai]}
            </option>
          ))}
          <option value="semua">Semua status</option>
        </Pilihan>
      </div>
      <Button type="submit" variant="outline">
        Tampilkan
      </Button>
    </form>
  );
}
