import { JudulHalaman } from '@/components/umum/judul-halaman';
import { wajibPeran } from '@/lib/auth';
import { tambahKuota } from '@/modul/katalog-pesanan/actions';
import { FormKuota } from '@/modul/katalog-pesanan/komponen/form-kuota';

// [AI] prompt: "Buat form tambah dan ubah kuota harian dengan validasi server lengkap, pengecekan tanggal ganda, dan larangan kapasitas di bawah jumlah pesanan yang sudah terisi."
//   Tugas 8 · Jiyad
export const metadata = { title: 'Tambah kuota' };

// [AI] prompt: "Buat form tambah dan ubah kuota harian dengan validasi server lengkap, pengecekan tanggal ganda, dan larangan kapasitas di bawah jumlah pesanan yang sudah terisi."
//   Tugas 8 · Jiyad
export default async function HalamanKuotaBaru() {
  await wajibPeran('admin');

  return (
    <>
      <JudulHalaman
        judul="Tambah Kuota Harian"
        deskripsi="Atur kapasitas pesanan untuk tanggal tertentu (0 berarti tutup)."
      />
      <FormKuota aksi={tambahKuota} />
    </>
  );
}
