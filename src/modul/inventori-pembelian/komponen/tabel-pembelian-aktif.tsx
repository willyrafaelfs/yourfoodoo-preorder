import Link from 'next/link';
import { EyeIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarisKosong } from '@/components/umum/baris-kosong';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { formatTanggal } from '@/lib/util/waktu-wib';
import type { ambilDaftarPembelian } from '../queries';

// [AI] prompt: "boleh perbaiki dulu lalu commit"
type PropsTabelPembelianAktif = { daftar: Awaited<ReturnType<typeof ambilDaftarPembelian>> };

// [AI] prompt: "boleh perbaiki dulu lalu commit"
export function TabelPembelianAktif({ daftar }: PropsTabelPembelianAktif) {
  return (
    <Table>
      <TableHeader><TableRow>
        <TableHead>Nomor</TableHead><TableHead>Supplier</TableHead>
        <TableHead className="hidden sm:table-cell">Jenis</TableHead>
        <TableHead className="hidden md:table-cell">Tanggal</TableHead>
        <TableHead>Status</TableHead><TableHead className="text-right">Total</TableHead>
        <TableHead className="text-right">Aksi</TableHead>
      </TableRow></TableHeader>
      <TableBody>
        {daftar.length === 0 && <BarisKosong colSpan={7} />}
        {daftar.map((pembelian) => (
          <TableRow key={pembelian.idPembelian}>
            <TableCell className="font-mono font-medium">{pembelian.nomor}<div className="mt-1 text-xs text-muted-foreground md:hidden">{formatTanggal(pembelian.tanggal)}</div></TableCell>
            <TableCell className="max-w-48 whitespace-normal">{pembelian.namaSupplier}</TableCell>
            <TableCell className="hidden sm:table-cell"><Badge variant="outline">{pembelian.jenis === 'po' ? 'PO' : 'Eceran'}</Badge></TableCell>
            <TableCell className="hidden whitespace-nowrap md:table-cell">{formatTanggal(pembelian.tanggal)}</TableCell>
            <TableCell><Badge variant={pembelian.status === 'diterima' ? 'default' : pembelian.status === 'dipesan' ? 'secondary' : 'outline'}>{pembelian.status === 'diterima' ? 'Diterima' : pembelian.status === 'dipesan' ? 'Dipesan' : 'Dibatalkan'}</Badge></TableCell>
            <TableCell className="whitespace-nowrap text-right tabular-nums">{formatRupiah(pembelian.totalBiaya)}</TableCell>
            <TableCell>
              <div className="flex justify-end">
                <Button variant="outline" size="icon-sm" aria-label={`Lihat pembelian ${pembelian.nomor}`} title="Lihat detail" asChild>
                  <Link href={`/admin/pembelian/${pembelian.nomor}`}><EyeIcon /></Link>
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}