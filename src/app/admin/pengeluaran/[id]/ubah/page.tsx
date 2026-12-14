import { notFound } from 'next/navigation';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { hariIniWIB } from '@/lib/util/waktu-wib';
import { ubahPengeluaran } from '@/modul/akun-laporan/actions';
import { FormPengeluaran } from '@/modul/akun-laporan/komponen/form-pengeluaran';
import { ambilPengeluaranById } from '@/modul/akun-laporan/queries';
import { ubahKeIdPengeluaran } from '@/modul/akun-laporan/validasi';

// [AI] prompt: "Buat halaman /admin/pengeluaran/[id]/ubah yang memuat data pengeluaran dari basis data ke form, serta Server Action ubahPengeluaran."
export const metadata = { title: 'Ubah pengeluaran' };

// [AI] prompt: "Buat halaman /admin/pengeluaran/[id]/ubah yang memuat data pengeluaran dari basis data ke form, serta Server Action ubahPengeluaran."
// Id tidak sah (abc, 0, angka terlalu besar) dan id yang tidak ada sama-sama menghasilkan halaman 404.
export default async function HalamanUbahPengeluaran({ params }: PageProps<'/admin/pengeluaran/[id]/ubah'>) {
  const { id } = await params; // Next.js 16: params adalah Promise
  const idPengeluaran = ubahKeIdPengeluaran(id);
  if (idPengeluaran === null) notFound();

  const pengeluaran = await ambilPengeluaranById(idPengeluaran);
  if (!pengeluaran) notFound();

  return (
    <>
      <JudulHalaman
        judul="Ubah pengeluaran"
        deskripsi={`Dicatat oleh ${pengeluaran.namaPencatat}. Pencatat tidak berubah saat data diubah.`}
      />
      <FormPengeluaran
        // bind mengikat id ke action, jadi id tidak perlu ditaruh di input tersembunyi.
        aksi={ubahPengeluaran.bind(null, idPengeluaran)}
        tanggalHariIni={hariIniWIB()}
        data={{
          tanggal: pengeluaran.tanggal,
          kategori: pengeluaran.kategori,
          deskripsi: pengeluaran.deskripsi,
          // NUMERIC dibaca "22000.00"; form hanya menerima angka bulat, jadi ".00" dibuang.
          nominal: pengeluaran.nominal.replace(/\.00$/, ''),
        }}
        teksTombol="Simpan perubahan"
      />
    </>
  );
}
