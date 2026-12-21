import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeftIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { wajibPeran } from '@/lib/auth';
import { RincianPesananAdmin } from '@/modul/pembayaran-produksi/komponen/rincian-pesanan-admin';
import { ambilDetailPesananAdmin } from '@/modul/pembayaran-produksi/queries';
import { skemaKodePesanan } from '@/modul/pembayaran-produksi/validasi';

// [AI] prompt: "Buat halaman /admin/pesanan dengan filter tanggal ambil atau kirim dan status yang tidak menampilkan pesanan belum bayar yang sudah kedaluwarsa, serta halaman detail /admin/pesanan/[kode] berisi rincian kue, pelanggan, alamat, dan riwayat pembayaran."
//   Tugas 9 · Adelio
export const metadata = { title: 'Detail pesanan' };

// W-08 (detail). Kode di URL divalidasi bentuknya dulu; kode yang tidak dikenal menjadi 404.
export default async function HalamanDetailPesananAdmin({ params }: PageProps<'/admin/pesanan/[kode]'>) {
  await wajibPeran('admin');

  const { kode } = await params;
  const kodeSah = skemaKodePesanan.safeParse(kode);
  if (!kodeSah.success) notFound();

  const pesanan = await ambilDetailPesananAdmin(kodeSah.data);
  if (!pesanan) notFound();

  return (
    <>
      <JudulHalaman
        judul={pesanan.kodePesanan}
        deskripsi="Rincian pesanan, pelanggan, dan riwayat pembayaran."
        aksi={
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/pesanan">
              <ArrowLeftIcon />
              Kembali
            </Link>
          </Button>
        }
      />
      <RincianPesananAdmin pesanan={pesanan} />
    </>
  );
}
