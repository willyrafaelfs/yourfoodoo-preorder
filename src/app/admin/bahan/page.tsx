import Link from 'next/link';
import { PlusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { PesanHalaman } from '@/components/umum/pesan-halaman';
import { TabelBahan } from '@/modul/inventori-pembelian/komponen/tabel-bahan';
import { ambilDaftarBahan } from '@/modul/inventori-pembelian/queries';
// [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
//   Tugas 8 · Gerry
import { wajibPeran } from '@/lib/auth';

// [AI] prompt: "Buat query pembaca bahan baku beserta supplier langganannya dan halaman daftar bahan di /admin/bahan sesuai wireframe W-12, dengan penanda bahan yang stoknya di bawah minimum."
// Tugas 7 · Gerry
export const metadata = { title: 'Bahan baku' };

// [AI] prompt: "Buat query pembaca bahan baku beserta supplier langganannya dan halaman daftar bahan di /admin/bahan sesuai wireframe W-12, dengan penanda bahan yang stoknya di bawah minimum."
// Tugas 7 · Gerry
export default async function HalamanBahan({
  searchParams,
}: PageProps<'/admin/bahan'>) {
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  await wajibPeran('admin');
  const { pesan } = await searchParams;
  const daftar = await ambilDaftarBahan();

  return (
    <>
      <JudulHalaman
        judul="Bahan baku"
        deskripsi="Kelola bahan kue dan kemasan. Stok tersedia berdasarkan kebutuhan pesanan dan saran beli menyusul (tahap 2)."
        aksi={
          <Button asChild>
            <Link href="/admin/bahan/baru">
              <PlusIcon />
              Tambah bahan
            </Link>
          </Button>
        }
      />
      <PesanHalaman pesan={pesan} />
      <TabelBahan daftar={daftar} />
    </>
  );
}
