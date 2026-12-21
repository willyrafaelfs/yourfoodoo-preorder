import { wajibPeran } from '@/lib/auth';
import { DaftarPesananProduksi } from '@/modul/pembayaran-produksi/komponen/daftar-pesanan-produksi';
import { NavigasiTanggalProduksi } from '@/modul/pembayaran-produksi/komponen/navigasi-tanggal-produksi';
import { RekapProduksi } from '@/modul/pembayaran-produksi/komponen/rekap-produksi';
import { ambilJadwalProduksi, tentukanTanggalJadwal } from '@/modul/pembayaran-produksi/queries';

export const metadata = { title: 'Jadwal produksi' };

// [AI] prompt: "Ganti placeholder /dapur dengan jadwal produksi per tanggal ambil atau kirim yang menampilkan rekap jumlah per rasa serta daftar pesanan terkonfirmasi, diproduksi, dan siap beserta isinya, mobile-first sesuai wireframe W-20."
//   Tugas 9 · Adelio
// W-20. Dilihat admin dan staf dapur; aksi produksi (langkah berikutnya) hanya untuk staf dapur.
export default async function HalamanJadwalProduksi({ searchParams }: PageProps<'/dapur'>) {
  // [AI] prompt: "Iya, kerjakan keduanya di branch feature/willy-akun-laporan" (pasang wajibPeran di /dapur dan hapus ambilPenggunaSementara)
  //   Tugas 8 · Willy
  const pengguna = await wajibPeran('admin', 'staf_dapur');

  const { tanggal: tanggalDariUrl } = await searchParams;
  const tanggal = tentukanTanggalJadwal(tanggalDariUrl);
  const jadwal = await ambilJadwalProduksi(tanggal);

  return (
    <div className="grid gap-4">
      <NavigasiTanggalProduksi tanggal={tanggal} />
      <RekapProduksi jumlahPesanan={jadwal.pesanan.length} rekap={jadwal.rekap} />
      <DaftarPesananProduksi daftar={jadwal.pesanan} bolehAksi={pengguna.peran === 'staf_dapur'} />
    </div>
  );
}
