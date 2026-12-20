import { JudulHalaman } from '@/components/umum/judul-halaman';
import { wajibPeran } from '@/lib/auth';
import { tambahPenyesuaian } from '@/modul/pembayaran-produksi/actions';
import { FormPenyesuaian } from '@/modul/pembayaran-produksi/komponen/form-penyesuaian';
import { ambilBahanAktifUntukPilihan } from '@/modul/pembayaran-produksi/queries';

// [AI] prompt: "Lanjutkan ke LANGKAH 3 sesuai panduan project: implementasikan catatMutasiStok, buat Server Action pada actions.ts, form penyesuaian stok, dan halaman /dapur/stok/penyesuaian/baru secara transaksional serta cegah stok negatif."
//   Tugas 7 · Adelio
export const metadata = { title: 'Catat penyesuaian stok' };

// [AI] prompt: "Lanjutkan ke LANGKAH 3 sesuai panduan project: implementasikan catatMutasiStok, buat Server Action pada actions.ts, form penyesuaian stok, dan halaman /dapur/stok/penyesuaian/baru secara transaksional serta cegah stok negatif."
//   Tugas 7 · Adelio
// Halaman tambah penyesuaian stok dapur (W-21). Hanya memuat bahan aktif untuk dipilih.
export default async function HalamanTambahPenyesuaian() {
  // [AI] prompt: "Pasang wajibPeran di setiap halaman dan Server Action modul verifikasi dan stok dapur sesuai hak akses Tugas 5, isi dicatat_oleh dan diverifikasi_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-adelio.md."
  //   Tugas 8 · Adelio
  await wajibPeran('staf_dapur');
  const daftarBahanAktif = await ambilBahanAktifUntukPilihan();

  return (
    <>
      <JudulHalaman
        judul="Catat penyesuaian"
        deskripsi="Catat bahan rusak, pecah, atau koreksi hasil hitung ulang. Penambahan stok pembelian tetap lewat admin."
      />
      <FormPenyesuaian
        aksi={tambahPenyesuaian}
        daftarBahanAktif={daftarBahanAktif}
      />
    </>
  );
}
