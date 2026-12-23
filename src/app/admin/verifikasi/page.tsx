import Link from 'next/link';
import { PlusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
        deskripsi="Cocokkan laporan bayar dengan bukti transfer dan mutasi bank."
        // [AI] prompt: "Buat halaman /admin/verifikasi/baru dan Server Action tambahPembayaran yang memvalidasi kode pesanan, jenis, dan nominal di server terhadap tagihan saat ini, lalu menyimpan pembayaran menunggu dan mengubah status pesanan lewat ubahStatusPesanan dalam satu transaksi."
        //   Tugas 8 · Adelio
        aksi={
          <Button asChild>
            <Link href="/admin/verifikasi/baru">
              <PlusIcon />
              Catat laporan bayar
            </Link>
          </Button>
        }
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
