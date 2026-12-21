import Link from 'next/link';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { hariIniWIB, formatTanggal } from '@/lib/util/waktu-wib';
import { tambahHari } from '@/modul/katalog-pesanan/validasi';
import { cn } from '@/lib/utils';

const NAMA_HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

// [AI] prompt: "Ganti placeholder /dapur dengan jadwal produksi per tanggal ambil atau kirim yang menampilkan rekap jumlah per rasa serta daftar pesanan terkonfirmasi, diproduksi, dan siap beserta isinya, mobile-first sesuai wireframe W-20."
//   Tugas 9 · Adelio
// Pindah tanggal lewat tautan biasa (bukan form) supaya cukup satu ketukan di HP dan tanggalnya tersimpan di URL.
export function NavigasiTanggalProduksi({ tanggal }: { tanggal: string }) {
  const hariIni = hariIniWIB();
  const besok = tambahHari(hariIni, 1);
  const namaHari = NAMA_HARI[new Date(`${tanggal}T00:00:00.000Z`).getUTCDay()];
  const tautanKecil = cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'flex-1');

  return (
    <nav aria-label="Pilih tanggal produksi" className="grid gap-2">
      <div className="flex items-center justify-between gap-2 rounded-lg border p-1">
        <Link
          href={`/dapur?tanggal=${tambahHari(tanggal, -1)}`}
          aria-label="Hari sebelumnya"
          className={cn(buttonVariants({ variant: 'ghost', size: 'icon-lg' }))}
        >
          <ChevronLeftIcon />
        </Link>
        <p className="text-center text-base font-semibold">
          {namaHari}, {formatTanggal(tanggal)}
        </p>
        <Link
          href={`/dapur?tanggal=${tambahHari(tanggal, 1)}`}
          aria-label="Hari berikutnya"
          className={cn(buttonVariants({ variant: 'ghost', size: 'icon-lg' }))}
        >
          <ChevronRightIcon />
        </Link>
      </div>
      <div className="flex gap-2">
        <Link href={`/dapur?tanggal=${hariIni}`} className={tautanKecil} aria-current={tanggal === hariIni ? 'date' : undefined}>
          Hari ini
        </Link>
        <Link href={`/dapur?tanggal=${besok}`} className={tautanKecil} aria-current={tanggal === besok ? 'date' : undefined}>
          Besok
        </Link>
      </div>
    </nav>
  );
}
