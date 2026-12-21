import Link from 'next/link';
import { PencilIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { BarisKosong } from '@/components/umum/baris-kosong';
import { TombolHapus } from '@/components/umum/tombol-hapus';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { formatTanggal } from '@/lib/util/waktu-wib';
import { hapusPengeluaran } from '../actions';
import type { ambilDaftarPengeluaran, ambilRingkasanPengeluaran } from '../queries';

// [AI] prompt: "Buat query pembaca pengeluaran operasional dengan filter bulan dan kategori beserta ringkasan jumlah dan totalnya, lalu halaman daftar di /admin/pengeluaran sesuai wireframe W-16."
const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

// [AI] prompt: "Buat query pembaca pengeluaran operasional dengan filter bulan dan kategori beserta ringkasan jumlah dan totalnya, lalu halaman daftar di /admin/pengeluaran sesuai wireframe W-16."
// "2026-10" → "Oktober 2026", untuk baris total seperti di wireframe ("Total November").
export function formatNamaBulan(bulan: string): string {
  const [tahun, nomorBulan] = bulan.split('-');
  return `${NAMA_BULAN[Number(nomorBulan) - 1]} ${tahun}`;
}

// [AI] prompt: "Buat query pembaca pengeluaran operasional dengan filter bulan dan kategori beserta ringkasan jumlah dan totalnya, lalu halaman daftar di /admin/pengeluaran sesuai wireframe W-16."
// Label pendek untuk badge di tabel; label panjang (dengan contoh) dipakai di form dan filter.
const LABEL_BADGE_KATEGORI: Record<string, string> = {
  utilitas: 'Utilitas',
  transportasi: 'Transportasi',
};

// [AI] prompt: "Buat query pembaca pengeluaran operasional dengan filter bulan dan kategori beserta ringkasan jumlah dan totalnya, lalu halaman daftar di /admin/pengeluaran sesuai wireframe W-16."
type PropsTabelPengeluaran = {
  daftar: Awaited<ReturnType<typeof ambilDaftarPengeluaran>>;
  ringkasan: Awaited<ReturnType<typeof ambilRingkasanPengeluaran>>;
  bulan: string;
};

// [AI] prompt: "Buat query pembaca pengeluaran operasional dengan filter bulan dan kategori beserta ringkasan jumlah dan totalnya, lalu halaman daftar di /admin/pengeluaran sesuai wireframe W-16."
// Baris total di bawah tabel memakai hasil COUNT dan SUM dari basis data (ambilRingkasanPengeluaran),
// bukan menjumlahkan `daftar` di sini.
export function TabelPengeluaran({ daftar, ringkasan, bulan }: PropsTabelPengeluaran) {
  return (
    // Di layar HP kolom Kategori dan Dicatat oleh disembunyikan (badge kategori pindah ke bawah
    // deskripsi), agar Tanggal, Deskripsi, dan Nominal tetap terlihat tanpa menggeser tabel.
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Tanggal</TableHead>
          <TableHead className="hidden sm:table-cell">Kategori</TableHead>
          <TableHead>Deskripsi</TableHead>
          <TableHead className="text-right">Nominal</TableHead>
          <TableHead className="hidden md:table-cell">Dicatat oleh</TableHead>
          {/* [AI] prompt: "Buat halaman /admin/pengeluaran/[id]/ubah yang memuat data pengeluaran dari basis data ke form, serta Server Action ubahPengeluaran." */}
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {daftar.length === 0 && <BarisKosong colSpan={6} />}
        {daftar.map((baris) => {
          const badgeKategori = (
            <Badge variant={baris.kategori === 'utilitas' ? 'secondary' : 'outline'}>
              {LABEL_BADGE_KATEGORI[baris.kategori] ?? baris.kategori}
            </Badge>
          );
          return (
            <TableRow key={baris.idPengeluaran}>
              <TableCell className="align-top whitespace-nowrap">{formatTanggal(baris.tanggal)}</TableCell>
              <TableCell className="hidden align-top sm:table-cell">{badgeKategori}</TableCell>
              <TableCell className="align-top whitespace-normal sm:min-w-56">
                {baris.deskripsi}
                <div className="mt-1 sm:hidden">{badgeKategori}</div>
              </TableCell>
              <TableCell className="text-right align-top tabular-nums">{formatRupiah(baris.nominal)}</TableCell>
              <TableCell className="hidden align-top text-muted-foreground md:table-cell">
                {baris.namaPencatat}
              </TableCell>
              {/* [AI] prompt: "Buat halaman /admin/pengeluaran/[id]/ubah yang memuat data pengeluaran dari basis data ke form, serta Server Action ubahPengeluaran." */}
              {/* Di HP hanya ikon pensil; teks "Ubah" tetap dibaca pembaca layar lewat sr-only. */}
              <TableCell className="text-right align-top">
                <div className="flex flex-col items-end gap-1 sm:flex-row sm:justify-end">
                  <Button variant="ghost" size="sm" asChild>
                    <Link href={`/admin/pengeluaran/${baris.idPengeluaran}/ubah`}>
                      <PencilIcon />
                      <span className="sr-only sm:not-sr-only">Ubah</span>
                    </Link>
                  </Button>
                  {/* [AI] prompt: "Tambahkan aksi hapus pengeluaran operasional dengan dialog konfirmasi yang memperbarui daftar dan total setelah berhasil." */}
                  {/* bind mengikat id baris ini; namaData muncul di judul dialog agar admin yakin data mana yang dihapus. */}
                  <TombolHapus
                    aksiHapus={hapusPengeluaran.bind(null, baris.idPengeluaran)}
                    namaData={`pengeluaran "${baris.deskripsi}" (${formatRupiah(baris.nominal)})`}
                  />
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
      <TableFooter>
        <TableRow>
          {/* Label total menempati 2 kolom di HP (Tanggal, Deskripsi) dan 3 kolom di layar lebar. */}
          <TableCell colSpan={2} className="font-semibold whitespace-normal sm:hidden">
            Total {formatNamaBulan(bulan)}
            <span className="block font-normal text-muted-foreground">{ringkasan.jumlahTransaksi} transaksi</span>
          </TableCell>
          <TableCell colSpan={3} className="hidden font-semibold sm:table-cell">
            Total {formatNamaBulan(bulan)}
            <span className="ml-2 font-normal text-muted-foreground">({ringkasan.jumlahTransaksi} transaksi)</span>
          </TableCell>
          <TableCell className="text-right align-top font-semibold tabular-nums">
            {formatRupiah(ringkasan.totalNominal)}
          </TableCell>
          <TableCell className="hidden md:table-cell" />
          <TableCell />
        </TableRow>
      </TableFooter>
    </Table>
  );
}
