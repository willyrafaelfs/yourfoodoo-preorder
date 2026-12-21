import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { wajibPeran } from '@/lib/auth';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { formatTanggal, formatWaktu } from '@/lib/util/waktu-wib';
import {
  formatSisaWaktu,
  LABEL_STATUS_PEMBAYARAN,
  LABEL_STATUS_PESANAN,
  pesananKedaluwarsa,
} from '@/modul/katalog-pesanan/label-status';
import { ambilKontakToko } from '@/modul/pembayaran-produksi/kontak-toko';
import { TombolBatalPesanan } from '@/modul/pembayaran-produksi/komponen/tombol-batal-pesanan';
import { TombolKirimBukti } from '@/modul/pembayaran-produksi/komponen/tombol-kirim-bukti';
import { ambilDetailPesananPelanggan } from '@/modul/pembayaran-produksi/queries';
import {
  LABEL_JENIS_PEMBAYARAN,
  LABEL_STATUS_VERIFIKASI,
  skemaKodePesanan,
  type JenisPembayaran,
  type StatusVerifikasi,
} from '@/modul/pembayaran-produksi/validasi';

// [AI] prompt: "Buat halaman /pesanan/[kode] untuk pelanggan pemiliknya yang menampilkan rincian, status, tagihan, dan rekening toko, beserta tombol Kirim bukti via WA yang mencatat pembayaran menunggu verifikasi lalu membuka wa.me berisi kode pesanan dan nominal, serta tombol batalkan untuk pesanan yang belum dibayar."
//   Tugas 9 · Adelio
export const metadata = { title: 'Detail pesanan' };
export const dynamic = 'force-dynamic';

