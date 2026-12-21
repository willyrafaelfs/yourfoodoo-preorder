import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { wajibPeran } from '@/lib/auth';
import { DaftarPesananSaya } from '@/modul/katalog-pesanan/komponen/daftar-pesanan-saya';
import { ambilPesananSaya } from '@/modul/katalog-pesanan/queries';

// [AI] prompt: "Buat halaman /pesanan yang menampilkan pesanan milik pelanggan yang sedang masuk saja, dengan kode, tanggal, isi, total, status pesanan, status pembayaran, dan sisa waktu bayar untuk pesanan yang belum dibayar."
//   Tugas 9 · Jiyad
export const metadata = { title: 'Pesanan saya' };
export const dynamic = 'force-dynamic';

// W-06. Id pelanggan diambil dari sesi login (bukan dari URL atau form), jadi hanya pesanan milik sendiri yang terbaca.
export default async function HalamanPesananSaya() {
  const pelanggan = await wajibPeran('pelanggan');
  const daftar = await ambilPesananSaya(pelanggan.idPengguna);

  return (
    <>
      <JudulHalaman judul="Pesanan saya" deskripsi="Ketuk pesanan untuk melihat detail dan cara pembayaran." />
      {daftar.length === 0 ? (
        <div className="rounded-lg border p-6 text-center">
          <p className="mb-3 text-muted-foreground">Kamu belum punya pesanan.</p>
          <Button asChild>
            <Link href="/">Lihat katalog</Link>
          </Button>
        </div>
      ) : (
        <DaftarPesananSaya daftar={daftar} />
      )}
    </>
  );
}
