import Link from 'next/link';
import { Button } from '@/components/ui/button';

// [AI] prompt: "Buat halaman /admin/laporan/penjualan dengan filter rentang tanggal ambil atau kirim, yang memakai query agregat COUNT, SUM, dan GROUP BY untuk jumlah pesanan, jumlah kue per rasa, dan nilai penjualan."
//   Tugas 9 · Willy
// Dua tab di atas laporan (wireframe W-17/W-18). Berupa tautan biasa, karena kedua laporan adalah
// halaman terpisah dengan filter yang berbeda (rentang tanggal dan bulan).
export function TabLaporan({ aktif }: { aktif: 'penjualan' | 'laba-bersih' }) {
  return (
    <nav aria-label="Jenis laporan" className="mb-4 flex gap-2">
      <Button asChild size="sm" variant={aktif === 'penjualan' ? 'default' : 'outline'}>
        <Link href="/admin/laporan/penjualan" aria-current={aktif === 'penjualan' ? 'page' : undefined}>
          Penjualan
        </Link>
      </Button>
      <Button asChild size="sm" variant={aktif === 'laba-bersih' ? 'default' : 'outline'}>
        <Link href="/admin/laporan/laba-bersih" aria-current={aktif === 'laba-bersih' ? 'page' : undefined}>
          Laba bersih
        </Link>
      </Button>
    </nav>
  );
}
