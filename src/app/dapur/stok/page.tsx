import Link from 'next/link';
import { PlusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { PesanHalaman } from '@/components/umum/pesan-halaman';
import { wajibPeran } from '@/lib/auth';
import { DaftarPenyesuaian } from '@/modul/pembayaran-produksi/komponen/daftar-penyesuaian';
import { DaftarStokBahan } from '@/modul/pembayaran-produksi/komponen/daftar-stok-bahan';
import { FormFilterRiwayat } from '@/modul/pembayaran-produksi/komponen/form-filter-riwayat';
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
  // [AI] prompt: "Pasang wajibPeran di setiap halaman dan Server Action modul verifikasi dan stok dapur sesuai hak akses Tugas 5, isi dicatat_oleh dan diverifikasi_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-adelio.md."
  //   Tugas 8 · Adelio
  // Admin boleh memantau stok, tetapi hanya staf dapur yang mencatat dan mengoreksinya.
  const penggunaMasuk = await wajibPeran('admin', 'staf_dapur');
  const bisaMengubah = penggunaMasuk.peran === 'staf_dapur';

  const [{ pesan, bahan }, daftarBahan] = await Promise.all([
    searchParams, // Next.js 16: searchParams adalah Promise
    ambilDaftarStokBahan(),
  ]);

  // [AI] prompt: "Tambahkan filter bahan lewat ?bahan=<id> dan batasi riwayat penyesuaian menjadi 30 baris terbaru di halaman /dapur/stok."
  // Dicocokkan dengan daftar bahan, jadi ?bahan=abc atau id yang tidak ada dianggap tanpa filter.
  const idBahan = daftarBahan.find((item) => String(item.idBahan) === bahan)?.idBahan;
  const daftarPenyesuaian = await ambilDaftarPenyesuaian(idBahan);

  return (
    <div className="space-y-5">
      <JudulHalaman
        judul="Stok Bahan"
        deskripsi="Pantau sisa bahan dapur dan riwayat penyesuaian stok."
        aksi={
          bisaMengubah && (
            <Button size="lg" className="h-12 w-full text-base font-semibold" asChild>
              <Link href="/dapur/stok/penyesuaian/baru">
                <PlusIcon aria-hidden="true" />
                Catat penyesuaian
              </Link>
            </Button>
          )
        }
      />
      <PesanHalaman pesan={pesan} />
      <DaftarStokBahan daftar={daftarBahan} />
      <DaftarPenyesuaian
        daftar={daftarPenyesuaian}
        bisaMengubah={bisaMengubah}
        filter={<FormFilterRiwayat daftarBahan={daftarBahan} idBahan={idBahan} />}
      />
    </div>
  );
}
