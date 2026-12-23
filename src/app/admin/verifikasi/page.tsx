import Link from 'next/link';
import { PlusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DialogDetail } from '@/components/umum/dialog-detail';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { PesanHalaman } from '@/components/umum/pesan-halaman';
import { wajibPeran } from '@/lib/auth';
import { FormFilterPembayaran } from '@/modul/pembayaran-produksi/komponen/form-filter-pembayaran';
import { RincianPembayaran } from '@/modul/pembayaran-produksi/komponen/rincian-pembayaran';
import { TabelPembayaran } from '@/modul/pembayaran-produksi/komponen/tabel-pembayaran';
import {
  ambilDaftarPembayaran,
  ambilPembayaranById,
  ambilTagihanPesanan,
  tentukanFilterVerifikasi,
} from '@/modul/pembayaran-produksi/queries';
import { ubahKeIdPembayaran } from '@/modul/pembayaran-produksi/validasi';

// [AI] prompt: "Buat query daftar pembayaran dengan pesanan, pelanggan, dan pemverifikasi, lalu halaman /admin/verifikasi sesuai wireframe W-09 dengan filter status verifikasi."
//   Tugas 8 · Adelio
export const metadata = { title: 'Verifikasi pembayaran' };

// [AI] prompt: "Buat query daftar pembayaran dengan pesanan, pelanggan, dan pemverifikasi, lalu halaman /admin/verifikasi sesuai wireframe W-09 dengan filter status verifikasi."
//   Tugas 8 · Adelio
// W-09: membaca filter dari URL, mengambil daftar pembayaran, lalu menyerahkannya ke komponen tampilan.
export default async function HalamanVerifikasi({ searchParams }: PageProps<'/admin/verifikasi'>) {
  await wajibPeran('admin'); // paling atas, sebelum data apa pun dibaca

  const { status, pesan, detail } = await searchParams; // Next.js 16: searchParams adalah Promise
  const filter = tentukanFilterVerifikasi(status);
  const daftar = await ambilDaftarPembayaran(filter);

  // [AI] prompt: "Buat komponen DialogDetail yang dibuka lewat parameter ?detail= di URL, pakai di halaman /admin/pesanan dan /admin/verifikasi untuk menampilkan komponen rincian yang sudah ada tanpa pindah halaman dan tanpa kehilangan filter, lalu isi otomatis kode pesanan di form Catat laporan bayar dari parameter ?kode=."
  //   Revisi dosen · Willy
  // ?detail= bisa diketik siapa saja: id yang tidak sah atau tidak ada berarti tidak ada pop-up, bukan galat.
  const idDetail = typeof detail === 'string' ? ubahKeIdPembayaran(detail) : null;
  const bayar = idDetail === null ? null : await ambilPembayaranById(idDetail);
  const pesananDetail = bayar ? await ambilTagihanPesanan(bayar.kodePesanan) : null;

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
        kueri={`status=${filter}`}
        pesanKosong={
          filter === 'menunggu'
            ? 'Tidak ada laporan bayar yang menunggu verifikasi.'
            : 'Belum ada pembayaran dengan status ini.'
        }
      />
      {/* [AI] prompt: "Buat komponen DialogDetail yang dibuka lewat parameter ?detail= di URL, pakai di halaman /admin/pesanan dan /admin/verifikasi untuk menampilkan komponen rincian yang sudah ada tanpa pindah halaman dan tanpa kehilangan filter, lalu isi otomatis kode pesanan di form Catat laporan bayar dari parameter ?kode=." */}
      {/*   Revisi dosen · Willy */}
      {bayar && pesananDetail && (
        <DialogDetail key={bayar.idPembayaran} judul={`Pembayaran ${bayar.kodePesanan}`}>
          <RincianPembayaran bayar={bayar} pesanan={pesananDetail} />
          {bayar.statusVerifikasi === 'menunggu' && (
            <div className="flex justify-end">
              <Button asChild>
                <Link href={`/admin/verifikasi/${bayar.idPembayaran}`}>Verifikasi sekarang</Link>
              </Button>
            </div>
          )}
        </DialogDetail>
      )}
    </>
  );
}
