import { notFound } from 'next/navigation';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { ubahBahan } from '@/modul/inventori-pembelian/actions';
import { FormBahan } from '@/modul/inventori-pembelian/komponen/form-bahan';
import {
  ambilBahanById,
  ambilSupplierAktifUntukPilihan,
} from '@/modul/inventori-pembelian/queries';
import { ubahKeId } from '@/modul/inventori-pembelian/validasi';
// [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
//   Tugas 8 · Gerry
import { wajibPeran } from '@/lib/auth';

// [AI] prompt: "Buat form tambah dan ubah bahan baku di /admin/bahan/baru dan /admin/bahan/[id]/ubah dengan pilihan supplier langganan, validasi di browser, serta Server Action tambahBahan dan ubahBahan tanpa mengubah stok saat ini."
// Tugas 7 · Gerry
export const metadata = { title: 'Ubah bahan baku' };

// [AI] prompt: "Buat form tambah dan ubah bahan baku di /admin/bahan/baru dan /admin/bahan/[id]/ubah dengan pilihan supplier langganan, validasi di browser, serta Server Action tambahBahan dan ubahBahan tanpa mengubah stok saat ini."
// Tugas 7 · Gerry
export default async function HalamanUbahBahan({
  params,
}: PageProps<'/admin/bahan/[id]/ubah'>) {
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  await wajibPeran('admin');
  const { id } = await params;
  const idBahan = ubahKeId(id);
  if (idBahan === null) notFound();

  const [data, daftarSupplierAktif] = await Promise.all([
    ambilBahanById(idBahan),
    ambilSupplierAktifUntukPilihan(),
  ]);
  if (!data) notFound();

  return (
    <>
      <JudulHalaman judul={`Ubah ${data.namaBahan}`} />
      <FormBahan
        aksi={ubahBahan.bind(null, idBahan)}
        daftarSupplierAktif={daftarSupplierAktif}
        data={data}
        teksTombol="Simpan perubahan"
      />
    </>
  );
}
