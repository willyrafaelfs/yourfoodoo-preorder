import Link from 'next/link';
import { ArrowLeftIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { FormPembelian } from '@/modul/inventori-pembelian/komponen/form-pembelian';
import { tambahPO } from '@/modul/inventori-pembelian/actions';
import {
  ambilBahanAktifUntukPilihan,
  ambilSupplierAktifUntukPilihan,
} from '@/modul/inventori-pembelian/queries';
import { hariIniWIB } from '@/lib/util/waktu-wib';
// [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
//   Tugas 8 · Gerry
import { wajibPeran } from '@/lib/auth';

// [AI] prompt: "Buat halaman /admin/pembelian/baru dengan form PO berbaris bahan dinamis dan Server Action tambahPO yang memvalidasi di server lalu menyimpan header dan detail dalam satu transaksi."
//   Tugas 8 · Gerry
export const metadata = { title: 'Buat purchase order' };

// [AI] prompt: "Buat halaman /admin/pembelian/baru dengan form PO berbaris bahan dinamis dan Server Action tambahPO yang memvalidasi di server lalu menyimpan header dan detail dalam satu transaksi."
//   Tugas 8 · Gerry
export default async function HalamanBuatPo() {
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  await wajibPeran('admin');
  const [daftarSupplier, daftarBahan] = await Promise.all([
    ambilSupplierAktifUntukPilihan(),
    ambilBahanAktifUntukPilihan(),
  ]);

  return (
    <>
      <JudulHalaman
        judul="Buat purchase order"
        deskripsi="Pilih supplier dan bahan yang akan dipesan."
        aksi={
          <Button variant="outline" asChild>
            <Link href="/admin/pembelian">
              <ArrowLeftIcon />
              Kembali
            </Link>
          </Button>
        }
      />
      <FormPembelian
        daftarSupplier={daftarSupplier}
        daftarBahan={daftarBahan}
        tanggalDefault={hariIniWIB()}
        aksiSimpan={tambahPO}
      />
    </>
  );
}