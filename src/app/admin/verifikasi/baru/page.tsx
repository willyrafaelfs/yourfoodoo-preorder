import { JudulHalaman } from '@/components/umum/judul-halaman';
import { wajibPeran } from '@/lib/auth';
import { tambahPembayaran } from '@/modul/pembayaran-produksi/actions';
import { FormPembayaran } from '@/modul/pembayaran-produksi/komponen/form-pembayaran';

// [AI] prompt: "Buat halaman /admin/verifikasi/baru dan Server Action tambahPembayaran yang memvalidasi kode pesanan, jenis, dan nominal di server terhadap tagihan saat ini, lalu menyimpan pembayaran menunggu dan mengubah status pesanan lewat ubahStatusPesanan dalam satu transaksi."
//   Tugas 8 · Adelio
export const metadata = { title: 'Catat laporan bayar' };

// [AI] prompt: "Buat halaman /admin/verifikasi/baru dan Server Action tambahPembayaran yang memvalidasi kode pesanan, jenis, dan nominal di server terhadap tagihan saat ini, lalu menyimpan pembayaran menunggu dan mengubah status pesanan lewat ubahStatusPesanan dalam satu transaksi."
//   Tugas 8 · Adelio
export default async function HalamanCatatPembayaran() {
  await wajibPeran('admin');

  return (
    <>
      <JudulHalaman
        judul="Catat laporan bayar"
        deskripsi="Untuk pembayaran tunai, atau bila pelanggan tidak bisa mengunggah bukti. Setelah disimpan, laporan masuk ke antrean verifikasi."
      />
      <FormPembayaran aksi={tambahPembayaran} />
    </>
  );
}
