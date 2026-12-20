import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeftIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { PesanHalaman } from '@/components/umum/pesan-halaman';
import { hariIniWIB } from '@/lib/util/waktu-wib';
import { FormTerimaPo } from '@/modul/inventori-pembelian/komponen/form-terima-po';
import { ambilDetailPembelianByNomor } from '@/modul/inventori-pembelian/queries';
// [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
//   Tugas 8 · Gerry
import { wajibPeran } from '@/lib/auth';

// [AI] prompt: "Buat halaman detail PO /admin/pembelian/[nomor], form ubah PO, dan aksi hapus PO yang hanya berlaku untuk status dipesan, masing-masing dalam transaksi dengan penguncian baris."
//   Tugas 8 · Gerry
export const metadata = { title: 'Detail pembelian bahan' };

// [AI] prompt: "Tambahkan form penerimaan di detail PO dan Server Action terimaPO yang dalam satu transaksi mencatat jumlah nyata, harga, dan ongkir, menambah stok lewat catatMutasiStok, memperbarui harga terakhir bahan, lalu mengubah status menjadi diterima."
//   Tugas 8 · Gerry
export default async function HalamanDetailPembelian({
  params,
  searchParams,
}: PageProps<'/admin/pembelian/[nomor]'>) {
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  await wajibPeran('admin');
  const [{ nomor }, { pesan }] = await Promise.all([params, searchParams]);
  const detail = await ambilDetailPembelianByNomor(nomor);
  if (!detail) notFound();

  return (
    <>
      <JudulHalaman
        judul={`${detail.nomor} · ${detail.namaToko}`}
        deskripsi="Rincian purchase order dan konfirmasi jumlah bahan yang diterima."
        aksi={
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/pembelian">
              <ArrowLeftIcon />
              Kembali
            </Link>
          </Button>
        }
      />
      <PesanHalaman pesan={pesan} />
      <FormTerimaPo
        detail={detail}
        tanggalDefault={hariIniWIB()}
      />
    </>
  );
}
