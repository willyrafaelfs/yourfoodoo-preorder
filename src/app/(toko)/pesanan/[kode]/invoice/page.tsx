import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeftIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { wajibPeran } from '@/lib/auth';
import { TombolCetak } from '@/modul/inventori-pembelian/komponen/tombol-cetak';
import { DokumenInvoice } from '@/modul/pembayaran-produksi/komponen/dokumen-invoice';
import { ambilDataInvoice } from '@/modul/pembayaran-produksi/queries-invoice';
import { skemaKodePesanan } from '@/modul/pembayaran-produksi/validasi';

// [AI] prompt: "Buat halaman /pesanan/[kode]/invoice dengan komponen DokumenInvoice yang mengikuti tampilan dokumen PO, berisi rincian pesanan, pembayaran yang sudah diterima, sisa tagihan, dan status, lengkap dengan tombol cetak atau simpan PDF, lalu tambahkan tautan Lihat invoice di judul halaman detail pesanan."
//   Revisi dosen · Willy
export const dynamic = 'force-dynamic';

// [AI] prompt: "Buat halaman /pesanan/[kode]/invoice dengan komponen DokumenInvoice yang mengikuti tampilan dokumen PO, berisi rincian pesanan, pembayaran yang sudah diterima, sisa tagihan, dan status, lengkap dengan tombol cetak atau simpan PDF, lalu tambahkan tautan Lihat invoice di judul halaman detail pesanan."
//   Revisi dosen · Willy
// Judul tab dipakai browser sebagai nama berkas saat "Simpan sebagai PDF". `absolute` agar tanpa akhiran
// "· Yourfoodoo". Hanya membaca kode dari URL, tidak membaca data.
export async function generateMetadata({ params }: PageProps<'/pesanan/[kode]/invoice'>): Promise<Metadata> {
  const { kode } = await params;
  const kodeSah = skemaKodePesanan.safeParse(kode);
  return { title: { absolute: kodeSah.success ? `Invoice ${kodeSah.data}` : 'Invoice' } };
}

// [AI] prompt: "Buat halaman /pesanan/[kode]/invoice dengan komponen DokumenInvoice yang mengikuti tampilan dokumen PO, berisi rincian pesanan, pembayaran yang sudah diterima, sisa tagihan, dan status, lengkap dengan tombol cetak atau simpan PDF, lalu tambahkan tautan Lihat invoice di judul halaman detail pesanan."
//   Revisi dosen · Willy
// Menu toko berasal dari layout bersama, jadi disembunyikan lewat CSS cetak di halaman ini saja.
const CSS_CETAK = `
@page { size: A4; margin: 15mm; }
@media print {
  body > header { display: none !important; }
  main { max-width: none !important; margin: 0 !important; padding: 0 !important; }
}
`;

// [AI] prompt: "Buat halaman /pesanan/[kode]/invoice dengan komponen DokumenInvoice yang mengikuti tampilan dokumen PO, berisi rincian pesanan, pembayaran yang sudah diterima, sisa tagihan, dan status, lengkap dengan tombol cetak atau simpan PDF, lalu tambahkan tautan Lihat invoice di judul halaman detail pesanan."
//   Revisi dosen · Willy
// Pesanan milik orang lain dijawab 404, sama seperti halaman detail pesanan.
export default async function HalamanInvoice({ params }: PageProps<'/pesanan/[kode]/invoice'>) {
  const pelanggan = await wajibPeran('pelanggan');

  const { kode } = await params;
  const kodeSah = skemaKodePesanan.safeParse(kode);
  if (!kodeSah.success) notFound();

  const data = await ambilDataInvoice(kodeSah.data, pelanggan.idPengguna);
  if (!data) notFound();

  return (
    <>
      <style>{CSS_CETAK}</style>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button variant="outline" asChild>
          <Link href={`/pesanan/${data.kodePesanan}`}>
            <ArrowLeftIcon />
            Kembali ke pesanan
          </Link>
        </Button>
        <TombolCetak />
      </div>
      <p className="mb-4 text-sm text-muted-foreground print:hidden">
        Untuk menyimpan PDF, tekan Cetak lalu pilih &quot;Simpan sebagai PDF&quot;.
      </p>
      <DokumenInvoice data={data} />
    </>
  );
}
