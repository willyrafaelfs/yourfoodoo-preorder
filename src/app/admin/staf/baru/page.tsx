import { JudulHalaman } from '@/components/umum/judul-halaman';
import { wajibPeran } from '@/lib/auth';
import { tambahStaf } from '@/modul/akun-laporan/actions-staf';
import { FormStaf } from '@/modul/akun-laporan/komponen/form-staf';

// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
export const metadata = { title: 'Tambah akun staf' };

// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
export default async function HalamanTambahStaf() {
  await wajibPeran('admin');

  return (
    <>
      <JudulHalaman judul="Tambah akun staf" deskripsi="Berikan email dan password ini langsung kepada pemilik akun." />
      <FormStaf aksi={tambahStaf} />
    </>
  );
}
