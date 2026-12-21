import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatAngka } from '@/lib/util/format-angka';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { formatTanggal } from '@/lib/util/waktu-wib';
import { hitungTotalPo, labelCaraTerima, type DetailPo } from '../dokumen-po';

// [AI] prompt: "Buat halaman /admin/pembelian/[nomor]/cetak berupa dokumen PO yang rapi saat dicetak dengan tombol Cetak yang memanggil window.print, serta tombol kirim PO lewat tautan wa.me ke nomor supplier."
//   Tugas 9 · Gerry
// Dokumen PO sesuai W-22. Identitas toko diambil dari pembuat PO (admin pemilik toko) di tabel pengguna,
// sehingga tidak ada alamat yang ditulis tangan di kode. Di layar tampil sebagai kertas berbingkai;
// saat dicetak bingkai dan jarak dalamnya dilepas (print:...) karena margin kertas diatur @page.
// Di HP kolom No dan Harga disembunyikan (harga pindah ke bawah nama bahan) agar Subtotal tidak terpotong;
// saat dicetak semua kolom tampil. Total ditulis di luar tabel supaya tidak bergantung jumlah kolom.
export function DokumenPo({ detail }: { detail: DetailPo }) {
  const identitasToko = ['Yourfoodoo', detail.alamatPencatat, detail.noHpPencatat]
    .filter(Boolean)
    .join(' · ');

  return (
    <article className="mx-auto max-w-3xl rounded-lg border bg-card p-5 text-card-foreground shadow-sm sm:p-10 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
      <header className="border-b pb-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-bold tracking-wide">Purchase order</h2>
          <p className="text-lg font-semibold tabular-nums">{detail.nomor}</p>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{identitasToko}</p>
      </header>

      <section className="grid gap-4 py-4 text-sm sm:grid-cols-2">
        <div>
          <p>
            <span className="text-muted-foreground">Kepada: </span>
            <span className="font-medium">{detail.namaToko}</span>
          </p>
          {detail.namaKontak && <p>u.p. {detail.namaKontak}</p>}
          {detail.alamatSupplier && <p className="text-muted-foreground">{detail.alamatSupplier}</p>}
          {detail.noHpSupplier && <p className="text-muted-foreground">{detail.noHpSupplier}</p>}
        </div>
        <div className="sm:text-right">
          <p>
            <span className="text-muted-foreground">Tanggal: </span>
            {formatTanggal(detail.tanggal)}
          </p>
          <p>
            <span className="text-muted-foreground">Cara terima: </span>
            {labelCaraTerima(detail.caraTerima)}
          </p>
        </div>
      </section>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="hidden w-10 sm:table-cell print:table-cell">No</TableHead>
            <TableHead>Bahan</TableHead>
            <TableHead className="text-right">Jumlah</TableHead>
            <TableHead className="hidden text-right sm:table-cell print:table-cell">Harga</TableHead>
            <TableHead className="text-right">Subtotal</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {detail.items.map((item, indeks) => (
            <TableRow key={item.idDetailPembelian} className="break-inside-avoid">
              <TableCell className="hidden sm:table-cell print:table-cell">{indeks + 1}</TableCell>
              <TableCell className="whitespace-normal">
                {item.namaBahan}
                <div className="text-xs text-muted-foreground tabular-nums sm:hidden print:hidden">
                  @ {formatRupiah(item.hargaSatuan)}
                </div>
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {formatAngka(item.qtyDipesan)} {item.satuan}
              </TableCell>
              <TableCell className="hidden text-right tabular-nums sm:table-cell print:table-cell">
                {formatRupiah(item.hargaSatuan)}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {formatRupiah(Number(item.qtyDipesan) * Number(item.hargaSatuan))}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="flex justify-end gap-8 border-t px-2 py-3 text-sm">
        <span className="font-semibold">Total</span>
        <span className="font-bold tabular-nums">{formatRupiah(hitungTotalPo(detail))}</span>
      </div>

      {detail.catatan && (
        <p className="mt-4 text-sm">
          <span className="text-muted-foreground">Catatan: </span>
          {detail.catatan}
        </p>
      )}

      <footer className="mt-12 grid grid-cols-2 gap-6 text-sm break-inside-avoid">
        <div>
          <p className="text-muted-foreground">Hormat kami,</p>
          <p className="mt-14 font-medium">{detail.namaPencatat}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Penerima,</p>
          <p className="mt-14">(..............................)</p>
        </div>
      </footer>
    </article>
  );
}
