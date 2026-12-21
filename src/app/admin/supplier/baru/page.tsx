import { JudulHalaman } from '@/components/umum/judul-halaman';
import { tambahSupplier } from '@/modul/inventori-pembelian/actions';
import { FormSupplierEditor } from '@/modul/inventori-pembelian/komponen/form-supplier-editor';
// [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
//   Tugas 8 · Gerry
import { wajibPeran } from '@/lib/auth';

// [AI] prompt: "Buat form tambah dan ubah supplier di /admin/supplier/baru dan /admin/supplier/[id]/ubah dengan validasi di browser, serta Server Action tambahSupplier dan ubahSupplier."
// Tugas 7 · Gerry
export const metadata = { title: 'Tambah supplier' };

// [AI] prompt: "Buat form tambah dan ubah supplier di /admin/supplier/baru dan /admin/supplier/[id]/ubah dengan validasi di browser, serta Server Action tambahSupplier dan ubahSupplier."
// Tugas 7 · Gerry
export default async function HalamanTambahSupplier() {
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  await wajibPeran('admin');
  return (
    <>
      <JudulHalaman
        judul="Tambah supplier"
        deskripsi="Tambahkan supplier tetap atau toko eceran baru."
      />
      <FormSupplierEditor aksi={tambahSupplier} teksTombol="Simpan supplier" />
    </>
  );
}
