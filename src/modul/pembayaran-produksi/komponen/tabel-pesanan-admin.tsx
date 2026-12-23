import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarisKosong } from '@/components/umum/baris-kosong';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { formatTanggal, formatWaktu } from '@/lib/util/waktu-wib';
import { LABEL_STATUS_PEMBAYARAN } from '@/modul/katalog-pesanan/label-status';
import type { ambilDaftarPesananAdmin } from '../queries';
import { BadgeStatusPesanan } from './badge-status-pesanan';

// [AI] prompt: "Buat halaman /admin/pesanan dengan filter tanggal ambil atau kirim dan status yang tidak menampilkan pesanan belum bayar yang sudah kedaluwarsa, serta halaman detail /admin/pesanan/[kode] berisi rincian kue, pelanggan, alamat, dan riwayat pembayaran."
//   Tugas 9 · Adelio
// Di HP, kolom tambahan disembunyikan dan isinya pindah ke bawah kode pesanan agar tabel tidak perlu digeser.
// [AI] prompt: "Ubah urutan daftar verifikasi pembayaran dan daftar pesanan admin agar yang terbaru selalu paling atas, tampilkan waktu yang menjadi dasar urutannya, dan jangan mengubah urutan jadwal produksi dapur."
//   Revisi dosen · Willy
// Kolom "Dipesan" adalah dasar urutan daftar. Di HP isinya pindah ke bawah nama pelanggan.
export function TabelPesananAdmin({
  daftar,
  pesanKosong,
  kueri,
}: {
  daftar: Awaited<ReturnType<typeof ambilDaftarPesananAdmin>>;
  pesanKosong: string;
  kueri: string;
}) {
  // [AI] prompt: "Buat komponen DialogDetail yang dibuka lewat parameter ?detail= di URL, pakai di halaman /admin/pesanan dan /admin/verifikasi untuk menampilkan komponen rincian yang sudah ada tanpa pindah halaman dan tanpa kehilangan filter, lalu isi otomatis kode pesanan di form Catat laporan bayar dari parameter ?kode=."
  //   Revisi dosen · Willy
  // Tautan pop-up membawa serta filter yang sedang dipakai (kueri), agar daftarnya tidak berubah.
  const tautanDetail = (kode: string) => `?${new URLSearchParams([...new URLSearchParams(kueri), ['detail', kode]])}`;

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Pesanan</TableHead>
          {/* [AI] prompt: "Ubah urutan daftar verifikasi pembayaran dan daftar pesanan admin agar yang terbaru selalu paling atas, tampilkan waktu yang menjadi dasar urutannya, dan jangan mengubah urutan jadwal produksi dapur." */}
          {/*   Revisi dosen · Willy */}
          <TableHead className="hidden sm:table-cell">Dipesan</TableHead>
          <TableHead className="hidden sm:table-cell">Ambil/kirim</TableHead>
          <TableHead className="hidden lg:table-cell">Terima</TableHead>
          <TableHead className="hidden lg:table-cell">Isi</TableHead>
          <TableHead className="text-right">Total</TableHead>
          <TableHead className="hidden sm:table-cell">Status</TableHead>
          <TableHead className="hidden md:table-cell">Pembayaran</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {daftar.length === 0 && <BarisKosong colSpan={9} pesan={pesanKosong} />}
        {daftar.map((baris) => {
          const badge = <BadgeStatusPesanan status={baris.statusPesanan} />;
          const labelTerima = baris.metodeTerima === 'kirim' ? 'Dikirim' : 'Ambil sendiri';
          return (
            <TableRow key={baris.kodePesanan}>
              <TableCell className="align-top whitespace-normal">
                <Link href={tautanDetail(baris.kodePesanan)} scroll={false} className="font-mono font-medium whitespace-nowrap hover:underline">
                  {baris.kodePesanan}
                </Link>
                <div className="text-muted-foreground">{baris.namaPelanggan}</div>
                <div className="mt-0.5 text-xs text-muted-foreground sm:hidden">
                  {formatTanggal(baris.tanggal)} · {labelTerima}
                </div>
                {/* [AI] prompt: "Ubah urutan daftar verifikasi pembayaran dan daftar pesanan admin agar yang terbaru selalu paling atas, tampilkan waktu yang menjadi dasar urutannya, dan jangan mengubah urutan jadwal produksi dapur." */}
                {/*   Revisi dosen · Willy */}
                <div className="mt-0.5 text-xs text-muted-foreground sm:hidden">
                  Dipesan {formatWaktu(baris.waktuPesan)}
                </div>
              </TableCell>
              {/* [AI] prompt: "Ubah urutan daftar verifikasi pembayaran dan daftar pesanan admin agar yang terbaru selalu paling atas, tampilkan waktu yang menjadi dasar urutannya, dan jangan mengubah urutan jadwal produksi dapur." */}
              {/*   Revisi dosen · Willy */}
              <TableCell className="hidden align-top whitespace-normal sm:table-cell">
                {formatWaktu(baris.waktuPesan)}
              </TableCell>
              <TableCell className="hidden align-top sm:table-cell">{formatTanggal(baris.tanggal)}</TableCell>
              <TableCell className="hidden align-top lg:table-cell">{labelTerima}</TableCell>
              <TableCell className="hidden max-w-64 align-top whitespace-normal text-muted-foreground lg:table-cell">
                {baris.isi}
              </TableCell>
              <TableCell className="text-right align-top font-medium tabular-nums">
                {formatRupiah(baris.total)}
                <div className="mt-1 sm:hidden">{badge}</div>
              </TableCell>
              <TableCell className="hidden align-top sm:table-cell">{badge}</TableCell>
              <TableCell className="hidden align-top md:table-cell">
                {LABEL_STATUS_PEMBAYARAN[baris.statusPembayaran] ?? baris.statusPembayaran}
              </TableCell>
              <TableCell className="text-right align-top">
                <Button variant="ghost" size="sm" asChild>
                  <Link href={tautanDetail(baris.kodePesanan)} scroll={false}>
                    Detail
                  </Link>
                </Button>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