// W-05. Pesanan milik orang lain dijawab 404 (bukan 403) supaya keberadaannya tidak bocor.
export default async function HalamanDetailPesanan({ params }: PageProps<'/pesanan/[kode]'>) {
  const pelanggan = await wajibPeran('pelanggan');

  const { kode } = await params;
  const kodeSah = skemaKodePesanan.safeParse(kode);
  if (!kodeSah.success) notFound();

  const pesanan = await ambilDetailPesananPelanggan(kodeSah.data, pelanggan.idPengguna);
  if (!pesanan) notFound();

  const kedaluwarsa = pesananKedaluwarsa(pesanan.statusPesanan, pesanan.batasBayar);
  const adaLaporanMenunggu = pesanan.riwayatBayar.some((bayar) => bayar.statusVerifikasi === 'menunggu');
  const tagihan = pesanan.tagihan?.tagihan ?? null;
  const { rekening } = ambilKontakToko();

  return (
    <>
      <JudulHalaman judul={pesanan.kodePesanan} />

      <div className="grid max-w-2xl gap-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={kedaluwarsa || pesanan.statusPesanan === 'dibatalkan' ? 'destructive' : 'secondary'}>
            {kedaluwarsa ? 'Kedaluwarsa' : (LABEL_STATUS_PESANAN[pesanan.statusPesanan] ?? pesanan.statusPesanan)}
          </Badge>
          <Badge variant="outline">
            {LABEL_STATUS_PEMBAYARAN[pesanan.statusPembayaran] ?? pesanan.statusPembayaran}
          </Badge>
        </div>

        {pesanan.statusPesanan === 'menunggu_pembayaran' && !kedaluwarsa && (
          <p className="text-sm text-muted-foreground">
            Bayar sebelum {formatWaktu(pesanan.batasBayar)} (sisa {formatSisaWaktu(pesanan.batasBayar)}).
          </p>
        )}
        {kedaluwarsa && <p className="text-sm text-destructive">Pesanan kedaluwarsa, silakan pesan ulang.</p>}
        {pesanan.statusPesanan === 'dibatalkan' && pesanan.alasanBatal && (
          <p className="text-sm text-muted-foreground">Alasan pembatalan: {pesanan.alasanBatal}</p>
        )}

        <section className="rounded-lg border bg-card p-4 text-sm">
          <p className="font-medium">
            {pesanan.metodeTerima === 'kirim' ? 'Dikirim' : 'Ambil sendiri'} · {formatTanggal(pesanan.tanggal)}
          </p>
          {pesanan.metodeTerima === 'kirim' && pesanan.alamatKirim && (
            <p className="mt-1 text-muted-foreground">{pesanan.alamatKirim}</p>
          )}
          {pesanan.catatan && <p className="mt-1 text-muted-foreground">Catatan: {pesanan.catatan}</p>}
          <ul className="mt-3 grid gap-1">
            {pesanan.isi.map((item) => (
              <li key={item.namaKue} className="flex justify-between gap-3">
                <span>
                  {item.namaKue} × {item.qty}
                </span>
                <span>{formatRupiah(item.subtotal)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-2 grid gap-1 border-t pt-2">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatRupiah(pesanan.subtotal)}</span>
            </div>
            {pesanan.metodeTerima === 'kirim' && (
              <div className="flex justify-between">
                <span>Ongkir</span>
                <span>{pesanan.ongkir === null ? 'Diisi admin saat pelunasan' : formatRupiah(pesanan.ongkir)}</span>
              </div>
            )}
            <div className="flex justify-between font-semibold">
              <span>Total</span>
              <span>{formatRupiah(pesanan.total)}</span>
            </div>
          </div>
        </section>

        {(tagihan || adaLaporanMenunggu) && (
          <section className="grid gap-3 rounded-lg border bg-card p-4 text-sm">
            <h2 className="font-semibold">{tagihan ? 'Pembayaran' : 'Menunggu verifikasi'}</h2>
            <p className="text-muted-foreground">{rekening ?? 'Rekening toko belum diatur. Hubungi admin.'}</p>
            {tagihan && (
              <p>
                {LABEL_JENIS_PEMBAYARAN[tagihan.jenis]}:{' '}
                <span className="text-base font-semibold">{formatRupiah(tagihan.nominal)}</span>
                {tagihan.jenis === 'pelunasan' && (
                  <span className="block text-muted-foreground">Lunasi paling lambat H-1 sebelum tanggal terima.</span>
                )}
              </p>
            )}
            {!tagihan && <p>Laporan bayarmu sedang diperiksa admin. Kirim ulang buktinya bila perlu.</p>}
            <TombolKirimBukti kodePesanan={pesanan.kodePesanan} />
          </section>
        )}

        {!tagihan && !adaLaporanMenunggu && pesanan.tagihan?.alasan && !kedaluwarsa && (
          <p className="text-sm text-muted-foreground">{pesanan.tagihan.alasan}</p>
        )}

        {pesanan.riwayatBayar.length > 0 && (
          <section className="text-sm">
            <h2 className="mb-1 font-semibold">Riwayat pembayaran</h2>
            <ul className="grid gap-1">
              {pesanan.riwayatBayar.map((bayar) => (
                <li key={`${bayar.jenis}-${bayar.waktuLapor.getTime()}`} className="flex flex-wrap justify-between gap-2">
                  <span>
                    {LABEL_JENIS_PEMBAYARAN[bayar.jenis as JenisPembayaran]} {formatRupiah(bayar.nominal)} ·{' '}
                    {formatWaktu(bayar.waktuLapor)}
                  </span>
                  <span className="text-muted-foreground">
                    {LABEL_STATUS_VERIFIKASI[bayar.statusVerifikasi as StatusVerifikasi]}
                    {bayar.catatan ? ` (${bayar.catatan})` : ''}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {pesanan.statusPesanan === 'menunggu_pembayaran' && <TombolBatalPesanan kodePesanan={pesanan.kodePesanan} />}

        <Link href="/pesanan" className="text-sm text-primary underline">
          Kembali ke pesanan saya
        </Link>
      </div>
    </>
  );
}
