import type { ReactNode } from 'react';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { formatTanggal, formatWaktu } from '@/lib/util/waktu-wib';
import { LABEL_STATUS_PEMBAYARAN, pesananKedaluwarsa } from '@/modul/katalog-pesanan/label-status';
import type { ambilDetailPesananAdmin } from '../queries';
import { LABEL_JENIS_PEMBAYARAN, type JenisPembayaran, type StatusVerifikasi } from '../validasi';
import { BadgeStatusPesanan } from './badge-status-pesanan';
import { BadgeStatusVerifikasi } from './tabel-pembayaran';

function Baris({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}

// [AI] prompt: "Buat halaman /admin/pesanan dengan filter tanggal ambil atau kirim dan status yang tidak menampilkan pesanan belum bayar yang sudah kedaluwarsa, serta halaman detail /admin/pesanan/[kode] berisi rincian kue, pelanggan, alamat, dan riwayat pembayaran."
//   Tugas 9 · Adelio
// Semua yang perlu dilihat admin sebelum mengambil tindakan pada satu pesanan (aksinya ada di langkah berikutnya).
export function RincianPesananAdmin({ pesanan }: { pesanan: NonNullable<Awaited<ReturnType<typeof ambilDetailPesananAdmin>>> }) {
  const kedaluwarsa = pesananKedaluwarsa(pesanan.statusPesanan, pesanan.batasBayar);

  return (
    <div className="grid max-w-4xl gap-4 text-sm md:grid-cols-2">
      <section className="rounded-lg border p-4">
        <h2 className="mb-1 font-semibold">Pesanan</h2>
        <dl className="divide-y">
          <Baris label="Status">
            <BadgeStatusPesanan status={pesanan.statusPesanan} kedaluwarsa={kedaluwarsa} />
          </Baris>
          <Baris label="Pembayaran">
            {LABEL_STATUS_PEMBAYARAN[pesanan.statusPembayaran] ?? pesanan.statusPembayaran}
          </Baris>
          <Baris label="Skema bayar">{pesanan.skemaBayar === 'dp' ? 'DP 50%' : 'Lunas'}</Baris>
          <Baris label="Dipesan">{formatWaktu(pesanan.waktuPesan)}</Baris>
          <Baris label="Batas bayar">{formatWaktu(pesanan.batasBayar)}</Baris>
          <Baris label={pesanan.metodeTerima === 'kirim' ? 'Tanggal kirim' : 'Tanggal ambil'}>
            {formatTanggal(pesanan.tanggal)}
          </Baris>
          {pesanan.alasanBatal && <Baris label="Alasan batal">{pesanan.alasanBatal}</Baris>}
        </dl>
      </section>

      <section className="rounded-lg border p-4">
        <h2 className="mb-1 font-semibold">Pelanggan</h2>
        <dl className="divide-y">
          <Baris label="Nama">{pesanan.namaPelanggan}</Baris>
          <Baris label="Nomor HP">{pesanan.noHpPelanggan ?? '—'}</Baris>
          <Baris label="Cara terima">{pesanan.metodeTerima === 'kirim' ? 'Dikirim' : 'Ambil sendiri'}</Baris>
          {pesanan.metodeTerima === 'kirim' && (
            <>
              <Baris label="Alamat">{pesanan.alamatKirim ?? '—'}</Baris>
              <Baris label="Patokan">{pesanan.patokanAlamat ?? '—'}</Baris>
            </>
          )}
          {pesanan.catatan && <Baris label="Catatan">{pesanan.catatan}</Baris>}
        </dl>
      </section>

      <section className="rounded-lg border p-4">
        <h2 className="mb-1 font-semibold">Rincian kue</h2>
        <ul className="divide-y">
          {pesanan.isi.map((item) => (
            <li key={item.namaKue} className="flex justify-between gap-3 py-2">
              <span>
                {item.namaKue} × {item.qty}
                <span className="block text-xs text-muted-foreground">@ {formatRupiah(item.hargaSatuan)}</span>
              </span>
              <span className="tabular-nums">{formatRupiah(item.subtotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-1 divide-y border-t">
          <Baris label="Subtotal">{formatRupiah(pesanan.subtotal)}</Baris>
          {pesanan.metodeTerima === 'kirim' && (
            <Baris label="Ongkir">{pesanan.ongkir === null ? 'Belum diisi' : formatRupiah(pesanan.ongkir)}</Baris>
          )}
          <Baris label="Total">
            <span className="font-semibold tabular-nums">{formatRupiah(pesanan.total)}</span>
          </Baris>
          <Baris label="Tagihan berikutnya">
            {pesanan.tagihan?.tagihan
              ? `${LABEL_JENIS_PEMBAYARAN[pesanan.tagihan.tagihan.jenis]} ${formatRupiah(pesanan.tagihan.tagihan.nominal)}`
              : (pesanan.tagihan?.alasan ?? '—')}
          </Baris>
        </dl>
      </section>

      <section className="rounded-lg border p-4">
        <h2 className="mb-1 font-semibold">Riwayat pembayaran</h2>
        {pesanan.riwayatBayar.length === 0 ? (
          <p className="py-2 text-muted-foreground">Belum ada laporan bayar.</p>
        ) : (
          <ul className="divide-y">
            {pesanan.riwayatBayar.map((bayar) => (
              <li key={bayar.idPembayaran} className="grid gap-1 py-2">
                <div className="flex items-center justify-between gap-2">
                  <span>
                    {LABEL_JENIS_PEMBAYARAN[bayar.jenis as JenisPembayaran]}{' '}
                    <span className="font-medium tabular-nums">{formatRupiah(bayar.nominal)}</span>
                  </span>
                  <BadgeStatusVerifikasi status={bayar.statusVerifikasi as StatusVerifikasi} />
                </div>
                <span className="text-xs text-muted-foreground">
                  Dilaporkan {formatWaktu(bayar.waktuLapor)}
                  {bayar.waktuVerifikasi && bayar.namaPemverifikasi
                    ? ` · diverifikasi ${bayar.namaPemverifikasi} ${formatWaktu(bayar.waktuVerifikasi)}`
                    : ''}
                </span>
                {bayar.catatan && <span className="text-xs">Catatan: {bayar.catatan}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
