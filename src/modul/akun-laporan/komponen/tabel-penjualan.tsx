import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarisKosong } from '@/components/umum/baris-kosong';
import { formatAngka } from '@/lib/util/format-angka';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { formatTanggal } from '@/lib/util/waktu-wib';
import type { ambilPenjualanPerRasa, ambilPenjualanPerTanggal, ambilTotalPenjualan } from '../queries-laporan';

// [AI] prompt: "Buat halaman /admin/laporan/penjualan dengan filter rentang tanggal ambil atau kirim, yang memakai query agregat COUNT, SUM, dan GROUP BY untuk jumlah pesanan, jumlah kue per rasa, dan nilai penjualan."
//   Tugas 9 · Willy
type Total = Awaited<ReturnType<typeof ambilTotalPenjualan>>;

// [AI] prompt: "Buat halaman /admin/laporan/penjualan dengan filter rentang tanggal ambil atau kirim, yang memakai query agregat COUNT, SUM, dan GROUP BY untuk jumlah pesanan, jumlah kue per rasa, dan nilai penjualan."
//   Tugas 9 · Willy
// Baris total diambil dari query total (SQL), bukan dijumlah ulang di sini, supaya satu sumber angka
// dipakai di kartu, tabel, dan nanti di CSV.
// Kolom "Pesanan" per rasa tidak dijumlah di baris total: satu pesanan bisa berisi beberapa rasa.
export function TabelPenjualanPerRasa({
  daftar,
  total,
}: {
  daftar: Awaited<ReturnType<typeof ambilPenjualanPerRasa>>;
  total: Total;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Rasa</TableHead>
          <TableHead className="text-right">Pesanan</TableHead>
          <TableHead className="text-right">Kue</TableHead>
          <TableHead className="text-right">Penjualan</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {daftar.length === 0 && <BarisKosong colSpan={4} pesan="Tidak ada kue terjual pada periode ini." />}
        {daftar.map((baris) => (
          <TableRow key={baris.idKue}>
            <TableCell className="whitespace-normal font-medium">{baris.namaKue}</TableCell>
            <TableCell className="text-right tabular-nums">{formatAngka(baris.jumlahPesanan)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatAngka(baris.jumlahKue)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatRupiah(baris.nilaiPenjualan)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      {daftar.length > 0 && (
        <TableFooter>
          <TableRow>
            <TableCell>Total</TableCell>
            <TableCell />
            <TableCell className="text-right tabular-nums">{formatAngka(total.jumlahKue)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatRupiah(total.nilaiPenjualan)}</TableCell>
          </TableRow>
        </TableFooter>
      )}
    </Table>
  );
}

// [AI] prompt: "Buat halaman /admin/laporan/penjualan dengan filter rentang tanggal ambil atau kirim, yang memakai query agregat COUNT, SUM, dan GROUP BY untuk jumlah pesanan, jumlah kue per rasa, dan nilai penjualan."
//   Tugas 9 · Willy
// Ongkir ditampilkan di kolom tersendiri agar admin bisa mencocokkan dengan total yang dibayar pelanggan
// (penjualan + ongkir), tanpa ongkir ikut terhitung sebagai penjualan. Di layar HP kolom ini disembunyikan;
// total ongkir tetap terlihat di kartu Penjualan.
export function TabelPenjualanPerTanggal({
  daftar,
  total,
}: {
  daftar: Awaited<ReturnType<typeof ambilPenjualanPerTanggal>>;
  total: Total;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Tanggal</TableHead>
          <TableHead className="text-right">Pesanan</TableHead>
          <TableHead className="text-right">Penjualan</TableHead>
          <TableHead className="hidden text-right sm:table-cell">Ongkir</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {daftar.length === 0 && <BarisKosong colSpan={4} pesan="Tidak ada pesanan pada periode ini." />}
        {daftar.map((baris) => (
          <TableRow key={baris.tanggal}>
            <TableCell className="whitespace-normal">{formatTanggal(baris.tanggal)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatAngka(baris.jumlahPesanan)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatRupiah(baris.nilaiPenjualan)}</TableCell>
            <TableCell className="hidden text-right tabular-nums sm:table-cell">{formatRupiah(baris.ongkir)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      {daftar.length > 0 && (
        <TableFooter>
          <TableRow>
            <TableCell>Total</TableCell>
            <TableCell className="text-right tabular-nums">{formatAngka(total.jumlahPesanan)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatRupiah(total.nilaiPenjualan)}</TableCell>
            <TableCell className="hidden text-right tabular-nums sm:table-cell">{formatRupiah(total.ongkir)}</TableCell>
          </TableRow>
        </TableFooter>
      )}
    </Table>
  );
}
