import { notFound } from 'next/navigation';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { wajibPeran } from '@/lib/auth';
import { formatTanggal } from '@/lib/util/waktu-wib';
import { ubahKuota } from '@/modul/katalog-pesanan/actions';
import { FormKuota } from '@/modul/katalog-pesanan/komponen/form-kuota';
import { ambilKuotaById } from '@/modul/katalog-pesanan/queries';
import { ubahKeId } from '@/modul/katalog-pesanan/validasi';

// [AI] prompt: "Buat form tambah dan ubah kuota harian dengan validasi server lengkap, pengecekan tanggal ganda, dan larangan kapasitas di bawah jumlah pesanan yang sudah terisi."
//   Tugas 8 · Jiyad
export const metadata = { title: 'Ubah kuota' };

// [AI] prompt: "Buat form tambah dan ubah kuota harian dengan validasi server lengkap, pengecekan tanggal ganda, dan larangan kapasitas di bawah jumlah pesanan yang sudah terisi."
//   Tugas 8 · Jiyad
// params berbentuk Promise di Next.js 16; ID tidak valid atau tidak ditemukan menghasilkan 404.
export default async function HalamanUbahKuota({
  params,
}: PageProps<'/admin/kuota/[id]/ubah'>) {
  await wajibPeran('admin');

  const { id } = await params;
  // [AI] prompt: "belum aku merge sekarang yang jiyad masih kurang yang mana saja biar kita kerjakan saja" (memperbaiki: id terlalu besar di URL menghasilkan galat 500)
  //   Tugas 8 · Willy
  const idKuota = ubahKeId(id);
  if (idKuota === null) notFound();

  const data = await ambilKuotaById(idKuota);
  if (!data) notFound();

  return (
    <>
      <JudulHalaman judul={`Ubah Kuota ${formatTanggal(data.tanggal)}`} />
      <FormKuota aksi={ubahKuota.bind(null, data.idKuota)} data={data} />
    </>
  );
}
