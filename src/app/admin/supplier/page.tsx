import Link from 'next/link';
import { PlusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { PesanHalaman } from '@/components/umum/pesan-halaman';
import { TabelSupplierAktif } from '@/modul/inventori-pembelian/komponen/tabel-supplier-aktif';
import { ambilDaftarSupplier } from '@/modul/inventori-pembelian/queries';
// [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
//   Tugas 8 · Gerry
import { wajibPeran } from '@/lib/auth';

// [AI] prompt: "Buat query pembaca supplier dan halaman daftar supplier di /admin/supplier sesuai wireframe W-13 yang menampilkan data langsung dari basis data."
// Tugas 7 · Gerry
export const metadata = { title: 'Supplier' };

// [AI] prompt: "Buat query pembaca supplier dan halaman daftar supplier di /admin/supplier sesuai wireframe W-13 yang menampilkan data langsung dari basis data."
// Tugas 7 · Gerry
export default async function HalamanSupplier({
  searchParams,
}: PageProps<'/admin/supplier'>) {
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  await wajibPeran('admin');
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
      <TabelSupplierAktif daftar={daftar} />
    </>
  );
}
