import Link from 'next/link';
import { PlusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { PesanHalaman } from '@/components/umum/pesan-halaman';
import { wajibPeran } from '@/lib/auth';
import { TabelStaf } from '@/modul/akun-laporan/komponen/tabel-staf';
import { ambilDaftarStaf } from '@/modul/akun-laporan/queries';

// [AI] prompt: "Buat query dan halaman daftar akun staf di /admin/staf sesuai wireframe W-19 yang hanya menampilkan akun admin dan staf dapur dan hanya bisa dibuka admin."
//   Tugas 8 · Willy
export const metadata = { title: 'Akun staf' };

// [AI] prompt: "Buat query dan halaman daftar akun staf di /admin/staf sesuai wireframe W-19 yang hanya menampilkan akun admin dan staf dapur dan hanya bisa dibuka admin."
//   Tugas 8 · Willy
// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
// W-19: hanya admin yang boleh melihat dan mengelola akun staf.
export default async function HalamanAkunStaf({ searchParams }: PageProps<'/admin/staf'>) {
  const admin = await wajibPeran('admin');

  const { pesan } = await searchParams; // Next.js 16: searchParams adalah Promise
  const daftar = await ambilDaftarStaf();

  return (
    <>
      <JudulHalaman
        judul="Akun Staf"
        deskripsi="Akun admin dan staf dapur yang masuk dengan email dan password. Akun pelanggan tidak ditampilkan di sini."
        aksi={
          <Button asChild>
            <Link href="/admin/staf/baru">
              <PlusIcon />
              Tambah akun
            </Link>
          </Button>
        }
      />
      <PesanHalaman pesan={pesan} />
      <TabelStaf daftar={daftar} idPenggunaMasuk={admin.idPengguna} />
    </>
  );
}
