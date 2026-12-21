import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeftIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { PesanHalaman } from '@/components/umum/pesan-halaman';
import { wajibPeran } from '@/lib/auth';
import { batalkanPesananAdmin, isiOngkir } from '@/modul/pembayaran-produksi/actions';
import { FormBatalAdmin } from '@/modul/pembayaran-produksi/komponen/form-batal-admin';
import { FormOngkir } from '@/modul/pembayaran-produksi/komponen/form-ongkir';
import { RincianPesananAdmin } from '@/modul/pembayaran-produksi/komponen/rincian-pesanan-admin';
import { TombolSelesaikanPesanan } from '@/modul/pembayaran-produksi/komponen/tombol-selesaikan-pesanan';
import { ambilDetailPesananAdmin } from '@/modul/pembayaran-produksi/queries';
import { skemaKodePesanan } from '@/modul/pembayaran-produksi/validasi';

// [AI] prompt: "Buat halaman /admin/pesanan dengan filter tanggal ambil atau kirim dan status yang tidak menampilkan pesanan belum bayar yang sudah kedaluwarsa, serta halaman detail /admin/pesanan/[kode] berisi rincian kue, pelanggan, alamat, dan riwayat pembayaran."
//   Tugas 9 · Adelio
export const metadata = { title: 'Detail pesanan' };

// W-08 (detail). Kode di URL divalidasi bentuknya dulu; kode yang tidak dikenal menjadi 404.
export default async function HalamanDetailPesananAdmin({ params, searchParams }: PageProps<'/admin/pesanan/[kode]'>) {
  await wajibPeran('admin');

  const { kode } = await params;
  const { pesan } = await searchParams;
  const kodeSah = skemaKodePesanan.safeParse(kode);
  if (!kodeSah.success) notFound();

  const pesanan = await ambilDetailPesananAdmin(kodeSah.data);
  if (!pesanan) notFound();

  // Syarat tampilan mengikuti aturan di server: ongkir (isiOngkirPesanan) dan batal sebelum produksi (AB-06).
  const bolehIsiOngkir =
    pesanan.metodeTerima === 'kirim' &&
    ['terkonfirmasi', 'diproduksi', 'siap'].includes(pesanan.statusPesanan) &&
    pesanan.statusPembayaran === 'dp';
  const bolehBatal = ['menunggu_pembayaran', 'menunggu_verifikasi', 'terkonfirmasi'].includes(pesanan.statusPesanan);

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
      <PesanHalaman pesan={pesan} />
      <RincianPesananAdmin pesanan={pesanan} />

      {/* Tombol hanya tampil bila aksinya masuk akal; server tetap memeriksa ulang saat aksi dijalankan. */}
      {bolehIsiOngkir && (
        <section className="mt-6 max-w-4xl rounded-lg border p-4">
          <h2 className="mb-3 font-semibold">Ongkir</h2>
          <FormOngkir aksi={isiOngkir.bind(null, pesanan.kodePesanan)} ongkirSaatIni={pesanan.ongkir} />
        </section>
      )}

      {pesanan.statusPesanan === 'siap' && (
        <section className="mt-6 max-w-4xl rounded-lg border p-4">
          <h2 className="mb-1 font-semibold">Selesaikan pesanan</h2>
          <p className="mb-3 text-sm text-muted-foreground">
            Tandai selesai setelah kue diserahkan. Pesanan harus sudah lunas.
          </p>
          <TombolSelesaikanPesanan kodePesanan={pesanan.kodePesanan} />
        </section>
      )}

      {bolehBatal && (
        <section className="mt-6 max-w-4xl rounded-lg border border-destructive/40 p-4">
          <h2 className="mb-3 font-semibold text-destructive">Batalkan pesanan</h2>
          <FormBatalAdmin
            aksi={batalkanPesananAdmin.bind(null, pesanan.kodePesanan)}
            adaPembayaranDiterima={pesanan.riwayatBayar.some((bayar) => bayar.statusVerifikasi === 'diterima')}
          />
        </section>
      )}
    </>
  );
}
