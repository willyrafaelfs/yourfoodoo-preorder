import { JudulHalaman } from '@/components/umum/judul-halaman';
import { tambahSupplier } from '@/modul/inventori-pembelian/actions';
import { FormSupplier } from '@/modul/inventori-pembelian/komponen/form-supplier';

// [AI] prompt: "Buat form tambah dan ubah supplier di /admin/supplier/baru dan /admin/supplier/[id]/ubah dengan validasi di browser, serta Server Action tambahSupplier dan ubahSupplier."
// Tugas 7 · Gerry
export const metadata = { title: 'Tambah supplier' };

// [AI] prompt: "Buat form tambah dan ubah supplier di /admin/supplier/baru dan /admin/supplier/[id]/ubah dengan validasi di browser, serta Server Action tambahSupplier dan ubahSupplier."
// Tugas 7 · Gerry
export default function HalamanTambahSupplier() {
  return (
    <>
      <JudulHalaman
        judul="Tambah supplier"
        deskripsi="Tambahkan supplier tetap atau toko eceran baru."
      />
      <FormSupplier aksi={tambahSupplier} teksTombol="Simpan supplier" />
    </>
  );
}
