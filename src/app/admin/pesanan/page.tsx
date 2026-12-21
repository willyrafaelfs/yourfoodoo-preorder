import { JudulHalaman } from '@/components/umum/judul-halaman';
import { wajibPeran } from '@/lib/auth';
import { formatTanggal } from '@/lib/util/waktu-wib';
import { FormFilterPesanan } from '@/modul/pembayaran-produksi/komponen/form-filter-pesanan';
import { TabelPesananAdmin } from '@/modul/pembayaran-produksi/komponen/tabel-pesanan-admin';
import { ambilDaftarPesananAdmin, tentukanFilterPesanan } from '@/modul/pembayaran-produksi/queries';

// [AI] prompt: "Buat halaman /admin/pesanan dengan filter tanggal ambil atau kirim dan status yang tidak menampilkan pesanan belum bayar yang sudah kedaluwarsa, serta halaman detail /admin/pesanan/[kode] berisi rincian kue, pelanggan, alamat, dan riwayat pembayaran."
//   Tugas 9 · Adelio
export const metadata = { title: 'Pesanan' };

// W-08: membaca filter dari URL, mengambil daftar pesanan, lalu menyerahkannya ke komponen tampilan.
export default async function HalamanPesananAdmin({ searchParams }: PageProps<'/admin/pesanan'>) {
  await wajibPeran('admin'); // paling atas, sebelum data apa pun dibaca

  const { tanggal, status } = await searchParams; // Next.js 16: searchParams adalah Promise
  const filter = tentukanFilterPesanan(tanggal, status);
  const daftar = await ambilDaftarPesananAdmin(filter);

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
      <TabelPesananAdmin daftar={daftar} pesanKosong="Tidak ada pesanan untuk filter ini." />
    </>
  );
}
