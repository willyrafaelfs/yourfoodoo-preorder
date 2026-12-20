import { notFound } from 'next/navigation';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { wajibPeran } from '@/lib/auth';
import { ubahStaf } from '@/modul/akun-laporan/actions-staf';
import { FormStaf } from '@/modul/akun-laporan/komponen/form-staf';
import { ambilStafById } from '@/modul/akun-laporan/queries';
import { ubahKeIdPengeluaran as ubahKeId } from '@/modul/akun-laporan/validasi';

// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
export const metadata = { title: 'Ubah akun staf' };

// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
// Id tidak sah, id yang tidak ada, dan id milik pelanggan sama-sama menghasilkan halaman 404.
export default async function HalamanUbahStaf({ params }: PageProps<'/admin/staf/[id]/ubah'>) {
  await wajibPeran('admin');

  const { id } = await params; // Next.js 16: params adalah Promise
  const idPengguna = ubahKeId(id);
  if (idPengguna === null) notFound();

  const akun = await ambilStafById(idPengguna);
  if (!akun) notFound();

  return (
    <>
      <JudulHalaman judul="Ubah akun staf" deskripsi={`Akun ${akun.nama}.`} />
      <FormStaf
        aksi={ubahStaf.bind(null, akun.idPengguna)}
        data={{ nama: akun.nama, email: akun.email, peran: akun.peran, statusAktif: akun.statusAktif }}
      />
    </>
  );
}
