import { JudulHalaman } from '@/components/umum/judul-halaman';
import { wajibPeran } from '@/lib/auth';
import { FormKue } from '@/modul/katalog-pesanan/komponen/form-kue';
import { tambahKue } from '@/modul/katalog-pesanan/actions';
import { ambilBahanAktifUntukResep } from '@/modul/katalog-pesanan/queries';

// [AI] prompt: "Buat halaman /admin/kue/baru berisi form tambah kue dan resepnya dengan validasi di browser, serta Server Action tambahKue yang menyimpan kue dan resep dalam satu transaksi."
//   Tugas 7 · Jiyad
// [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul kue, lalu jalankan lint dan build."
//   Tugas 8 · Jiyad
// Form baru mendapat pilihan bahan aktif langsung dari basis data.
export default async function HalamanKueBaru() {
  await wajibPeran('admin');
  const bahanAktif = await ambilBahanAktifUntukResep();

  return (
    <>
      <JudulHalaman judul="Tambah kue" />
      <FormKue aksi={tambahKue} bahanAktif={bahanAktif} />
    </>
  );
}
