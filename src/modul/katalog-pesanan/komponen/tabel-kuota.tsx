import Link from 'next/link';
import { Pencil } from 'lucide-react';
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
import { formatTanggal } from '@/lib/util/waktu-wib';
import { hapusKuota } from '../actions';
import type { ambilDaftarKuota } from '../queries';

// [AI] prompt: "Buat query daftar kuota harian dengan jumlah terisi dan sisa yang dihitung dari pesanan aktif, lalu halaman /admin/kuota sesuai wireframe W-10 dengan filter bulan."
//   Tugas 8 · Jiyad
const NAMA_HARI_SINGKAT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

// [AI] prompt: "Buat query daftar kuota harian dengan jumlah terisi dan sisa yang dihitung dari pesanan aktif, lalu halaman /admin/kuota sesuai wireframe W-10 dengan filter bulan."
//   Tugas 8 · Jiyad
// Dihitung dengan UTC agar string DATE "YYYY-MM-DD" tidak bergeser hari karena zona waktu server.
function formatTanggalDenganHari(tanggal: string): string {
  const cocok = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tanggal);
  if (!cocok) return formatTanggal(tanggal);

  const [, tahun, bulan, hari] = cocok;
  const indeksHari = new Date(
    Date.UTC(Number(tahun), Number(bulan) - 1, Number(hari)),
  ).getUTCDay();
  return `${NAMA_HARI_SINGKAT[indeksHari]}, ${formatTanggal(tanggal)}`;
}

// [AI] prompt: "Buat query daftar kuota harian dengan jumlah terisi dan sisa yang dihitung dari pesanan aktif, lalu halaman /admin/kuota sesuai wireframe W-10 dengan filter bulan."
//   Tugas 8 · Jiyad
type PropsTabelKuota = {
  daftar: Awaited<ReturnType<typeof ambilDaftarKuota>>;
};

// [AI] prompt: "Buat query daftar kuota harian dengan jumlah terisi dan sisa yang dihitung dari pesanan aktif, lalu halaman /admin/kuota sesuai wireframe W-10 dengan filter bulan."
//   Tugas 8 · Jiyad
function BadgeStatusKuota({
  kapasitas,
  sisa,
}: {
  kapasitas: number;
  sisa: number;
}) {
  if (kapasitas === 0) {
    return <Badge variant="secondary">Tutup</Badge>;
  }
  if (sisa === 0) {
    return <Badge variant="destructive">Penuh</Badge>;
  }
  return (
    <Badge
      variant="outline"
      className="border-sukses/30 bg-sukses-latar text-sukses"
    >
      Tersedia
    </Badge>
  );
}

// [AI] prompt: "Buat query daftar kuota harian dengan jumlah terisi dan sisa yang dihitung dari pesanan aktif, lalu halaman /admin/kuota sesuai wireframe W-10 dengan filter bulan."
//   Tugas 8 · Jiyad
export function TabelKuota({ daftar }: PropsTabelKuota) {
  return (
    <div className="space-y-3">
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tanggal</TableHead>
              <TableHead className="text-right">Kapasitas</TableHead>
              <TableHead className="text-right">Terisi</TableHead>
              <TableHead className="text-right">Sisa</TableHead>
              <TableHead>Keterangan</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {daftar.length === 0 ? (
              <BarisKosong
                colSpan={7}
                pesan="Belum ada kuota harian untuk bulan ini."
              />
            ) : (
              daftar.map((item) => (
                <TableRow key={item.idKuota}>
                  <TableCell className="font-medium whitespace-nowrap">
                    {formatTanggalDenganHari(item.tanggal)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {item.kapasitas}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {item.terisi}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {item.sisa}
                  </TableCell>
                  <TableCell className="max-w-xs text-muted-foreground">
                    {item.keterangan ?? '—'}
                  </TableCell>
                  <TableCell>
                    <BadgeStatusKuota
                      kapasitas={item.kapasitas}
                      sisa={item.sisa}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/admin/kuota/${item.idKuota}/ubah`}>
                          <Pencil aria-hidden="true" />
                          Ubah
                        </Link>
                      </Button>
                      {/* [AI] prompt: "Tambahkan aksi hapus kuota harian dengan konfirmasi dan pesan yang jelas bila tanggal itu sudah punya pesanan." */}
                      {/*   Tugas 8 · Jiyad */}
                      <TombolHapus
                        aksiHapus={hapusKuota.bind(null, item.idKuota)}
                        namaData={`kuota ${formatTanggal(item.tanggal)}`}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs text-muted-foreground">
        Terisi = terkonfirmasi + diproduksi + siap + selesai + menunggu
        verifikasi + menunggu pembayaran yang belum lewat batas 24 jam.
      </p>
    </div>
  );
}
