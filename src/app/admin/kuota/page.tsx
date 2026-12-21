import Link from 'next/link';
import { PlusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { PesanHalaman } from '@/components/umum/pesan-halaman';
import { wajibPeran } from '@/lib/auth';
import { FormFilterKuota } from '@/modul/katalog-pesanan/komponen/form-filter-kuota';
import { TabelKuota } from '@/modul/katalog-pesanan/komponen/tabel-kuota';
import {
  ambilDaftarKuota,
  tentukanBulanKuota,
} from '@/modul/katalog-pesanan/queries';

// [AI] prompt: "Buat query daftar kuota harian dengan jumlah terisi dan sisa yang dihitung dari pesanan aktif, lalu halaman /admin/kuota sesuai wireframe W-10 dengan filter bulan."
//   Tugas 8 · Jiyad
export const metadata = { title: 'Kuota harian' };

// [AI] prompt: "Buat query daftar kuota harian dengan jumlah terisi dan sisa yang dihitung dari pesanan aktif, lalu halaman /admin/kuota sesuai wireframe W-10 dengan filter bulan."
//   Tugas 8 · Jiyad
// Halaman membaca kuota dan hitungan pesanan aktif langsung dari basis data setiap permintaan.
export default async function HalamanDaftarKuota({
  searchParams,
}: PageProps<'/admin/kuota'>) {
  await wajibPeran('admin');

  const { pesan, bulan } = await searchParams;
  const bulanAktif = tentukanBulanKuota(bulan);
  const daftar = await ambilDaftarKuota(bulanAktif);

  return (
    <>
      <JudulHalaman
        judul="Kuota Harian"
        deskripsi="Default 15 pesanan per tanggal; 0 berarti tutup."
        aksi={
          <Button asChild>
            <Link href="/admin/kuota/baru">
              <PlusIcon />
              Tambah kuota
            </Link>
          </Button>
        }
      />
      <PesanHalaman pesan={pesan} />
      <FormFilterKuota bulan={bulanAktif} />
      <TabelKuota daftar={daftar} />
    </>
  );
}
