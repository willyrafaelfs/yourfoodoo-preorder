import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeftIcon, PrinterIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { PesanHalaman } from '@/components/umum/pesan-halaman';
import { hariIniWIB } from '@/lib/util/waktu-wib';
import { FormPenerimaanPo } from '@/modul/inventori-pembelian/komponen/form-penerimaan-po';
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
        deskripsi={
          // [AI] prompt: "Aktifkan tab Catat eceran di /admin/pembelian dengan form supplier atau toko eceran, tanggal, dan baris bahan yang disimpan sebagai pembelian jenis eceran berstatus diterima dengan nomor EC-yymm-nnn, lalu dalam satu transaksi menambah stok lewat catatMutasiStok dan memperbarui harga terakhir bahan."
          //   Tugas 9 · Gerry
          detail.jenis === 'eceran'
            ? 'Rincian belanja eceran. Stok bahan sudah bertambah saat belanja ini dicatat.'
            : 'Rincian purchase order dan konfirmasi jumlah bahan yang diterima.'
        }
        aksi={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin/pembelian">
                <ArrowLeftIcon />
                Kembali
              </Link>
            </Button>
            {/* [AI] prompt: "Buat halaman /admin/pembelian/[nomor]/cetak berupa dokumen PO yang rapi saat dicetak dengan tombol Cetak yang memanggil window.print, serta tombol kirim PO lewat tautan wa.me ke nomor supplier." */}
            {/*   Tugas 9 · Gerry */}
            {/* Dokumen cetak hanya untuk PO; belanja eceran tidak dikirim ke supplier. */}
            {detail.jenis === 'po' && (
              <Button size="sm" asChild>
                <Link href={`/admin/pembelian/${detail.nomor}/cetak`}>
                  <PrinterIcon />
                  Dokumen PO
                </Link>
              </Button>
            )}
          </div>
        }
      />
      <PesanHalaman pesan={pesan} />
      <FormPenerimaanPo
        detail={detail}
        tanggalDefault={hariIniWIB()}
      />
    </>
  );
}
