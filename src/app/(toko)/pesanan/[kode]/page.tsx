import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import { ambilKontakToko, ambilNomorRekening } from '@/modul/pembayaran-produksi/kontak-toko';
import { FormUnggahBukti } from '@/modul/pembayaran-produksi/komponen/form-unggah-bukti';
import { TombolBatalPesanan } from '@/modul/pembayaran-produksi/komponen/tombol-batal-pesanan';
import { TombolSalin } from '@/modul/pembayaran-produksi/komponen/tombol-salin';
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

// [AI] prompt: "Jadikan bagian pembayaran di halaman detail pesanan pelanggan sebuah kartu di posisi paling atas yang menampilkan kode pesanan, nominal, rekening toko, dan batas bayar dengan tombol salin, lalu ganti tombol kirim bukti via WhatsApp dengan form unggah bukti yang mencatat laporan pembayaran."
//   Revisi dosen · Willy
// Kartu pembayaran ada di paling atas. Bukti diunggah di sini; WhatsApp hanya tautan bantuan, tidak mencatat apa pun.
// W-05. Pesanan milik orang lain dijawab 404 (bukan 403) supaya keberadaannya tidak bocor.
export default async function HalamanDetailPesanan({ params }: PageProps<'/pesanan/[kode]'>) {
  const pelanggan = await wajibPeran('pelanggan');

  const { kode } = await params;
  const kodeSah = skemaKodePesanan.safeParse(kode);
  if (!kodeSah.success) notFound();

  const pesanan = await ambilDetailPesananPelanggan(kodeSah.data, pelanggan.idPengguna);
  if (!pesanan) notFound();

  const kedaluwarsa = pesananKedaluwarsa(pesanan.statusPesanan, pesanan.batasBayar);
  const laporanMenunggu = pesanan.riwayatBayar.find((bayar) => bayar.statusVerifikasi === 'menunggu');
  const tagihan = pesanan.tagihan?.tagihan ?? null;
  const { rekening, nomorWa } = ambilKontakToko();
  // [AI] prompt: "Jadikan bagian pembayaran di halaman detail pesanan pelanggan sebuah kartu di posisi paling atas yang menampilkan kode pesanan, nominal, rekening toko, dan batas bayar dengan tombol salin, lalu ganti tombol kirim bukti via WhatsApp dengan form unggah bukti yang mencatat laporan pembayaran."
  //   Revisi dosen · Willy
  // Yang ditampilkan kartu: tagihan yang harus dibayar, atau laporan yang sedang diperiksa admin.
  const bayar = laporanMenunggu
    ? { jenis: laporanMenunggu.jenis as JenisPembayaran, nominal: Math.round(Number(laporanMenunggu.nominal)) }
    : tagihan;
  // riwayatBayar terurut terbaru dulu, jadi baris pertama adalah laporan terakhir.
  const ditolak = tagihan && pesanan.riwayatBayar[0]?.statusVerifikasi === 'ditolak' ? pesanan.riwayatBayar[0] : null;
  const tautanWa =
    laporanMenunggu && nomorWa
      ? `https://wa.me/${nomorWa}?text=${encodeURIComponent(
          `Halo Yourfoodoo, saya ${pelanggan.nama}. Saya ingin bertanya soal pembayaran pesanan ${pesanan.kodePesanan} sebesar ${formatRupiah(laporanMenunggu.nominal)}.`,
        )}`
      : null;

  return (
    <>
      {/* [AI] prompt: "Buat halaman /pesanan/[kode]/invoice dengan komponen DokumenInvoice yang mengikuti tampilan dokumen PO, berisi rincian pesanan, pembayaran yang sudah diterima, sisa tagihan, dan status, lengkap dengan tombol cetak atau simpan PDF, lalu tambahkan tautan Lihat invoice di judul halaman detail pesanan." */}
      {/*   Revisi dosen · Willy */}
      <JudulHalaman
        judul={pesanan.kodePesanan}
        aksi={
          <Button variant="outline" asChild>
            <Link href={`/pesanan/${pesanan.kodePesanan}/invoice`}>Lihat invoice</Link>
          </Button>
        }
      />

      <div className="grid max-w-2xl gap-5">
        {/* [AI] prompt: "Jadikan bagian pembayaran di halaman detail pesanan pelanggan sebuah kartu di posisi paling atas yang menampilkan kode pesanan, nominal, rekening toko, dan batas bayar dengan tombol salin, lalu ganti tombol kirim bukti via WhatsApp dengan form unggah bukti yang mencatat laporan pembayaran." */}
        {/*   Revisi dosen · Willy */}
        {bayar && (
          <section className="grid gap-4 rounded-lg border-2 border-primary bg-card p-4 text-sm">
            <h2 className="text-base font-semibold">{laporanMenunggu ? 'Menunggu verifikasi' : 'Pembayaran'}</h2>
            <dl className="grid gap-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <dt className="text-muted-foreground">Kode pesanan</dt>
                  <dd className="font-mono text-lg font-semibold">{pesanan.kodePesanan}</dd>
                </div>
                <TombolSalin teks={pesanan.kodePesanan} label="Kode pesanan" />
              </div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <dt className="text-muted-foreground">Nominal {LABEL_JENIS_PEMBAYARAN[bayar.jenis]}</dt>
                  <dd className="text-2xl font-bold tabular-nums">{formatRupiah(bayar.nominal)}</dd>
                </div>
                <TombolSalin teks={String(bayar.nominal)} label="Nominal" />
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <dt className="text-muted-foreground">Rekening toko</dt>
                  <dd className="text-lg font-semibold break-words">
                    {rekening ?? 'Rekening toko belum diatur. Hubungi admin.'}
                  </dd>
                </div>
                {rekening && <TombolSalin teks={ambilNomorRekening(rekening)} label="Nomor rekening" />}
              </div>
              {!laporanMenunggu && (
                <div>
                  <dt className="text-muted-foreground">Batas bayar</dt>
                  <dd className="font-medium">
                    {bayar.jenis === 'pelunasan'
                      ? 'Paling lambat H-1 sebelum tanggal terima.'
                      : `${formatWaktu(pesanan.batasBayar)} (sisa ${formatSisaWaktu(pesanan.batasBayar)})`}
                  </dd>
                </div>
              )}
            </dl>

            {ditolak && (
              <p className="text-destructive">
                Bukti sebelumnya ditolak{ditolak.catatan ? `: ${ditolak.catatan}` : '.'} Silakan unggah lagi.
              </p>
            )}
            {tagihan && !laporanMenunggu && <FormUnggahBukti kodePesanan={pesanan.kodePesanan} />}
            {laporanMenunggu && <p>Bukti sudah dikirim dan menunggu verifikasi admin.</p>}
            {tautanWa && (
              <a href={tautanWa} target="_blank" rel="noopener noreferrer" className="text-primary underline">
                Hubungi toko lewat WhatsApp
              </a>
            )}
          </section>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={kedaluwarsa || pesanan.statusPesanan === 'dibatalkan' ? 'destructive' : 'secondary'}>
            {kedaluwarsa ? 'Kedaluwarsa' : (LABEL_STATUS_PESANAN[pesanan.statusPesanan] ?? pesanan.statusPesanan)}
          </Badge>
          <Badge variant="outline">
            {LABEL_STATUS_PEMBAYARAN[pesanan.statusPembayaran] ?? pesanan.statusPembayaran}
          </Badge>
        </div>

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

        {!tagihan && !laporanMenunggu && pesanan.tagihan?.alasan && !kedaluwarsa && (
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
