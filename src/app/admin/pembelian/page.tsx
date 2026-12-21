import Link from 'next/link';
import { PlusIcon, ShoppingBasketIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Pilihan } from '@/components/umum/pilihan';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { PesanHalaman } from '@/components/umum/pesan-halaman';
import { TabelPembelianAktif } from '@/modul/inventori-pembelian/komponen/tabel-pembelian-aktif';
import {
  ambilDaftarPembelian,
  tentukanFilterPembelian,
} from '@/modul/inventori-pembelian/queries';
// [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
//   Tugas 8 · Gerry
import { wajibPeran } from '@/lib/auth';

// [AI] prompt: "Buat query daftar pembelian bahan dengan supplier, jumlah item, dan total, lalu halaman /admin/pembelian sesuai wireframe W-14 dengan filter jenis dan status."
//   Tugas 8 · Gerry
export const metadata = { title: 'Pembelian bahan' };

// [AI] prompt: "Buat query daftar pembelian bahan dengan supplier, jumlah item, dan total, lalu halaman /admin/pembelian sesuai wireframe W-14 dengan filter jenis dan status."
//   Tugas 8 · Gerry
export default async function HalamanDaftarPembelian({
  searchParams,
}: PageProps<'/admin/pembelian'>) {
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  await wajibPeran('admin');
  const { jenis, status, pesan } = await searchParams;
  const filter = tentukanFilterPembelian(jenis, status);
  const daftar = await ambilDaftarPembelian(filter);

  return (
    <>
      <JudulHalaman
        judul="Pembelian bahan"
        deskripsi="Daftar purchase order dan pembelian bahan baku."
        aksi={
          // [AI] prompt: "Aktifkan tab Catat eceran di /admin/pembelian dengan form supplier atau toko eceran, tanggal, dan baris bahan yang disimpan sebagai pembelian jenis eceran berstatus diterima dengan nomor EC-yymm-nnn, lalu dalam satu transaksi menambah stok lewat catatMutasiStok dan memperbarui harga terakhir bahan."
          //   Tugas 9 · Gerry
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link href="/admin/pembelian/baru?jenis=eceran">
                <ShoppingBasketIcon />
                Catat eceran
              </Link>
            </Button>
            <Button asChild>
              <Link href="/admin/pembelian/baru">
                <PlusIcon />
                Buat PO
              </Link>
            </Button>
          </div>
        }
      />
      <PesanHalaman pesan={pesan} />
      <form
        key={`${filter.jenis ?? ''}:${filter.status ?? ''}`}
        method="get"
        className="mb-5 flex flex-wrap items-end gap-3"
      >
        <div className="w-full max-w-48">
          <label htmlFor="jenis" className="mb-1 block text-sm font-medium">Jenis</label>
          <Pilihan id="jenis" name="jenis" defaultValue={filter.jenis ?? ''}>
            <option value="">Semua jenis</option>
            <option value="po">Purchase order</option>
            <option value="eceran">Eceran</option>
          </Pilihan>
        </div>
        <div className="w-full max-w-48">
          <label htmlFor="status" className="mb-1 block text-sm font-medium">Status</label>
          <Pilihan id="status" name="status" defaultValue={filter.status ?? ''}>
            <option value="">Semua status</option>
            <option value="dipesan">Dipesan</option>
            <option value="diterima">Diterima</option>
            <option value="dibatalkan">Dibatalkan</option>
          </Pilihan>
        </div>
        <Button type="submit" variant="secondary">Terapkan filter</Button>
        {(filter.jenis || filter.status) && (
          <Button type="button" variant="ghost" asChild>
            <Link href="/admin/pembelian">Hapus filter</Link>
          </Button>
        )}
      </form>
      <TabelPembelianAktif daftar={daftar} />
    </>
  );
}
