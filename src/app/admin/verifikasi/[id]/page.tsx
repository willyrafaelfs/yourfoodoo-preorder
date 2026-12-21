import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeftIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { wajibPeran } from '@/lib/auth';
import { verifikasiPembayaran } from '@/modul/pembayaran-produksi/actions';
import { FormVerifikasi } from '@/modul/pembayaran-produksi/komponen/form-verifikasi';
import { RincianPembayaran } from '@/modul/pembayaran-produksi/komponen/rincian-pembayaran';
import { ambilPembayaranById, ambilTagihanPesanan } from '@/modul/pembayaran-produksi/queries';
import { ubahKeIdPembayaran } from '@/modul/pembayaran-produksi/validasi';

// [AI] prompt: "Buat halaman /admin/verifikasi/[id] dengan pilihan terima atau tolak beserta catatan, Server Action verifikasiPembayaran yang mengubah status pembayaran dan pesanan dalam satu transaksi, serta aksi hapus untuk laporan yang masih menunggu."
//   Tugas 8 · Adelio
export const metadata = { title: 'Verifikasi pembayaran' };

// [AI] prompt: "Buat halaman /admin/verifikasi/[id] dengan pilihan terima atau tolak beserta catatan, Server Action verifikasiPembayaran yang mengubah status pembayaran dan pesanan dalam satu transaksi, serta aksi hapus untuk laporan yang masih menunggu."
//   Tugas 8 · Adelio
// Pembayaran yang sudah diverifikasi tetap bisa dibuka untuk melihat catatannya, tetapi tanpa form.
export default async function HalamanVerifikasiPembayaran({ params }: PageProps<'/admin/verifikasi/[id]'>) {
  await wajibPeran('admin');

  const { id } = await params; // Next.js 16: params adalah Promise
  const idPembayaran = ubahKeIdPembayaran(id);
  if (idPembayaran === null) notFound();

  const bayar = await ambilPembayaranById(idPembayaran);
  if (!bayar) notFound();
  const pesanan = await ambilTagihanPesanan(bayar.kodePesanan);
  if (!pesanan) notFound();

  return (
    <>
      <JudulHalaman
        judul={`Pembayaran ${bayar.kodePesanan}`}
        deskripsi="Cocokkan nominal dengan bukti di WhatsApp dan mutasi bank."
        aksi={
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/verifikasi">
              <ArrowLeftIcon />
              Kembali
            </Link>
          </Button>
        }
      />
      <RincianPembayaran bayar={bayar} pesanan={pesanan} />
      {bayar.statusVerifikasi === 'menunggu' && (
        <FormVerifikasi aksi={verifikasiPembayaran.bind(null, idPembayaran)} />
      )}
    </>
  );
}
