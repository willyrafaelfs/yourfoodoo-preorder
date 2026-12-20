import { Badge } from '@/components/ui/badge';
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
import { formatTanggal, formatWaktu } from '@/lib/util/waktu-wib';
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
function BadgeStatusVerifikasi({ status }: { status: StatusVerifikasi }) {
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
};

// [AI] prompt: "Buat query daftar pembayaran dengan pesanan, pelanggan, dan pemverifikasi, lalu halaman /admin/verifikasi sesuai wireframe W-09 dengan filter status verifikasi."
//   Tugas 8 · Adelio
// Di HP, kolom tambahan disembunyikan dan isinya pindah ke bawah kode pesanan agar tabel tidak perlu digeser.
export function TabelPembayaran({ daftar, pesanKosong }: PropsTabelPembayaran) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Pesanan</TableHead>
          <TableHead className="hidden sm:table-cell">Dilaporkan</TableHead>
          <TableHead className="hidden lg:table-cell">Ambil/kirim</TableHead>
          <TableHead className="hidden sm:table-cell">Jenis</TableHead>
          <TableHead className="text-right">Nominal</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="hidden lg:table-cell">Diverifikasi oleh</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {daftar.length === 0 && <BarisKosong colSpan={7} pesan={pesanKosong} />}
        {daftar.map((baris) => {
          const labelJenis = LABEL_JENIS_PEMBAYARAN[baris.jenis as JenisPembayaran];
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
              </TableCell>
              <TableCell className="align-top">
                <BadgeStatusVerifikasi status={baris.statusVerifikasi as StatusVerifikasi} />
              </TableCell>
              <TableCell className="hidden align-top whitespace-normal text-muted-foreground lg:table-cell">
                {baris.namaPemverifikasi ?? '—'}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
