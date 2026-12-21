import { JudulHalaman } from '@/components/umum/judul-halaman';
import { tambahBahan } from '@/modul/inventori-pembelian/actions';
import { FormBahanEditor } from '@/modul/inventori-pembelian/komponen/form-bahan-editor';
import { ambilSupplierAktifUntukPilihan } from '@/modul/inventori-pembelian/queries';
// [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
//   Tugas 8 · Gerry
import { wajibPeran } from '@/lib/auth';

// [AI] prompt: "Buat form tambah dan ubah bahan baku di /admin/bahan/baru dan /admin/bahan/[id]/ubah dengan pilihan supplier langganan, validasi di browser, serta Server Action tambahBahan dan ubahBahan tanpa mengubah stok saat ini."
// Tugas 7 · Gerry
export const metadata = { title: 'Tambah bahan baku' };

// [AI] prompt: "Buat form tambah dan ubah bahan baku di /admin/bahan/baru dan /admin/bahan/[id]/ubah dengan pilihan supplier langganan, validasi di browser, serta Server Action tambahBahan dan ubahBahan tanpa mengubah stok saat ini."
// Tugas 7 · Gerry
export default async function HalamanTambahBahan() {
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  await wajibPeran('admin');
  const daftarSupplierAktif = await ambilSupplierAktifUntukPilihan();

  return (
    <>
      <JudulHalaman
        judul="Tambah bahan baku"
        deskripsi="Bahan baru dimulai dengan stok 0 dan bertambah lewat pembelian atau penyesuaian stok."
      />
      <FormBahanEditor
        aksi={tambahBahan}
        daftarSupplierAktif={daftarSupplierAktif}
        teksTombol="Simpan bahan"
      />
    </>
  );
}
