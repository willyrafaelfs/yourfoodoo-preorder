import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { DialogDetail } from '@/components/umum/dialog-detail';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { wajibPeran } from '@/lib/auth';
import { formatTanggal } from '@/lib/util/waktu-wib';
import { FormFilterPesanan } from '@/modul/pembayaran-produksi/komponen/form-filter-pesanan';
import { RincianPesananAdmin } from '@/modul/pembayaran-produksi/komponen/rincian-pesanan-admin';
import { TabelPesananAdmin } from '@/modul/pembayaran-produksi/komponen/tabel-pesanan-admin';
import {
  ambilDaftarPesananAdmin,
  ambilDetailPesananAdmin,
  tentukanFilterPesanan,
} from '@/modul/pembayaran-produksi/queries';
import { skemaKodePesanan } from '@/modul/pembayaran-produksi/validasi';

// [AI] prompt: "Buat halaman /admin/pesanan dengan filter tanggal ambil atau kirim dan status yang tidak menampilkan pesanan belum bayar yang sudah kedaluwarsa, serta halaman detail /admin/pesanan/[kode] berisi rincian kue, pelanggan, alamat, dan riwayat pembayaran."
//   Tugas 9 · Adelio
export const metadata = { title: 'Pesanan' };

// W-08: membaca filter dari URL, mengambil daftar pesanan, lalu menyerahkannya ke komponen tampilan.
export default async function HalamanPesananAdmin({ searchParams }: PageProps<'/admin/pesanan'>) {
  await wajibPeran('admin'); // paling atas, sebelum data apa pun dibaca

  const { tanggal, status, detail } = await searchParams; // Next.js 16: searchParams adalah Promise
  const filter = tentukanFilterPesanan(tanggal, status);
  const daftar = await ambilDaftarPesananAdmin(filter);

  // [AI] prompt: "Buat komponen DialogDetail yang dibuka lewat parameter ?detail= di URL, pakai di halaman /admin/pesanan dan /admin/verifikasi untuk menampilkan komponen rincian yang sudah ada tanpa pindah halaman dan tanpa kehilangan filter, lalu isi otomatis kode pesanan di form Catat laporan bayar dari parameter ?kode=."
  //   Revisi dosen · Willy
  // ?detail= bisa diketik siapa saja: kode yang tidak sah atau tidak ada berarti tidak ada pop-up, bukan galat.
  const kodeDetail = skemaKodePesanan.safeParse(detail);
  const rincian = kodeDetail.success ? await ambilDetailPesananAdmin(kodeDetail.data) : null;
  const kueri = new URLSearchParams({
    ...(filter.tanggal && { tanggal: filter.tanggal }),
    status: filter.status,
  }).toString();

  const rentang = filter.tanggal
    ? formatTanggal(filter.tanggal)
    : `${formatTanggal(filter.awal)} sampai ${formatTanggal(filter.akhir)}`;

  return (
    <>
      <JudulHalaman
        judul="Pesanan"
        deskripsi={`Tanggal ambil/kirim ${rentang}. Pesanan belum bayar yang sudah kedaluwarsa tidak ditampilkan.`}
      />
      <FormFilterPesanan tanggal={filter.tanggal} status={filter.status} />
      <TabelPesananAdmin daftar={daftar} pesanKosong="Tidak ada pesanan untuk filter ini." kueri={kueri} />
      {/* [AI] prompt: "Buat komponen DialogDetail yang dibuka lewat parameter ?detail= di URL, pakai di halaman /admin/pesanan dan /admin/verifikasi untuk menampilkan komponen rincian yang sudah ada tanpa pindah halaman dan tanpa kehilangan filter, lalu isi otomatis kode pesanan di form Catat laporan bayar dari parameter ?kode=." */}
      {/*   Revisi dosen · Willy */}
      {rincian && (
        <DialogDetail key={rincian.kodePesanan} judul={`Pesanan ${rincian.kodePesanan}`}>
          <RincianPesananAdmin pesanan={rincian} />
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <Button variant="outline" asChild>
              <Link href={`/admin/verifikasi/baru?kode=${rincian.kodePesanan}`}>Catat bayar</Link>
            </Button>
            <Button asChild>
              <Link href={`/admin/pesanan/${rincian.kodePesanan}`}>Kelola pesanan</Link>
            </Button>
          </div>
        </DialogDetail>
      )}
    </>
  );
}
