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
import { cn } from '@/lib/utils';
import { hapusBahan, ubahStatusBahan } from '../actions';
import type { ambilStokDanSaranBahan } from '../queries';
import { LABEL_JENIS_BAHAN, type JenisBahan } from '../validasi';

// [AI] prompt: "Hitung kebutuhan bahan dari pesanan terkonfirmasi yang belum diproduksi, lalu tampilkan stok tersedia, peringatan stok minimum, dan saran beli yang dibulatkan ke atas ke kelipatan beli di halaman bahan baku sesuai AB-08 dan AB-09."
//   Tugas 9 · Gerry
type PropsTabelBahan = {
  daftar: Awaited<ReturnType<typeof ambilStokDanSaranBahan>>;
};

// [AI] prompt: "tolong kamu perbaiki tampilan tabel saya pada fitur bahan baku dan suplier,  kayakk namanya terlalu panjang dan pada tabel aksi jugaa kayak tidak idela tumpang tindih gituu karna terlalu panjang dan kebanyakan tabelnya, buat agar tetap ideal dan mudah dipahami"
// Tugas 7 · Gerry
// [AI] prompt: "Hitung kebutuhan bahan dari pesanan terkonfirmasi yang belum diproduksi, lalu tampilkan stok tersedia, peringatan stok minimum, dan saran beli yang dibulatkan ke atas ke kelipatan beli di halaman bahan baku sesuai AB-08 dan AB-09."
//   Tugas 9 · Gerry
// Kolom mengikuti W-12: Stok, Kebutuhan, Tersedia, Minimum, Saran beli. Di HP hanya kolom terpenting
// (bahan, tersedia, aksi) yang tampil; stok, minimum, dan saran beli tetap terbaca di bawah nama bahan.
// Peringatan dan saran hanya untuk bahan aktif, karena bahan nonaktif tidak dibeli lagi.
export function TabelBahan({ daftar }: PropsTabelBahan) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nama bahan</TableHead>
          <TableHead className="hidden text-right md:table-cell">Stok</TableHead>
          <TableHead className="hidden text-right lg:table-cell">Kebutuhan</TableHead>
          <TableHead className="text-right">Tersedia</TableHead>
          <TableHead className="hidden text-right md:table-cell">Minimum</TableHead>
          <TableHead className="hidden text-right sm:table-cell">Saran beli</TableHead>
          <TableHead className="hidden xl:table-cell">Supplier langganan</TableHead>
          <TableHead className="hidden text-right 2xl:table-cell">Harga terakhir</TableHead>
          <TableHead className="hidden sm:table-cell">Status</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {daftar.length === 0 && <BarisKosong colSpan={10} />}
        {daftar.map((item) => {
          const peringatan = item.statusAktif && item.perluPeringatan;
          const saran = item.statusAktif ? Number(item.saranBeli) : 0;
          const labelJenis =
            LABEL_JENIS_BAHAN[item.jenis as JenisBahan] ?? item.jenis;

          return (
            <TableRow key={item.idBahan} className={cn(peringatan && 'bg-accent hover:bg-accent')}>
              <TableCell className="max-w-40 align-top whitespace-normal sm:max-w-56">
                <div className="break-words font-medium">{item.namaBahan}</div>
                <div className="mt-1 text-xs text-muted-foreground">{labelJenis}</div>
                <div className="mt-1 text-xs text-muted-foreground md:hidden">
                  Stok {formatAngka(item.stokSaatIni)} · min {formatAngka(item.stokMinimum)} {item.satuan}
                </div>
                {saran > 0 && (
                  <div className="mt-1 text-xs font-semibold sm:hidden">
                    Saran beli {formatAngka(item.saranBeli)} {item.satuan}
                  </div>
                )}
                {peringatan && (
                  <div className="mt-1">
                    <Badge variant="destructive">Di bawah minimum</Badge>
                  </div>
                )}
              </TableCell>
              <TableCell className="hidden text-right align-top tabular-nums whitespace-nowrap md:table-cell">
                {formatAngka(item.stokSaatIni)} {item.satuan}
              </TableCell>
              <TableCell className="hidden text-right align-top tabular-nums whitespace-nowrap lg:table-cell">
                {Number(item.kebutuhan) > 0 ? `${formatAngka(item.kebutuhan)} ${item.satuan}` : '—'}
              </TableCell>
              <TableCell
                className={cn(
                  'text-right align-top tabular-nums whitespace-nowrap',
                  peringatan && 'font-semibold',
                  Number(item.tersedia) < 0 && 'text-destructive',
                )}
              >
                {formatAngka(item.tersedia)} {item.satuan}
              </TableCell>
              <TableCell className="hidden text-right align-top tabular-nums whitespace-nowrap md:table-cell">
                {formatAngka(item.stokMinimum)} {item.satuan}
              </TableCell>
              <TableCell className="hidden text-right align-top tabular-nums whitespace-nowrap sm:table-cell">
                {saran > 0 ? (
                  <span className="font-semibold">{formatAngka(item.saranBeli)} {item.satuan}</span>
                ) : (
                  '—'
                )}
              </TableCell>
              <TableCell className="hidden align-top whitespace-normal xl:table-cell">
                {item.namaSupplier ?? (
                  <span className="text-muted-foreground">Beli eceran</span>
                )}
              </TableCell>
              <TableCell className="hidden text-right align-top tabular-nums 2xl:table-cell">
                {item.hargaSatuanTerakhir !== null
                  ? formatRupiah(item.hargaSatuanTerakhir)
                  : '—'}
              </TableCell>
              <TableCell className="hidden align-top sm:table-cell">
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
