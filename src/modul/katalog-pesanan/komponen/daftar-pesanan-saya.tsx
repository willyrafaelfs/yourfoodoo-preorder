import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { formatTanggal, formatWaktu } from '@/lib/util/waktu-wib';
import { formatSisaWaktu, LABEL_STATUS_PEMBAYARAN, LABEL_STATUS_PESANAN, pesananKedaluwarsa } from '../label-status';
import type { ambilPesananSaya } from '../queries';

// [AI] prompt: "Buat halaman /pesanan yang menampilkan pesanan milik pelanggan yang sedang masuk saja, dengan kode, tanggal, isi, total, status pesanan, status pembayaran, dan sisa waktu bayar untuk pesanan yang belum dibayar."
//   Tugas 9 · Jiyad
// Satu kartu per pesanan; seluruh kartu menaut ke halaman detail (W-05).
export function DaftarPesananSaya({ daftar }: { daftar: Awaited<ReturnType<typeof ambilPesananSaya>> }) {
  const sekarang = new Date();

  return (
    <ul className="grid gap-3">
      {daftar.map((item) => {
        const kedaluwarsa = pesananKedaluwarsa(item.statusPesanan, item.batasBayar, sekarang);
        const menungguBayar = item.statusPesanan === 'menunggu_pembayaran' && !kedaluwarsa;
        return (
          <li key={item.kodePesanan}>
            <Link
              href={`/pesanan/${item.kodePesanan}`}
              className="block rounded-lg border bg-card p-4 hover:bg-accent/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">{item.kodePesanan}</span>
                <Badge variant={kedaluwarsa || item.statusPesanan === 'dibatalkan' ? 'destructive' : 'secondary'}>
                  {kedaluwarsa ? 'Kedaluwarsa' : (LABEL_STATUS_PESANAN[item.statusPesanan] ?? item.statusPesanan)}
                </Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {item.metodeTerima === 'kirim' ? 'Dikirim' : 'Ambil'} · {formatTanggal(item.tanggal)} · {formatRupiah(item.total)}
              </p>
              <p className="mt-1 text-sm">{item.isi}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Pembayaran: {LABEL_STATUS_PEMBAYARAN[item.statusPembayaran] ?? item.statusPembayaran}
              </p>
              {menungguBayar && (
                <p className="mt-1 text-xs font-medium text-primary">
                  Bayar sebelum {formatWaktu(item.batasBayar)} (sisa {formatSisaWaktu(item.batasBayar, sekarang)})
                </p>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
