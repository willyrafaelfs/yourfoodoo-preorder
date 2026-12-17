import Link from 'next/link';
import { PencilIcon, PowerIcon } from 'lucide-react';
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
import { BadgeStatusAktif } from '@/components/umum/badge-status-aktif';
import { BarisKosong } from '@/components/umum/baris-kosong';
import { TombolHapus } from '@/components/umum/tombol-hapus';
import { formatAngka } from '@/lib/util/format-angka';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { hapusBahan, ubahStatusBahan } from '../actions';
import type { ambilDaftarBahan } from '../queries';
import { LABEL_JENIS_BAHAN, type JenisBahan } from '../validasi';

type PropsTabelBahan = {
  daftar: Awaited<ReturnType<typeof ambilDaftarBahan>>;
};

// [AI] prompt: "tolong kamu perbaiki tampilan tabel saya pada fitur bahan baku dan suplier,  kayakk namanya terlalu panjang dan pada tabel aksi jugaa kayak tidak idela tumpang tindih gituu karna terlalu panjang dan kebanyakan tabelnya, buat agar tetap ideal dan mudah dipahami"
// Tugas 7 · Gerry
export function TabelBahan({ daftar }: PropsTabelBahan) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nama bahan</TableHead>
          <TableHead className="hidden sm:table-cell">Jenis</TableHead>
          <TableHead className="text-right">Stok saat ini</TableHead>
          <TableHead className="hidden text-right md:table-cell">Stok minimum</TableHead>
          <TableHead className="hidden lg:table-cell">Tersedia &amp; saran beli</TableHead>
          <TableHead className="hidden md:table-cell">Supplier langganan</TableHead>
          <TableHead className="hidden xl:table-cell text-right">Harga terakhir</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {daftar.length === 0 && <BarisKosong colSpan={9} />}
        {daftar.map((item) => {
          const diBawahMinimum =
            Number(item.stokSaatIni) <= Number(item.stokMinimum);
          const labelJenis =
            LABEL_JENIS_BAHAN[item.jenis as JenisBahan] ?? item.jenis;

          return (
            <TableRow key={item.idBahan}>
              <TableCell className="max-w-40 align-top whitespace-normal sm:max-w-56">
                <div className="break-words font-medium">{item.namaBahan}</div>
                {diBawahMinimum && (
                  <div className="mt-1">
                    <Badge variant="destructive">Di bawah minimum</Badge>
                  </div>
                )}
                <div className="mt-1 text-xs text-muted-foreground sm:hidden">
                  {labelJenis}
                </div>
              </TableCell>
              <TableCell className="hidden align-top sm:table-cell">
                <Badge variant="secondary">{labelJenis}</Badge>
              </TableCell>
              <TableCell className="hidden text-right align-top tabular-nums whitespace-nowrap md:table-cell">
                {formatAngka(item.stokSaatIni)} {item.satuan}
              </TableCell>
              <TableCell className="text-right align-top tabular-nums whitespace-nowrap">
                {formatAngka(item.stokMinimum)} {item.satuan}
              </TableCell>
              <TableCell className="hidden align-top text-xs text-muted-foreground lg:table-cell">
                Menyusul (tahap 2)
              </TableCell>
              <TableCell className="hidden align-top whitespace-normal md:table-cell">
                {item.namaSupplier ?? (
                  <span className="text-muted-foreground">Beli eceran</span>
                )}
              </TableCell>
              <TableCell className="hidden text-right align-top tabular-nums xl:table-cell">
                {item.hargaSatuanTerakhir !== null
                  ? formatRupiah(item.hargaSatuanTerakhir)
                  : '—'}
              </TableCell>
              <TableCell className="align-top">
                <BadgeStatusAktif statusAktif={item.statusAktif} />
              </TableCell>
              <TableCell className="align-top">
                <div className="flex min-w-max items-center justify-end gap-1">
                  <Button variant="outline" size="icon-sm" aria-label={`Ubah bahan ${item.namaBahan}`} title="Ubah" asChild>
                    <Link href={`/admin/bahan/${item.idBahan}/ubah`}>
                      <PencilIcon />
                    </Link>
                  </Button>
                  <form
                    action={ubahStatusBahan.bind(
                      null,
                      item.idBahan,
                      !item.statusAktif,
                    )}
                  >
                    <Button variant="ghost" size="icon-sm" type="submit" aria-label={item.statusAktif ? 'Nonaktifkan bahan' : 'Aktifkan bahan'} title={item.statusAktif ? 'Nonaktifkan' : 'Aktifkan'}>
                      <PowerIcon />
                      <span className="sr-only">{item.statusAktif ? 'Nonaktifkan' : 'Aktifkan'}</span>
                    </Button>
                  </form>
                  <TombolHapus
                    aksiHapus={hapusBahan.bind(null, item.idBahan)}
                    namaData={`bahan "${item.namaBahan}"`}
                  />
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
