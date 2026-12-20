import type { ReactNode } from 'react';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { formatTanggal, formatWaktu } from '@/lib/util/waktu-wib';
import type { ambilPembayaranById, ambilTagihanPesanan } from '../queries';
import { LABEL_JENIS_PEMBAYARAN, type JenisPembayaran, type StatusVerifikasi } from '../validasi';
import { BadgeStatusVerifikasi } from './tabel-pembayaran';

// [AI] prompt: "Buat halaman /admin/verifikasi/[id] dengan pilihan terima atau tolak beserta catatan, Server Action verifikasiPembayaran yang mengubah status pembayaran dan pesanan dalam satu transaksi, serta aksi hapus untuk laporan yang masih menunggu."
//   Tugas 8 · Adelio
function Baris({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}

// [AI] prompt: "Buat halaman /admin/verifikasi/[id] dengan pilihan terima atau tolak beserta catatan, Server Action verifikasiPembayaran yang mengubah status pembayaran dan pesanan dalam satu transaksi, serta aksi hapus untuk laporan yang masih menunggu."
//   Tugas 8 · Adelio
type PropsRincianPembayaran = {
  bayar: NonNullable<Awaited<ReturnType<typeof ambilPembayaranById>>>;
  pesanan: NonNullable<Awaited<ReturnType<typeof ambilTagihanPesanan>>>;
};

// [AI] prompt: "Buat halaman /admin/verifikasi/[id] dengan pilihan terima atau tolak beserta catatan, Server Action verifikasiPembayaran yang mengubah status pembayaran dan pesanan dalam satu transaksi, serta aksi hapus untuk laporan yang masih menunggu."
//   Tugas 8 · Adelio
// Angka yang perlu dicocokkan admin dengan bukti WhatsApp dan mutasi bank, di satu tempat.
export function RincianPembayaran({ bayar, pesanan }: PropsRincianPembayaran) {
  return (
    <div className="mb-6 grid max-w-3xl gap-4 text-sm md:grid-cols-2">
      <section className="rounded-lg border p-4">
        <h2 className="mb-1 font-semibold">Laporan bayar</h2>
        <dl className="divide-y">
          <Baris label="Jenis">{LABEL_JENIS_PEMBAYARAN[bayar.jenis as JenisPembayaran]}</Baris>
          <Baris label="Nominal">
            <span className="text-base font-semibold tabular-nums">{formatRupiah(bayar.nominal)}</span>
          </Baris>
          <Baris label="Dilaporkan">{formatWaktu(bayar.waktuLapor)}</Baris>
          <Baris label="Status">
            <BadgeStatusVerifikasi status={bayar.statusVerifikasi as StatusVerifikasi} />
          </Baris>
          {bayar.waktuVerifikasi && (
            <Baris label="Diverifikasi">
              {bayar.namaPemverifikasi}
              <span className="block text-muted-foreground">{formatWaktu(bayar.waktuVerifikasi)}</span>
            </Baris>
          )}
          {bayar.catatan && <Baris label="Catatan">{bayar.catatan}</Baris>}
        </dl>
      </section>

      <section className="rounded-lg border p-4">
        <h2 className="mb-1 font-semibold">Pesanan</h2>
        <dl className="divide-y">
          <Baris label="Pelanggan">{pesanan.namaPelanggan}</Baris>
          <Baris label={pesanan.metodeTerima === 'kirim' ? 'Tanggal kirim' : 'Tanggal ambil'}>
            {formatTanggal(pesanan.tanggal)}
          </Baris>
          <Baris label="Status pesanan">
            <span className="inline-block first-letter:uppercase">{pesanan.statusPesanan.replaceAll('_', ' ')}</span>
          </Baris>
          <Baris label="Harga kue">{formatRupiah(pesanan.subtotal)}</Baris>
          {pesanan.metodeTerima === 'kirim' && (
            <Baris label="Ongkir">{pesanan.ongkir === null ? 'Belum diisi' : formatRupiah(pesanan.ongkir)}</Baris>
          )}
          <Baris label="Total">{formatRupiah(pesanan.total)}</Baris>
          <Baris label="Sudah diterima">{formatRupiah(pesanan.sudahDibayar)}</Baris>
        </dl>
      </section>
    </div>
  );
}
