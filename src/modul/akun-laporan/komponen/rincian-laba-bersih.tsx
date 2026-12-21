import Link from 'next/link';
import type { ReactNode } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarisKosong } from '@/components/umum/baris-kosong';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { formatTanggal, formatWaktu } from '@/lib/util/waktu-wib';
import type { ambilRincianLabaBersih } from '../queries-laporan';
import { KATEGORI_PENGELUARAN, type KategoriPengeluaran } from '../validasi';

// [AI] prompt: "Buat halaman /admin/laporan/laba-bersih dengan filter bulan yang menghitung laba bersih sesuai AB-12, yaitu pembayaran diterima dikurangi pembelian bahan yang diterima dan pengeluaran operasional, masing-masing bisa ditelusuri ke daftar transaksinya."
//   Tugas 9 · Willy
type Rincian = Awaited<ReturnType<typeof ambilRincianLabaBersih>>;

// [AI] prompt: "Buat halaman /admin/laporan/laba-bersih dengan filter bulan yang menghitung laba bersih sesuai AB-12, yaitu pembayaran diterima dikurangi pembelian bahan yang diterima dan pengeluaran operasional, masing-masing bisa ditelusuri ke daftar transaksinya."
//   Tugas 9 · Willy
// Label jenis pembayaran (CHECK ck_bayar_jenis) dan jenis pembelian (ck_pembelian_jenis).
export const LABEL_JENIS_BAYAR: Record<string, string> = { dp: 'DP', pelunasan: 'Pelunasan', lunas: 'Lunas' };
export const LABEL_JENIS_PEMBELIAN: Record<string, string> = { po: 'PO diterima', eceran: 'Belanja eceran' };

// [AI] prompt: "Buat halaman /admin/laporan/laba-bersih dengan filter bulan yang menghitung laba bersih sesuai AB-12, yaitu pembayaran diterima dikurangi pembelian bahan yang diterima dan pengeluaran operasional, masing-masing bisa ditelusuri ke daftar transaksinya."
//   Tugas 9 · Willy
// Rincian dibungkus <details> bawaan HTML: tertutup secara bawaan agar ringkasan tetap ringkas,
// dan bisa dibuka tanpa JavaScript. Tiap baris bertautan ke halaman asal transaksinya.
function KotakRincian({ jumlah, children }: { jumlah: number; children: ReactNode }) {
  return (
    <details className="mt-2 rounded-lg border">
      <summary className="cursor-pointer px-3 py-2 text-sm text-primary hover:underline">
        Lihat rincian ({jumlah} transaksi)
      </summary>
      <div className="border-t px-3 pb-2">{children}</div>
    </details>
  );
}

// [AI] prompt: "Buat halaman /admin/laporan/laba-bersih dengan filter bulan yang menghitung laba bersih sesuai AB-12, yaitu pembayaran diterima dikurangi pembelian bahan yang diterima dan pengeluaran operasional, masing-masing bisa ditelusuri ke daftar transaksinya."
//   Tugas 9 · Willy
export function RincianPemasukan({ daftar }: { daftar: Rincian['pemasukan'] }) {
  return (
    <KotakRincian jumlah={daftar.length}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Diverifikasi</TableHead>
            <TableHead>Pesanan</TableHead>
            <TableHead className="hidden sm:table-cell">Pelanggan</TableHead>
            <TableHead className="hidden sm:table-cell">Jenis</TableHead>
            <TableHead className="text-right">Nominal</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {daftar.length === 0 && <BarisKosong colSpan={5} pesan="Tidak ada pembayaran diterima bulan ini." />}
          {daftar.map((baris) => (
            <TableRow key={baris.idPembayaran}>
              <TableCell className="whitespace-normal">
                {baris.waktuVerifikasi ? formatWaktu(baris.waktuVerifikasi) : '-'}
              </TableCell>
              <TableCell className="font-mono">
                <Link href={`/admin/verifikasi/${baris.idPembayaran}`} className="text-primary hover:underline">
                  {baris.kodePesanan}
                </Link>
              </TableCell>
              <TableCell className="hidden whitespace-normal sm:table-cell">{baris.namaPelanggan}</TableCell>
              <TableCell className="hidden sm:table-cell">{LABEL_JENIS_BAYAR[baris.jenis] ?? baris.jenis}</TableCell>
              <TableCell className="text-right tabular-nums">{formatRupiah(baris.nominal)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </KotakRincian>
  );
}

// [AI] prompt: "Buat halaman /admin/laporan/laba-bersih dengan filter bulan yang menghitung laba bersih sesuai AB-12, yaitu pembayaran diterima dikurangi pembelian bahan yang diterima dan pengeluaran operasional, masing-masing bisa ditelusuri ke daftar transaksinya."
//   Tugas 9 · Willy
export function RincianBelanjaBahan({ daftar }: { daftar: Rincian['belanjaBahan'] }) {
  return (
    <KotakRincian jumlah={daftar.length}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Diterima</TableHead>
            <TableHead>Nomor</TableHead>
            <TableHead className="hidden sm:table-cell">Supplier</TableHead>
            <TableHead className="text-right">Total biaya</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {daftar.length === 0 && <BarisKosong colSpan={4} pesan="Tidak ada pembelian diterima bulan ini." />}
          {daftar.map((baris) => (
            <TableRow key={baris.idPembelian}>
              <TableCell>{baris.tanggalDiterima ? formatTanggal(baris.tanggalDiterima) : '-'}</TableCell>
              <TableCell className="font-mono">
                <Link href={`/admin/pembelian/${baris.nomor}`} className="text-primary hover:underline">
                  {baris.nomor}
                </Link>
              </TableCell>
              <TableCell className="hidden whitespace-normal sm:table-cell">{baris.namaSupplier}</TableCell>
              <TableCell className="text-right tabular-nums">{formatRupiah(baris.totalBiaya)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </KotakRincian>
  );
}

// [AI] prompt: "Buat halaman /admin/laporan/laba-bersih dengan filter bulan yang menghitung laba bersih sesuai AB-12, yaitu pembayaran diterima dikurangi pembelian bahan yang diterima dan pengeluaran operasional, masing-masing bisa ditelusuri ke daftar transaksinya."
//   Tugas 9 · Willy
export function RincianOperasional({ daftar }: { daftar: Rincian['operasional'] }) {
  return (
    <KotakRincian jumlah={daftar.length}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Tanggal</TableHead>
            <TableHead>Deskripsi</TableHead>
            <TableHead className="hidden sm:table-cell">Kategori</TableHead>
            <TableHead className="text-right">Nominal</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {daftar.length === 0 && <BarisKosong colSpan={4} pesan="Tidak ada pengeluaran operasional bulan ini." />}
          {daftar.map((baris) => (
            <TableRow key={baris.idPengeluaran}>
              <TableCell>{formatTanggal(baris.tanggal)}</TableCell>
              <TableCell className="whitespace-normal">
                <Link
                  href={`/admin/pengeluaran/${baris.idPengeluaran}/ubah`}
                  className="text-primary hover:underline"
                >
                  {baris.deskripsi}
                </Link>
              </TableCell>
              <TableCell className="hidden whitespace-normal sm:table-cell">
                {KATEGORI_PENGELUARAN[baris.kategori as KategoriPengeluaran] ?? baris.kategori}
              </TableCell>
              <TableCell className="text-right tabular-nums">{formatRupiah(baris.nominal)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </KotakRincian>
  );
}
