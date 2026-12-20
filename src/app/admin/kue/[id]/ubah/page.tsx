import { notFound } from 'next/navigation';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { wajibPeran } from '@/lib/auth';
import { ambilUrlFotoKue } from '@/modul/katalog-pesanan/foto';
import { FormKue } from '@/modul/katalog-pesanan/komponen/form-kue';
import { ubahKue } from '@/modul/katalog-pesanan/actions';
import {
  ambilBahanAktifUntukResep,
  ambilKueBesertaResep,
} from '@/modul/katalog-pesanan/queries';
import { ubahKeId } from '@/modul/katalog-pesanan/validasi';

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
  // [AI] prompt: "belum aku merge sekarang yang jiyad masih kurang yang mana saja biar kita kerjakan saja" (memperbaiki: id terlalu besar di URL menghasilkan galat 500)
  //   Tugas 8 · Willy
  const idKue = ubahKeId(id);
  if (idKue === null) notFound();

  const [dataKue, bahanAktif] = await Promise.all([
    ambilKueBesertaResep(idKue),
    ambilBahanAktifUntukResep(),
  ]);
  if (!dataKue) notFound();

  const aksiUbah = ubahKue.bind(null, idKue);
  const urlFoto = ambilUrlFotoKue(dataKue.foto);

  return (
    <>
      <JudulHalaman judul={`Ubah ${dataKue.namaKue}`} />
      <FormKue
        aksi={aksiUbah}
        bahanAktif={bahanAktif}
        dataKue={dataKue}
        urlFoto={urlFoto}
      />
    </>
  );
}
