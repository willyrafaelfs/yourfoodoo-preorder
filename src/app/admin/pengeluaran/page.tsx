import Link from 'next/link';
import { PlusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { PesanHalaman } from '@/components/umum/pesan-halaman';
import { wajibPeran } from '@/lib/auth';
import { FormFilterPengeluaran } from '@/modul/akun-laporan/komponen/form-filter-pengeluaran';
import { TabelPengeluaran } from '@/modul/akun-laporan/komponen/tabel-pengeluaran';
import {
  ambilDaftarPengeluaran,
  ambilRingkasanPengeluaran,
  tentukanFilterPengeluaran,
} from '@/modul/akun-laporan/queries';

// [AI] prompt: "Buat query pembaca pengeluaran operasional dengan filter bulan dan kategori beserta ringkasan jumlah dan totalnya, lalu halaman daftar di /admin/pengeluaran sesuai wireframe W-16."
export const metadata = { title: 'Pengeluaran operasional' };

// [AI] prompt: "Buat query pembaca pengeluaran operasional dengan filter bulan dan kategori beserta ringkasan jumlah dan totalnya, lalu halaman daftar di /admin/pengeluaran sesuai wireframe W-16."
// [AI] prompt: "Buat wajibPeran dan wajibPeranApi sesuai kontrak, proxy.ts yang menyaring /admin dan /dapur tanpa cookie sesi, halaman /tidak-berhak, tombol keluar dan nama pengguna di layout, lalu pasang wajibPeran di setiap halaman dan aksi modul Pengeluaran."
//   Tugas 8 · Willy
// W-16: Server Component (peran Controller). Membaca filter dari URL, memanggil dua query
// secara bersamaan, lalu menyerahkan hasilnya ke komponen tampilan.
export default async function HalamanPengeluaran({ searchParams }: PageProps<'/admin/pengeluaran'>) {
  await wajibPeran('admin'); // paling atas, sebelum data apa pun dibaca

  const { pesan, bulan, kategori } = await searchParams; // Next.js 16: searchParams adalah Promise
  const filter = tentukanFilterPengeluaran(bulan, kategori);

  const [daftar, ringkasan] = await Promise.all([
    ambilDaftarPengeluaran(filter),
    ambilRingkasanPengeluaran(filter),
  ]);

  return (
    <>
      <JudulHalaman
        judul="Pengeluaran Operasional"
        deskripsi="Biaya non-bahan: utilitas (gas, listrik, air) dan transportasi (kurir, ambil barang)."
        aksi={
          <Button asChild>
            <Link href="/admin/pengeluaran/baru">
              <PlusIcon />
              Catat pengeluaran
            </Link>
          </Button>
        }
      />
      <PesanHalaman pesan={pesan} />
      <FormFilterPengeluaran filter={filter} />
      <TabelPengeluaran daftar={daftar} ringkasan={ringkasan} bulan={filter.bulan} />
    </>
  );
}
