import Link from 'next/link';
import { PlusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { PesanHalaman } from '@/components/umum/pesan-halaman';
import { TabelSupplier } from '@/modul/inventori-pembelian/komponen/tabel-supplier';
import { ambilDaftarSupplier } from '@/modul/inventori-pembelian/queries';

// [AI] prompt: "Buat query pembaca supplier dan halaman daftar supplier di /admin/supplier sesuai wireframe W-13 yang menampilkan data langsung dari basis data."
// Tugas 7 · Gerry
export const metadata = { title: 'Supplier' };

// [AI] prompt: "Buat query pembaca supplier dan halaman daftar supplier di /admin/supplier sesuai wireframe W-13 yang menampilkan data langsung dari basis data."
// Tugas 7 · Gerry
export default async function HalamanSupplier({
  searchParams,
}: PageProps<'/admin/supplier'>) {
  const { pesan } = await searchParams;
  const daftar = await ambilDaftarSupplier();

  return (
    <>
      <JudulHalaman
        judul="Supplier"
        deskripsi="Supplier tetap dan toko eceran bahan kue."
        aksi={
          <Button asChild>
            <Link href="/admin/supplier/baru">
              <PlusIcon />
              Tambah supplier
            </Link>
          </Button>
        }
      />
      <PesanHalaman pesan={pesan} />
      <TabelSupplier daftar={daftar} />
    </>
  );
}
