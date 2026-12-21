import { DownloadIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

// [AI] prompt: "Tambahkan ekspor CSV untuk laporan penjualan dan laba bersih lewat Route Handler yang memakai wajibPeranApi admin dan filter yang sama dengan halaman, dengan pemisah titik koma dan BOM UTF-8 agar terbaca rapi di Excel, lalu jalankan lint dan build."
//   Tugas 9 · Willy
// Tautan unduh ke Route Handler CSV dengan filter yang sedang ditampilkan.
// Memakai <a> biasa, bukan <Link>: tujuannya berkas unduhan, bukan halaman yang dinavigasi atau di-prefetch.
// [AI] prompt: "Perbaiki BUG-30: CSV laporan terbuka dalam satu kolom di Excel berpemisah daftar koma. Temukan penyebabnya di kode, jelaskan dalam bahasa sederhana, buat perubahan sekecil mungkin yang memperbaikinya, lalu jalankan ulang kasus uji terkait sampai PASS."
//   Tugas 10 · Willy
// BUG-30: CSV memakai pemisah ";", sehingga di Excel yang pemisah daftarnya "," seluruh isi masuk satu kolom.
// Pemisah tidak diganti karena Excel berwilayah Indonesia membutuhkan ";". Pengguna diberi tahu cara membukanya.
export function TombolUnduhCsv({ href }: { href: string }) {
  return (
    <div className="flex flex-col gap-1 sm:items-end">
      <Button variant="outline" asChild>
        <a href={href} download>
          <DownloadIcon />
          Unduh CSV
        </a>
      </Button>
      <p className="max-w-64 text-xs text-muted-foreground sm:text-right">
        Bila di Excel semua isi menumpuk di satu kolom, buka lewat Data → From Text/CSV dan pilih pemisah titik koma (;).
      </p>
    </div>
  );
}
