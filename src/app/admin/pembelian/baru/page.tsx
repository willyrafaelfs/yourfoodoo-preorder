import Link from 'next/link';
import { ArrowLeftIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { FormPembelian } from '@/modul/inventori-pembelian/komponen/form-pembelian';
import { catatEceran, tambahPO } from '@/modul/inventori-pembelian/actions';
import {
  ambilBahanAktifUntukPilihan,
  ambilStokDanSaranBahan,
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
// [AI] prompt: "Aktifkan tab Catat eceran di /admin/pembelian dengan form supplier atau toko eceran, tanggal, dan baris bahan yang disimpan sebagai pembelian jenis eceran berstatus diterima dengan nomor EC-yymm-nnn, lalu dalam satu transaksi menambah stok lewat catatMutasiStok dan memperbarui harga terakhir bahan."
//   Tugas 9 · Gerry
// ?jenis=eceran membuka tab Catat eceran; tanpa parameter atau nilai lain membuka tab Buat PO.
export default async function HalamanBuatPo({
  searchParams,
}: PageProps<'/admin/pembelian/baru'>) {
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  await wajibPeran('admin');
  const { jenis, saran } = await searchParams;
  const eceran = jenis === 'eceran';
  const [daftarSupplier, daftarBahan] = await Promise.all([
    ambilSupplierAktifUntukPilihan(),
    ambilBahanAktifUntukPilihan(),
  ]);

  // [AI] prompt: "Hitung kebutuhan bahan dari pesanan terkonfirmasi yang belum diproduksi, lalu tampilkan stok tersedia, peringatan stok minimum, dan saran beli yang dibulatkan ke atas ke kelipatan beli di halaman bahan baku sesuai AB-08 dan AB-09."
  //   Tugas 9 · Gerry
  // ?saran=<idSupplier> (PO) atau ?saran=eceran (bahan tanpa supplier langganan) mengisi baris bahan dari
  // saran beli yang dihitung ulang sekarang. Nilai yang tidak dikenal, termasuk supplier nonaktif,
  // diabaikan sehingga form tetap kosong seperti biasa.
  let isianAwal: { idSupplier: number | null; items: { idBahan: number; qty: string }[] } | undefined;
  const kunciSaran = Array.isArray(saran) ? saran[0] : saran;
  if (kunciSaran === 'eceran' || /^\d+$/.test(kunciSaran ?? '')) {
    const idSupplierSaran = kunciSaran === 'eceran' ? null : Number(kunciSaran);
    const supplierDikenal =
      idSupplierSaran === null || daftarSupplier.some((s) => s.idSupplier === idSupplierSaran);
    const idBahanAktif = new Set(daftarBahan.map((bahan) => bahan.idBahan));
    const items = (await ambilStokDanSaranBahan())
      .filter(
        (bahan) =>
          bahan.statusAktif &&
          idBahanAktif.has(bahan.idBahan) &&
          bahan.idSupplier === idSupplierSaran &&
          Number(bahan.saranBeli) > 0,
      )
      .map((bahan) => ({ idBahan: bahan.idBahan, qty: bahan.saranBeli }));
    if (supplierDikenal && items.length > 0) isianAwal = { idSupplier: idSupplierSaran, items };
  }

  return (
    <>
      <JudulHalaman
        judul={eceran ? 'Catat belanja eceran' : 'Buat purchase order'}
        deskripsi={
          eceran
            ? 'Catat bahan yang sudah dibeli di toko; stok langsung bertambah.'
            : 'Pilih supplier dan bahan yang akan dipesan.'
        }
        aksi={
          <Button variant="outline" asChild>
            <Link href="/admin/pembelian">
              <ArrowLeftIcon />
              Kembali
            </Link>
          </Button>
        }
      />
      {/* [AI] prompt: "Aktifkan tab Catat eceran di /admin/pembelian dengan form supplier atau toko eceran, tanggal, dan baris bahan yang disimpan sebagai pembelian jenis eceran berstatus diterima dengan nomor EC-yymm-nnn, lalu dalam satu transaksi menambah stok lewat catatMutasiStok dan memperbarui harga terakhir bahan." */}
      {/*   Tugas 9 · Gerry */}
      {/* key mengosongkan isian saat berpindah tab. */}
      <FormPembelian
        key={`${eceran ? 'eceran' : 'po'}-${kunciSaran ?? ''}`}
        jenis={eceran ? 'eceran' : 'po'}
        isianAwal={isianAwal}
        daftarSupplier={daftarSupplier}
        daftarBahan={daftarBahan}
        tanggalDefault={hariIniWIB()}
        aksiSimpan={eceran ? catatEceran : tambahPO}
      />
    </>
  );
}