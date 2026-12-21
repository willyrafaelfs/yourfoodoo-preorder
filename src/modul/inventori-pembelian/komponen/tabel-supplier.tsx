import Link from 'next/link';
import { PencilIcon, PowerIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { BadgeStatusAktif } from '@/components/umum/badge-status-aktif';
import { BarisKosong } from '@/components/umum/baris-kosong';
import { TombolHapus } from '@/components/umum/tombol-hapus';
import { hapusSupplier, ubahStatusSupplier } from '../actions';
import type { ambilDaftarSupplier } from '../queries';

type PropsTabelSupplier = {
  daftar: Awaited<ReturnType<typeof ambilDaftarSupplier>>;
};

// [AI] prompt: "tolong kamu perbaiki tampilan tabel saya pada fitur bahan baku dan suplier,  kayakk namanya terlalu panjang dan pada tabel aksi jugaa kayak tidak idela tumpang tindih gituu karna terlalu panjang dan kebanyakan tabelnya, buat agar tetap ideal dan mudah dipahami"
// Tugas 7 · Gerry
export function TabelSupplier({ daftar }: PropsTabelSupplier) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nama toko</TableHead>
          <TableHead className="hidden md:table-cell">Kontak</TableHead>
          <TableHead className="hidden sm:table-cell">No. HP</TableHead>
          <TableHead className="hidden lg:table-cell">Barang dipasok</TableHead>
          <TableHead className="hidden text-right md:table-cell">Bahan langganan</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {daftar.length === 0 && <BarisKosong colSpan={7} />}
        {daftar.map((item) => (
          <TableRow key={item.idSupplier}>
            <TableCell className="max-w-40 align-top whitespace-normal sm:max-w-56">
              <div className="break-words font-medium">{item.namaToko}</div>
              {item.alamat && (
                <div className="line-clamp-2 break-words text-xs text-muted-foreground">{item.alamat}</div>
              )}
              <div className="mt-1 text-xs text-muted-foreground sm:hidden">
                {item.namaKontak ?? '—'} &middot; {item.noHp ?? '—'}
              </div>
            </TableCell>
            <TableCell className="hidden align-top md:table-cell">
              {item.namaKontak ?? '—'}
            </TableCell>
            <TableCell className="hidden align-top whitespace-nowrap sm:table-cell">
              {item.noHp ?? '—'}
            </TableCell>
            <TableCell className="hidden align-top whitespace-normal lg:table-cell">
              {item.barangDipasok ?? '—'}
            </TableCell>
            <TableCell className="hidden text-right align-top tabular-nums md:table-cell">
              {item.jumlahBahanLangganan}
            </TableCell>
            <TableCell className="align-top">
              <BadgeStatusAktif statusAktif={item.statusAktif} />
            </TableCell>
            <TableCell className="align-top">
              <div className="flex min-w-max items-center justify-end gap-1">
                <Button variant="outline" size="icon-sm" aria-label={`Ubah supplier ${item.namaToko}`} title="Ubah" asChild>
                  <Link href={`/admin/supplier/${item.idSupplier}/ubah`}>
                    <PencilIcon />
                  </Link>
                </Button>
                <form
                  action={ubahStatusSupplier.bind(
                    null,
                    item.idSupplier,
                    !item.statusAktif,
                  )}
                >
                  <Button variant="ghost" size="icon-sm" type="submit" aria-label={item.statusAktif ? 'Nonaktifkan supplier' : 'Aktifkan supplier'} title={item.statusAktif ? 'Nonaktifkan' : 'Aktifkan'}>
                    <PowerIcon />
                    <span className="sr-only">{item.statusAktif ? 'Nonaktifkan' : 'Aktifkan'}</span>
                  </Button>
                </form>
                <TombolHapus
                  aksiHapus={hapusSupplier.bind(null, item.idSupplier)}
                  namaData={`supplier "${item.namaToko}"`}
                />
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
