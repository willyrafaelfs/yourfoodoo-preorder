import Link from 'next/link';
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
import { TombolHapus } from '@/components/umum/tombol-hapus';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { formatTanggal, formatWaktu } from '@/lib/util/waktu-wib';
import { hapusPembayaran } from '../actions';
import type { ambilDaftarPembayaran } from '../queries';
import {
  LABEL_JENIS_PEMBAYARAN,
  LABEL_STATUS_VERIFIKASI,
  type JenisPembayaran,
  type StatusVerifikasi,
} from '../validasi';

// [AI] prompt: "Buat query daftar pembayaran dengan pesanan, pelanggan, dan pemverifikasi, lalu halaman /admin/verifikasi sesuai wireframe W-09 dengan filter status verifikasi."
//   Tugas 8 · Adelio
// Kolomnya VARCHAR, tetapi isinya dijamin ck_bayar_status dan ck_bayar_jenis, jadi aman dianggap bertipe khusus.
export function BadgeStatusVerifikasi({ status }: { status: StatusVerifikasi }) {
  const label = LABEL_STATUS_VERIFIKASI[status];
  if (status === 'diterima') return <Badge className="bg-sukses-latar text-sukses">{label}</Badge>;
  if (status === 'ditolak') return <Badge variant="destructive">{label}</Badge>;
  return <Badge variant={status === 'menunggu' ? 'secondary' : 'outline'}>{label}</Badge>;
}

// [AI] prompt: "Buat query daftar pembayaran dengan pesanan, pelanggan, dan pemverifikasi, lalu halaman /admin/verifikasi sesuai wireframe W-09 dengan filter status verifikasi."
//   Tugas 8 · Adelio
type PropsTabelPembayaran = {
  daftar: Awaited<ReturnType<typeof ambilDaftarPembayaran>>;
  pesanKosong: string;
  kueri: string; // filter yang sedang dipakai, dibawa serta oleh tautan pop-up
};

// [AI] prompt: "Buat query daftar pembayaran dengan pesanan, pelanggan, dan pemverifikasi, lalu halaman /admin/verifikasi sesuai wireframe W-09 dengan filter status verifikasi."
//   Tugas 8 · Adelio
// Di HP, kolom tambahan disembunyikan dan isinya pindah ke bawah kode pesanan dan nominal agar tabel tidak perlu digeser.
export function TabelPembayaran({ daftar, pesanKosong, kueri }: PropsTabelPembayaran) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Pesanan</TableHead>
          <TableHead className="hidden sm:table-cell">Dilaporkan</TableHead>
          <TableHead className="hidden lg:table-cell">Ambil/kirim</TableHead>
          <TableHead className="hidden sm:table-cell">Jenis</TableHead>
          <TableHead className="text-right">Nominal</TableHead>
          <TableHead className="hidden sm:table-cell">Status</TableHead>
          <TableHead className="hidden lg:table-cell">Diverifikasi oleh</TableHead>
          {/* [AI] prompt: "Buat halaman /admin/verifikasi/[id] dengan pilihan terima atau tolak beserta catatan, Server Action verifikasiPembayaran yang mengubah status pembayaran dan pesanan dalam satu transaksi, serta aksi hapus untuk laporan yang masih menunggu." */}
          {/*   Tugas 8 · Adelio */}
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {daftar.length === 0 && <BarisKosong colSpan={8} pesan={pesanKosong} />}
        {daftar.map((baris) => {
          const labelJenis = LABEL_JENIS_PEMBAYARAN[baris.jenis as JenisPembayaran];
          const badgeStatus = <BadgeStatusVerifikasi status={baris.statusVerifikasi as StatusVerifikasi} />;
          return (
            <TableRow key={baris.idPembayaran}>
              <TableCell className="align-top whitespace-normal">
                <span className="font-mono font-medium whitespace-nowrap">{baris.kodePesanan}</span>
                <div className="text-muted-foreground">{baris.namaPelanggan}</div>
                <div className="mt-0.5 text-xs text-muted-foreground sm:hidden">
                  {labelJenis} · {formatWaktu(baris.waktuLapor)}
                </div>
              </TableCell>
              <TableCell className="hidden align-top whitespace-normal sm:table-cell">
                {formatWaktu(baris.waktuLapor)}
              </TableCell>
              <TableCell className="hidden align-top lg:table-cell">
                {formatTanggal(baris.tanggal)}
                <div className="text-xs text-muted-foreground">
                  {baris.metodeTerima === 'kirim' ? 'Dikirim' : 'Ambil sendiri'}
                </div>
              </TableCell>
              <TableCell className="hidden align-top sm:table-cell">{labelJenis}</TableCell>
              <TableCell className="text-right align-top font-medium tabular-nums">
                {formatRupiah(baris.nominal)}
                <div className="mt-1 sm:hidden">{badgeStatus}</div>
              </TableCell>
              <TableCell className="hidden align-top sm:table-cell">{badgeStatus}</TableCell>
              <TableCell className="hidden align-top whitespace-normal text-muted-foreground lg:table-cell">
                {baris.namaPemverifikasi ?? '—'}
              </TableCell>
              {/* [AI] prompt: "Buat halaman /admin/verifikasi/[id] dengan pilihan terima atau tolak beserta catatan, Server Action verifikasiPembayaran yang mengubah status pembayaran dan pesanan dalam satu transaksi, serta aksi hapus untuk laporan yang masih menunggu." */}
              {/*   Tugas 8 · Adelio */}
              <TableCell className="text-right align-top">
                <div className="flex flex-col items-end gap-1 sm:flex-row sm:justify-end">
                  {/* [AI] prompt: "Buat komponen DialogDetail yang dibuka lewat parameter ?detail= di URL, pakai di halaman /admin/pesanan dan /admin/verifikasi untuk menampilkan komponen rincian yang sudah ada tanpa pindah halaman dan tanpa kehilangan filter, lalu isi otomatis kode pesanan di form Catat laporan bayar dari parameter ?kode=." */}
                  {/*   Revisi dosen · Willy */}
                  <Button variant={baris.statusVerifikasi === 'menunggu' ? 'default' : 'ghost'} size="sm" asChild>
                    <Link href={`?${kueri}&detail=${baris.idPembayaran}`} scroll={false}>
                      Detail
                    </Link>
                  </Button>
                  {baris.statusVerifikasi === 'menunggu' && (
                    <TombolHapus
                      aksiHapus={hapusPembayaran.bind(null, baris.idPembayaran)}
                      namaData={`laporan ${labelJenis} ${baris.kodePesanan} (${formatRupiah(baris.nominal)})`}
                    />
                  )}
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
