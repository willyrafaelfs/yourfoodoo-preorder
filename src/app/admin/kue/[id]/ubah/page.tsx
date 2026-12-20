import { notFound } from 'next/navigation';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { wajibPeran } from '@/lib/auth';
import { FormKue } from '@/modul/katalog-pesanan/komponen/form-kue';
import { ubahKue } from '@/modul/katalog-pesanan/actions';
import {
  ambilBahanAktifUntukResep,
  ambilKueBesertaResep,
} from '@/modul/katalog-pesanan/queries';

// [AI] prompt: "Buat halaman /admin/kue/[id]/ubah yang memuat data kue dan resepnya dari basis data ke form, serta Server Action ubahKue yang memperbarui kue dan mengganti resepnya dalam satu transaksi."
//   Tugas 7 · Jiyad
// [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul kue, lalu jalankan lint dan build."
//   Tugas 8 · Jiyad
// params berbentuk Promise di Next.js 16; ID invalid atau tidak ada menghasilkan 404.
export default async function HalamanUbahKue({
  params,
}: PageProps<'/admin/kue/[id]/ubah'>) {
  await wajibPeran('admin');
  const { id } = await params;
  const idKue = Number(id);
  if (!Number.isSafeInteger(idKue) || idKue < 1) notFound();

  const [dataKue, bahanAktif] = await Promise.all([
    ambilKueBesertaResep(idKue),
    ambilBahanAktifUntukResep(),
  ]);
  if (!dataKue) notFound();

  const aksiUbah = ubahKue.bind(null, idKue);

  return (
    <>
      <JudulHalaman judul={`Ubah ${dataKue.namaKue}`} />
      <FormKue aksi={aksiUbah} bahanAktif={bahanAktif} dataKue={dataKue} />
    </>
  );
}
