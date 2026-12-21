import Link from 'next/link';
import { PencilIcon, PowerIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BadgeStatusAktif } from '@/components/umum/badge-status-aktif';
import { BarisKosong } from '@/components/umum/baris-kosong';
import { TombolHapus } from '@/components/umum/tombol-hapus';
import { hapusSupplier, ubahStatusSupplier } from '../actions';
import type { ambilDaftarSupplier } from '../queries';

// [AI] prompt: "boleh perbaiki dulu lalu commit"
type PropsTabelSupplierAktif = { daftar: Awaited<ReturnType<typeof ambilDaftarSupplier>> };

// [AI] prompt: "boleh perbaiki dulu lalu commit"
export function TabelSupplierAktif({ daftar }: PropsTabelSupplierAktif) {
  return (
    <Table>
      <TableHeader><TableRow>
        <TableHead>Nama toko</TableHead><TableHead className="hidden md:table-cell">Kontak</TableHead>
        <TableHead className="hidden sm:table-cell">No. HP</TableHead><TableHead>Status</TableHead>
        <TableHead className="text-right">Aksi</TableHead>
      </TableRow></TableHeader>
      <TableBody>
        {daftar.length === 0 && <BarisKosong colSpan={5} />}
        {daftar.map((supplier) => (
          <TableRow key={supplier.idSupplier}>
            <TableCell className="max-w-56 whitespace-normal">
              <div className="break-words font-medium">{supplier.namaToko}</div>
              {supplier.alamat && <div className="line-clamp-2 text-xs text-muted-foreground">{supplier.alamat}</div>}
              <div className="mt-1 text-xs text-muted-foreground">{supplier.jumlahBahanLangganan} bahan langganan</div>
            </TableCell>
            <TableCell className="hidden md:table-cell">{supplier.namaKontak ?? '—'}</TableCell>
            <TableCell className="hidden whitespace-nowrap sm:table-cell">{supplier.noHp ?? '—'}</TableCell>
            <TableCell><BadgeStatusAktif statusAktif={supplier.statusAktif} /></TableCell>
            <TableCell>
              <div className="flex min-w-max items-center justify-end gap-1">
                <Button variant="outline" size="icon-sm" aria-label={`Ubah supplier ${supplier.namaToko}`} title="Ubah" asChild>
                  <Link href={`/admin/supplier/${supplier.idSupplier}/ubah`}><PencilIcon /></Link>
                </Button>
                <form action={ubahStatusSupplier.bind(null, supplier.idSupplier, !supplier.statusAktif)}>
                  <Button variant="ghost" size="icon-sm" type="submit" aria-label={supplier.statusAktif ? 'Nonaktifkan supplier' : 'Aktifkan supplier'} title={supplier.statusAktif ? 'Nonaktifkan' : 'Aktifkan'}><PowerIcon /></Button>
                </form>
                <TombolHapus aksiHapus={hapusSupplier.bind(null, supplier.idSupplier)} namaData={`supplier "${supplier.namaToko}"`} />
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}