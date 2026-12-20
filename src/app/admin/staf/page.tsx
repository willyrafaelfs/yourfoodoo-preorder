import { JudulHalaman } from '@/components/umum/judul-halaman';
import { wajibPeran } from '@/lib/auth';
import { TabelStaf } from '@/modul/akun-laporan/komponen/tabel-staf';
import { ambilDaftarStaf } from '@/modul/akun-laporan/queries';

// [AI] prompt: "Buat query dan halaman daftar akun staf di /admin/staf sesuai wireframe W-19 yang hanya menampilkan akun admin dan staf dapur dan hanya bisa dibuka admin."
//   Tugas 8 · Willy
export const metadata = { title: 'Akun staf' };

// [AI] prompt: "Buat query dan halaman daftar akun staf di /admin/staf sesuai wireframe W-19 yang hanya menampilkan akun admin dan staf dapur dan hanya bisa dibuka admin."
//   Tugas 8 · Willy
// W-19: hanya admin yang boleh melihat dan mengelola akun staf.
export default async function HalamanAkunStaf() {
  await wajibPeran('admin');

  const daftar = await ambilDaftarStaf();

  return (
    <>
      <JudulHalaman
        judul="Akun Staf"
        deskripsi="Akun admin dan staf dapur yang masuk dengan email dan password. Akun pelanggan tidak ditampilkan di sini."
      />
      <TabelStaf daftar={daftar} />
    </>
  );
}
