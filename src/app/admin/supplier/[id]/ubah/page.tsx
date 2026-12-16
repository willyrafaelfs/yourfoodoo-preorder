import { notFound } from 'next/navigation';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { ubahSupplier } from '@/modul/inventori-pembelian/actions';
import { FormSupplier } from '@/modul/inventori-pembelian/komponen/form-supplier';
import { ambilSupplierById } from '@/modul/inventori-pembelian/queries';
import { ubahKeId } from '@/modul/inventori-pembelian/validasi';

// [AI] prompt: "Buat form tambah dan ubah supplier di /admin/supplier/baru dan /admin/supplier/[id]/ubah dengan validasi di browser, serta Server Action tambahSupplier dan ubahSupplier."
// Tugas 7 · Gerry
export const metadata = { title: 'Ubah supplier' };

// [AI] prompt: "Buat form tambah dan ubah supplier di /admin/supplier/baru dan /admin/supplier/[id]/ubah dengan validasi di browser, serta Server Action tambahSupplier dan ubahSupplier."
// Tugas 7 · Gerry
export default async function HalamanUbahSupplier({
  params,
}: PageProps<'/admin/supplier/[id]/ubah'>) {
  const { id } = await params;
  const idSupplier = ubahKeId(id);
  if (idSupplier === null) notFound();

  const data = await ambilSupplierById(idSupplier);
  if (!data) notFound();

  return (
    <>
      <JudulHalaman judul={`Ubah ${data.namaToko}`} />
      <FormSupplier
        aksi={ubahSupplier.bind(null, idSupplier)}
        data={data}
        teksTombol="Simpan perubahan"
      />
    </>
  );
}
