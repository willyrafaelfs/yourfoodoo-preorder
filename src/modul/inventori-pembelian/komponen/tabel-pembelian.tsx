import Link from 'next/link';
import { EyeIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { BarisKosong } from '@/components/umum/baris-kosong';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { formatTanggal } from '@/lib/util/waktu-wib';
import type { ambilDaftarPembelian } from '../queries';

// [AI] prompt: "Buat query daftar pembelian bahan dengan supplier, jumlah item, dan total, lalu halaman /admin/pembelian sesuai wireframe W-14 dengan filter jenis dan status."
//   Tugas 8 · Gerry
type PropsTabelPembelian = {
  daftar: Awaited<ReturnType<typeof ambilDaftarPembelian>>;
};

// [AI] prompt: "Buat query daftar pembelian bahan dengan supplier, jumlah item, dan total, lalu halaman /admin/pembelian sesuai wireframe W-14 dengan filter jenis dan status."
//   Tugas 8 · Gerry
function badgeStatusPembelian(status: string) {
  if (status === 'diterima') {
    return <Badge className="bg-sukses-latar text-sukses">Diterima</Badge>;
  }
  if (status === 'dipesan') {
    return <Badge variant="secondary">Dipesan</Badge>;
  }
  return (
    <Badge variant="outline" className="text-muted-foreground">
      Dibatalkan
    </Badge>
  );
}

// [AI] prompt: "Buat query daftar pembelian bahan dengan supplier, jumlah item, dan total, lalu halaman /admin/pembelian sesuai wireframe W-14 dengan filter jenis dan status."
//   Tugas 8 · Gerry
export function TabelPembelian({ daftar }: PropsTabelPembelian) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nomor</TableHead>
          <TableHead className="hidden sm:table-cell">Jenis</TableHead>
          <TableHead>Supplier</TableHead>
          <TableHead className="hidden md:table-cell">Tanggal</TableHead>
          <TableHead className="hidden md:table-cell">Cara terima</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="hidden sm:table-cell text-right">Item</TableHead>
          <TableHead className="text-right">Total biaya</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {daftar.length === 0 && <BarisKosong colSpan={9} />}
        {daftar.map((baris) => (
          <TableRow key={baris.idPembelian}>
            <TableCell className="align-top font-mono font-medium whitespace-nowrap">
              {baris.nomor}
              <div className="mt-0.5 font-sans text-xs font-normal text-muted-foreground md:hidden">
                {formatTanggal(baris.tanggal)}
              </div>
            </TableCell>
            <TableCell className="hidden align-top whitespace-nowrap sm:table-cell">
              <Badge variant="outline">
                {baris.jenis === 'po' ? 'PO' : 'Eceran'}
                {baris.caraTerima ? ` · ${baris.caraTerima}` : ''}
              </Badge>
            </TableCell>
            <TableCell className="align-top whitespace-normal">
              {baris.namaSupplier}
            </TableCell>
            <TableCell className="hidden align-top whitespace-nowrap md:table-cell">
              {formatTanggal(baris.tanggal)}
            </TableCell>
            <TableCell className="hidden align-top md:table-cell">
              {baris.caraTerima === 'ambil'
                ? 'Ambil sendiri'
                : baris.caraTerima === 'kirim'
                  ? 'Dikirim supplier'
                  : '—'}
            </TableCell>
            <TableCell className="align-top">{badgeStatusPembelian(baris.status)}</TableCell>
            <TableCell className="hidden text-right align-top tabular-nums sm:table-cell">
              {baris.jumlahItem}
            </TableCell>
            <TableCell className="text-right align-top font-medium tabular-nums whitespace-nowrap">
              {baris.status === 'diterima' ? formatRupiah(baris.totalBiaya) : '—'}
            </TableCell>
            <TableCell className="text-right align-top">
              <div className="flex justify-end gap-1">
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/admin/pembelian/${baris.nomor}`}>
                    <EyeIcon />
                    <span className="sr-only sm:not-sr-only">Detail</span>
                  </Link>
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
