import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { PesanHalaman } from '@/components/umum/pesan-halaman';
import { wajibPeran } from '@/lib/auth';
import { TabelKue } from '@/modul/katalog-pesanan/komponen/tabel-kue';
import { ambilDaftarKue } from '@/modul/katalog-pesanan/queries';

// [AI] prompt: "Buat query pembaca data kue dan halaman daftar kue di /admin/kue sesuai wireframe W-11 yang menampilkan data langsung dari basis data."
//   Tugas 7 · Jiyad
// [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul kue, lalu jalankan lint dan build."
//   Tugas 8 · Jiyad
// Halaman ini membaca daftar langsung dari basis data setiap permintaan.
export default async function HalamanDaftarKue({
  searchParams,
}: PageProps<'/admin/kue'>) {
  await wajibPeran('admin');
  const [{ pesan }, daftar] = await Promise.all([
    searchParams,
    ambilDaftarKue(),
  ]);

  return (
    <>
      <JudulHalaman
        judul="Kue & Resep"
        aksi={
          <Button asChild>
            <Link href="/admin/kue/baru">Tambah kue</Link>
          </Button>
        }
      />
      <PesanHalaman pesan={pesan} />
      <TabelKue daftar={daftar} />
    </>
  );
}
