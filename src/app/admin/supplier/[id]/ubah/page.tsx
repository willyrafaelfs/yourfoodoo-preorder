import { notFound } from 'next/navigation';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { ubahSupplier } from '@/modul/inventori-pembelian/actions';
import { FormSupplierEditor } from '@/modul/inventori-pembelian/komponen/form-supplier-editor';
import { ambilSupplierById } from '@/modul/inventori-pembelian/queries';
import { ubahKeId } from '@/modul/inventori-pembelian/validasi';
// [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
//   Tugas 8 · Gerry
import { wajibPeran } from '@/lib/auth';

// [AI] prompt: "Buat form tambah dan ubah supplier di /admin/supplier/baru dan /admin/supplier/[id]/ubah dengan validasi di browser, serta Server Action tambahSupplier dan ubahSupplier."
// Tugas 7 · Gerry
export const metadata = { title: 'Ubah supplier' };

// [AI] prompt: "Buat form tambah dan ubah supplier di /admin/supplier/baru dan /admin/supplier/[id]/ubah dengan validasi di browser, serta Server Action tambahSupplier dan ubahSupplier."
// Tugas 7 · Gerry
export default async function HalamanUbahSupplier({
  params,
}: PageProps<'/admin/supplier/[id]/ubah'>) {
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  await wajibPeran('admin');
  const { id } = await params;
  const idSupplier = ubahKeId(id);
  if (idSupplier === null) notFound();

  const data = await ambilSupplierById(idSupplier);
  if (!data) notFound();

  return (
    <>
      <JudulHalaman judul={`Ubah ${data.namaToko}`} />
      <FormSupplierEditor
        aksi={ubahSupplier.bind(null, idSupplier)}
        data={data}
        teksTombol="Simpan perubahan"
      />
    </>
  );
}
