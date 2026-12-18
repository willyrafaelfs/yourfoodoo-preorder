import Link from 'next/link';
import { PlusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { PesanHalaman } from '@/components/umum/pesan-halaman';
import { DaftarPenyesuaian } from '@/modul/pembayaran-produksi/komponen/daftar-penyesuaian';
import { DaftarStokBahan } from '@/modul/pembayaran-produksi/komponen/daftar-stok-bahan';
import {
  ambilDaftarPenyesuaian,
  ambilDaftarStokBahan,
} from '@/modul/pembayaran-produksi/queries';

// [AI] prompt: "Lanjutkan ke LANGKAH 2 sesuai panduan AGENTS.md dan docs/POLA-CRUD.md: buat query pembaca stok bahan dan riwayat penyesuaian stok di src/modul/pembayaran-produksi/queries.ts serta halaman daftar W-21 di /dapur/stok."
//   Tugas 7 · Adelio
export const metadata = { title: 'Stok bahan' };

// [AI] prompt: "Lanjutkan ke LANGKAH 2 sesuai panduan AGENTS.md dan docs/POLA-CRUD.md: buat query pembaca stok bahan dan riwayat penyesuaian stok di src/modul/pembayaran-produksi/queries.ts serta halaman daftar W-21 di /dapur/stok."
//   Tugas 7 · Adelio
// W-21 Stok & penyesuaian: halaman staf dapur (mobile-first) untuk memantau stok dan riwayat koreksi.
export default async function HalamanStokDapur({
  searchParams,
}: PageProps<'/dapur/stok'>) {
  const [{ pesan }, daftarBahan, daftarPenyesuaian] = await Promise.all([
    searchParams, // Next.js 16: searchParams adalah Promise
    ambilDaftarStokBahan(),
    ambilDaftarPenyesuaian(),
  ]);

  return (
    <div className="space-y-5">
      <JudulHalaman
        judul="Stok Bahan"
        deskripsi="Pantau sisa bahan dapur dan riwayat penyesuaian stok."
        aksi={
          <Button size="lg" className="h-12 w-full text-base font-semibold" asChild>
            <Link href="/dapur/stok/penyesuaian/baru">
              <PlusIcon aria-hidden="true" />
              Catat penyesuaian
            </Link>
          </Button>
        }
      />
      <PesanHalaman pesan={pesan} />
      <DaftarStokBahan daftar={daftarBahan} />
      <DaftarPenyesuaian daftar={daftarPenyesuaian} />
    </div>
  );
}
