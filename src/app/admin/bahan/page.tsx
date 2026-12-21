import Link from 'next/link';
import { PlusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { PesanHalaman } from '@/components/umum/pesan-halaman';
import { SaranBeli } from '@/modul/inventori-pembelian/komponen/saran-beli';
import { TabelBahan } from '@/modul/inventori-pembelian/komponen/tabel-bahan';
import { ambilStokDanSaranBahan } from '@/modul/inventori-pembelian/queries';
// [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
//   Tugas 8 · Gerry
import { wajibPeran } from '@/lib/auth';

// [AI] prompt: "Buat query pembaca bahan baku beserta supplier langganannya dan halaman daftar bahan di /admin/bahan sesuai wireframe W-12, dengan penanda bahan yang stoknya di bawah minimum."
// Tugas 7 · Gerry
export const metadata = { title: 'Bahan baku' };

// [AI] prompt: "Buat query pembaca bahan baku beserta supplier langganannya dan halaman daftar bahan di /admin/bahan sesuai wireframe W-12, dengan penanda bahan yang stoknya di bawah minimum."
// Tugas 7 · Gerry
export default async function HalamanBahan({
  searchParams,
}: PageProps<'/admin/bahan'>) {
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  await wajibPeran('admin');
  const { pesan } = await searchParams;
  // [AI] prompt: "Hitung kebutuhan bahan dari pesanan terkonfirmasi yang belum diproduksi, lalu tampilkan stok tersedia, peringatan stok minimum, dan saran beli yang dibulatkan ke atas ke kelipatan beli di halaman bahan baku sesuai AB-08 dan AB-09."
  //   Tugas 9 · Gerry
  const daftar = await ambilStokDanSaranBahan();

  return (
    <>
      <JudulHalaman
        judul="Bahan baku"
        deskripsi="Kelola bahan kue dan kemasan, pantau stok tersedia, dan beli bahan dari saran."
        aksi={
          <Button asChild>
            <Link href="/admin/bahan/baru">
              <PlusIcon />
              Tambah bahan
            </Link>
          </Button>
        }
      />
      <PesanHalaman pesan={pesan} />
      <TabelBahan daftar={daftar} />
      {/* [AI] prompt: "Hitung kebutuhan bahan dari pesanan terkonfirmasi yang belum diproduksi, lalu tampilkan stok tersedia, peringatan stok minimum, dan saran beli yang dibulatkan ke atas ke kelipatan beli di halaman bahan baku sesuai AB-08 dan AB-09." */}
      {/*   Tugas 9 · Gerry */}
      <div className="mt-3 space-y-1 text-xs text-muted-foreground">
        <p>
          Kebutuhan = jumlah kue × takaran resep dari pesanan terkonfirmasi yang belum diproduksi.
          Tersedia = stok − kebutuhan; baris berwarna = tersedia di bawah atau sama dengan stok minimum.
        </p>
        <p>Saran beli = (kebutuhan + minimum) − stok, dibulatkan ke atas ke kelipatan beli.</p>
      </div>
      <SaranBeli daftar={daftar} />
    </>
  );
}
