import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarisKosong } from '@/components/umum/baris-kosong';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { formatTanggal } from '@/lib/util/waktu-wib';
import { LABEL_STATUS_PEMBAYARAN } from '@/modul/katalog-pesanan/label-status';
import type { ambilDaftarPesananAdmin } from '../queries';
import { BadgeStatusPesanan } from './badge-status-pesanan';

// [AI] prompt: "Buat halaman /admin/pesanan dengan filter tanggal ambil atau kirim dan status yang tidak menampilkan pesanan belum bayar yang sudah kedaluwarsa, serta halaman detail /admin/pesanan/[kode] berisi rincian kue, pelanggan, alamat, dan riwayat pembayaran."
//   Tugas 9 · Adelio
// Di HP, kolom tambahan disembunyikan dan isinya pindah ke bawah kode pesanan agar tabel tidak perlu digeser.
export function TabelPesananAdmin({
  daftar,
  pesanKosong,
}: {
  daftar: Awaited<ReturnType<typeof ambilDaftarPesananAdmin>>;
  pesanKosong: string;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Pesanan</TableHead>
          <TableHead className="hidden sm:table-cell">Tanggal</TableHead>
          <TableHead className="hidden lg:table-cell">Terima</TableHead>
          <TableHead className="hidden lg:table-cell">Isi</TableHead>
          <TableHead className="text-right">Total</TableHead>
          <TableHead className="hidden sm:table-cell">Status</TableHead>
          <TableHead className="hidden md:table-cell">Pembayaran</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {daftar.length === 0 && <BarisKosong colSpan={8} pesan={pesanKosong} />}
        {daftar.map((baris) => {
          const badge = <BadgeStatusPesanan status={baris.statusPesanan} />;
          const labelTerima = baris.metodeTerima === 'kirim' ? 'Dikirim' : 'Ambil sendiri';
          return (
            <TableRow key={baris.kodePesanan}>
              <TableCell className="align-top whitespace-normal">
                <Link href={`/admin/pesanan/${baris.kodePesanan}`} className="font-mono font-medium whitespace-nowrap hover:underline">
                  {baris.kodePesanan}
                </Link>
                <div className="text-muted-foreground">{baris.namaPelanggan}</div>
                <div className="mt-0.5 text-xs text-muted-foreground sm:hidden">
                  {formatTanggal(baris.tanggal)} · {labelTerima}
                </div>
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
                  <Link href={`/admin/pesanan/${baris.kodePesanan}`}>Detail</Link>
                </Button>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
