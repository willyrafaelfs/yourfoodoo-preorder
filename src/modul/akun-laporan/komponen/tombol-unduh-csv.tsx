import { DownloadIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

// [AI] prompt: "Tambahkan ekspor CSV untuk laporan penjualan dan laba bersih lewat Route Handler yang memakai wajibPeranApi admin dan filter yang sama dengan halaman, dengan pemisah titik koma dan BOM UTF-8 agar terbaca rapi di Excel, lalu jalankan lint dan build."
//   Tugas 9 · Willy
// Tautan unduh ke Route Handler CSV dengan filter yang sedang ditampilkan.
// Memakai <a> biasa, bukan <Link>: tujuannya berkas unduhan, bukan halaman yang dinavigasi atau di-prefetch.
export function TombolUnduhCsv({ href }: { href: string }) {
  return (
    <Button variant="outline" asChild>
      <a href={href} download>
        <DownloadIcon />
        Unduh CSV
      </a>
    </Button>
  );
}
