import { JudulHalaman } from '@/components/umum/judul-halaman';
import { PesanHalaman } from '@/components/umum/pesan-halaman';
import { wajibPeran } from '@/lib/auth';
import { FormFilterPembayaran } from '@/modul/pembayaran-produksi/komponen/form-filter-pembayaran';
import { TabelPembayaran } from '@/modul/pembayaran-produksi/komponen/tabel-pembayaran';
import { ambilDaftarPembayaran, tentukanFilterVerifikasi } from '@/modul/pembayaran-produksi/queries';

// [AI] prompt: "Buat query daftar pembayaran dengan pesanan, pelanggan, dan pemverifikasi, lalu halaman /admin/verifikasi sesuai wireframe W-09 dengan filter status verifikasi."
//   Tugas 8 · Adelio
export const metadata = { title: 'Verifikasi pembayaran' };

// [AI] prompt: "Buat query daftar pembayaran dengan pesanan, pelanggan, dan pemverifikasi, lalu halaman /admin/verifikasi sesuai wireframe W-09 dengan filter status verifikasi."
//   Tugas 8 · Adelio
// W-09: membaca filter dari URL, mengambil daftar pembayaran, lalu menyerahkannya ke komponen tampilan.
export default async function HalamanVerifikasi({ searchParams }: PageProps<'/admin/verifikasi'>) {
  await wajibPeran('admin'); // paling atas, sebelum data apa pun dibaca

  const { status, pesan } = await searchParams; // Next.js 16: searchParams adalah Promise
  const filter = tentukanFilterVerifikasi(status);
  const daftar = await ambilDaftarPembayaran(filter);

  return (
    <>
      <JudulHalaman
        judul="Verifikasi Pembayaran"
        deskripsi="Cocokkan laporan bayar dengan chat WhatsApp dan mutasi bank."
      />
      <PesanHalaman pesan={pesan} />
      <FormFilterPembayaran status={filter} />
      <TabelPembayaran
        daftar={daftar}
        pesanKosong={
          filter === 'menunggu'
            ? 'Tidak ada laporan bayar yang menunggu verifikasi.'
            : 'Belum ada pembayaran dengan status ini.'
        }
      />
    </>
  );
}
