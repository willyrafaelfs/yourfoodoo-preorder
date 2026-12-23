import { JudulHalaman } from '@/components/umum/judul-halaman';
import { wajibPeran } from '@/lib/auth';
import { tambahPembayaran } from '@/modul/pembayaran-produksi/actions';
import { FormPembayaran } from '@/modul/pembayaran-produksi/komponen/form-pembayaran';
import { skemaKodePesanan } from '@/modul/pembayaran-produksi/validasi';

// [AI] prompt: "Buat halaman /admin/verifikasi/baru dan Server Action tambahPembayaran yang memvalidasi kode pesanan, jenis, dan nominal di server terhadap tagihan saat ini, lalu menyimpan pembayaran menunggu dan mengubah status pesanan lewat ubahStatusPesanan dalam satu transaksi."
//   Tugas 8 · Adelio
export const metadata = { title: 'Catat laporan bayar' };

// [AI] prompt: "Buat halaman /admin/verifikasi/baru dan Server Action tambahPembayaran yang memvalidasi kode pesanan, jenis, dan nominal di server terhadap tagihan saat ini, lalu menyimpan pembayaran menunggu dan mengubah status pesanan lewat ubahStatusPesanan dalam satu transaksi."
//   Tugas 8 · Adelio
export default async function HalamanCatatPembayaran({ searchParams }: PageProps<'/admin/verifikasi/baru'>) {
  await wajibPeran('admin');

  // [AI] prompt: "Buat komponen DialogDetail yang dibuka lewat parameter ?detail= di URL, pakai di halaman /admin/pesanan dan /admin/verifikasi untuk menampilkan komponen rincian yang sudah ada tanpa pindah halaman dan tanpa kehilangan filter, lalu isi otomatis kode pesanan di form Catat laporan bayar dari parameter ?kode=."
  //   Revisi dosen · Willy
  // Diisi tombol "Catat bayar" di pop-up pesanan. Kode yang bentuknya tidak sah diabaikan (isian kosong).
  const { kode } = await searchParams;
  const kodeSah = skemaKodePesanan.safeParse(kode);

  return (
    <>
      <JudulHalaman
        judul="Catat laporan bayar"
        deskripsi="Untuk pembayaran tunai, atau bila pelanggan tidak bisa mengunggah bukti. Setelah disimpan, laporan masuk ke antrean verifikasi."
      />
      <FormPembayaran aksi={tambahPembayaran} kodeAwal={kodeSah.success ? kodeSah.data : ''} />
    </>
  );
}
