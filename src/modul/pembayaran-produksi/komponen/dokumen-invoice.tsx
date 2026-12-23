import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { formatTanggal, formatWaktu } from '@/lib/util/waktu-wib';
import type { DataInvoice } from '../queries-invoice';
import { LABEL_JENIS_PEMBAYARAN, type JenisPembayaran } from '../validasi';

// [AI] prompt: "Buat halaman /pesanan/[kode]/invoice dengan komponen DokumenInvoice yang mengikuti tampilan dokumen PO, berisi rincian pesanan, pembayaran yang sudah diterima, sisa tagihan, dan status, lengkap dengan tombol cetak atau simpan PDF, lalu tambahkan tautan Lihat invoice di judul halaman detail pesanan."
//   Revisi dosen · Willy
function BarisJumlah({ label, nilai, tebal = false }: { label: string; nilai: string; tebal?: boolean }) {
  return (
    <div className={tebal ? 'flex justify-between gap-8 font-bold' : 'flex justify-between gap-8'}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{nilai}</dd>
    </div>
  );
}

// [AI] prompt: "Buat halaman /pesanan/[kode]/invoice dengan komponen DokumenInvoice yang mengikuti tampilan dokumen PO, berisi rincian pesanan, pembayaran yang sudah diterima, sisa tagihan, dan status, lengkap dengan tombol cetak atau simpan PDF, lalu tambahkan tautan Lihat invoice di judul halaman detail pesanan."
//   Revisi dosen · Willy
// Tampilannya mengikuti DokumenPo: di layar seperti kertas berbingkai, saat dicetak bingkainya dilepas.
// Status ditulis dengan huruf di dalam kotak bergaris, jadi tetap terbaca bila dicetak hitam putih.
export function DokumenInvoice({ data }: { data: DataInvoice }) {
  const sudahBukti = data.status === 'Lunas' || data.status === 'DP diterima';

  return (
    <article className="mx-auto max-w-3xl rounded-lg border bg-card p-5 text-card-foreground shadow-sm sm:p-10 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
      <header className="border-b pb-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-bold tracking-wide">Invoice</h2>
          <p className="text-lg font-semibold tabular-nums">{data.kodePesanan}</p>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">Yourfoodoo</p>
      </header>

      <section className="grid gap-4 py-4 text-sm sm:grid-cols-2 print:grid-cols-2">
        <div>
          <p>
            <span className="text-muted-foreground">Kepada: </span>
            <span className="font-medium">{data.namaPelanggan}</span>
          </p>
          <p>
            <span className="text-muted-foreground">Cara terima: </span>
            {data.metodeTerima === 'kirim' ? 'Dikirim' : 'Ambil sendiri'}
          </p>
          <p>
            <span className="text-muted-foreground">
              {data.metodeTerima === 'kirim' ? 'Tanggal kirim: ' : 'Tanggal ambil: '}
            </span>
            {formatTanggal(data.tanggal)}
          </p>
        </div>
        <div className="sm:text-right print:text-right">
          <p>
            <span className="text-muted-foreground">Tanggal pesan: </span>
            {formatWaktu(data.waktuPesan)}
          </p>
          <p className="mt-2 inline-block rounded-md border-2 border-foreground px-3 py-1 font-bold">
            Status: {data.status}
          </p>
        </div>
      </section>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Kue</TableHead>
            <TableHead className="text-right">Jumlah</TableHead>
            <TableHead className="hidden text-right sm:table-cell print:table-cell">Harga</TableHead>
            <TableHead className="text-right">Subtotal</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.isi.map((item) => (
            <TableRow key={item.namaKue} className="break-inside-avoid">
              <TableCell className="whitespace-normal">
                {item.namaKue}
                <div className="text-xs text-muted-foreground tabular-nums sm:hidden print:hidden">
                  @ {formatRupiah(item.hargaSatuan)}
                </div>
              </TableCell>
              <TableCell className="text-right tabular-nums">{item.qty}</TableCell>
              <TableCell className="hidden text-right tabular-nums sm:table-cell print:table-cell">
                {formatRupiah(item.hargaSatuan)}
              </TableCell>
              <TableCell className="text-right tabular-nums">{formatRupiah(item.subtotal)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <dl className="ml-auto grid max-w-xs gap-1 border-t px-2 py-3 text-sm break-inside-avoid">
        <BarisJumlah label="Subtotal" nilai={formatRupiah(data.subtotal)} />
        {data.metodeTerima === 'kirim' && (
          <BarisJumlah label="Ongkir" nilai={data.ongkir === null ? 'Belum ditentukan' : formatRupiah(data.ongkir)} />
        )}
        <BarisJumlah label="Total" nilai={formatRupiah(data.total)} tebal />
      </dl>

      <section className="border-t pt-4 text-sm break-inside-avoid">
        <h3 className="mb-2 font-semibold">Pembayaran diterima</h3>
        {data.pembayaranDiterima.length === 0 ? (
          <p className="text-muted-foreground">Belum ada pembayaran yang diterima.</p>
        ) : (
          <ul className="grid gap-1">
            {data.pembayaranDiterima.map((bayar) => (
              <li key={bayar.idPembayaran} className="flex justify-between gap-4">
                <span>
                  {LABEL_JENIS_PEMBAYARAN[bayar.jenis as JenisPembayaran]}
                  {bayar.waktuVerifikasi && ` · diverifikasi ${formatWaktu(bayar.waktuVerifikasi)}`}
                </span>
                <span className="tabular-nums">{formatRupiah(bayar.nominal)}</span>
              </li>
            ))}
          </ul>
        )}
        <dl className="mt-3 ml-auto grid max-w-xs gap-1 border-t px-2 pt-3">
          <BarisJumlah label="Sudah dibayar" nilai={formatRupiah(data.sudahDibayar)} />
          <BarisJumlah label="Sisa tagihan" nilai={formatRupiah(data.sisa)} tebal />
        </dl>
      </section>

      <p className="mt-6 text-sm font-medium break-inside-avoid">
        {sudahBukti
          ? 'Dokumen ini adalah bukti pembayaran yang sudah diverifikasi admin.'
          : 'Dokumen ini belum menjadi bukti pembayaran.'}
      </p>
    </article>
  );
}
