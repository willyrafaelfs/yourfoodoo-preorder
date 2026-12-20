import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeftIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { FormPembelian } from '@/modul/inventori-pembelian/komponen/form-pembelian';
import { ubahPO } from '@/modul/inventori-pembelian/actions';
import {
  ambilBahanAktifUntukPilihan,
  ambilDetailPembelianByNomor,
  ambilSupplierAktifUntukPilihan,
} from '@/modul/inventori-pembelian/queries';
// [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
//   Tugas 8 · Gerry
import { wajibPeran } from '@/lib/auth';

// [AI] prompt: "Buat halaman detail PO /admin/pembelian/[nomor], form ubah PO, dan aksi hapus PO yang hanya berlaku untuk status dipesan, masing-masing dalam transaksi dengan penguncian baris."
//   Tugas 8 · Gerry
export const metadata = { title: 'Ubah purchase order' };

// [AI] prompt: "Buat halaman detail PO /admin/pembelian/[nomor], form ubah PO, dan aksi hapus PO yang hanya berlaku untuk status dipesan, masing-masing dalam transaksi dengan penguncian baris."
//   Tugas 8 · Gerry
export default async function HalamanUbahPo({
  params,
}: PageProps<'/admin/pembelian/[nomor]/ubah'>) {
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  await wajibPeran('admin');
  const { nomor } = await params;
  const detail = await ambilDetailPembelianByNomor(nomor);
  if (!detail) notFound();
  if (detail.jenis !== 'po' || detail.status !== 'dipesan') {
    redirect(`/admin/pembelian/${nomor}`);
  }

  const [daftarSupplier, daftarBahan] = await Promise.all([
    // [AI] prompt: "tutup PR nya, kemudian punya gerry yang sudah benar kita approve lalu perbaikannya aku yang buat" (memperbaiki: PO dengan supplier nonaktif tidak bisa diubah)
    //   Tugas 8 · Willy
    ambilSupplierAktifUntukPilihan(detail.idSupplier),
    ambilBahanAktifUntukPilihan(detail.items.map((item) => item.idBahan)),
  ]);
  const aksiSimpan = ubahPO.bind(null, nomor);

  return (
    <>
      <JudulHalaman
        judul={`Ubah ${detail.nomor}`}
        deskripsi="Perbarui supplier, tanggal, cara terima, atau rincian bahan PO."
        aksi={
          <Button variant="outline" asChild>
            <Link href={`/admin/pembelian/${nomor}`}>
              <ArrowLeftIcon />
              Kembali ke detail
            </Link>
          </Button>
        }
      />
      <FormPembelian
        daftarSupplier={daftarSupplier}
        daftarBahan={daftarBahan}
        tanggalDefault={detail.tanggal}
        dataAwal={{
          idSupplier: detail.idSupplier,
          tanggal: detail.tanggal,
          caraTerima: detail.caraTerima ?? 'kirim',
          catatan: detail.catatan,
          items: detail.items.map((item) => ({
            idBahan: item.idBahan,
            qtyDipesan: item.qtyDipesan,
            hargaSatuan: item.hargaSatuan,
          })),
        }}
        aksiSimpan={aksiSimpan}
      />
    </>
  );
}