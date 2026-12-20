import { JudulHalaman } from '@/components/umum/judul-halaman';
import { wajibPeran } from '@/lib/auth';
import { hariIniWIB } from '@/lib/util/waktu-wib';
import { tambahPengeluaran } from '@/modul/akun-laporan/actions';
import { FormPengeluaran } from '@/modul/akun-laporan/komponen/form-pengeluaran';

// [AI] prompt: "Buat halaman /admin/pengeluaran/baru berisi form catat pengeluaran dengan validasi di browser, serta Server Action tambahPengeluaran yang menyimpan data ke basis data."
export const metadata = { title: 'Catat pengeluaran' };

// [AI] prompt: "Buat halaman /admin/pengeluaran/baru berisi form catat pengeluaran dengan validasi di browser, serta Server Action tambahPengeluaran yang menyimpan data ke basis data."
// [AI] prompt: "Buat wajibPeran dan wajibPeranApi sesuai kontrak, proxy.ts yang menyaring /admin dan /dapur tanpa cookie sesi, halaman /tidak-berhak, tombol keluar dan nama pengguna di layout, lalu pasang wajibPeran di setiap halaman dan aksi modul Pengeluaran."
//   Tugas 8 · Willy
// Tanggal hari ini dihitung di server dalam WIB (layout admin bersifat dinamis, jadi selalu terbaru).
export default async function HalamanCatatPengeluaran() {
  await wajibPeran('admin');

  return (
    <>
      <JudulHalaman
        judul="Catat pengeluaran"
        deskripsi="Hanya biaya utilitas (gas, listrik, air) dan transportasi (kurir, ambil barang)."
      />
      <FormPengeluaran aksi={tambahPengeluaran} tanggalHariIni={hariIniWIB()} teksTombol="Simpan pengeluaran" />
    </>
  );
}
