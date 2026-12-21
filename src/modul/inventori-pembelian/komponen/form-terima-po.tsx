'use client';

import { useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { unstable_rethrow, useRouter } from 'next/navigation';
import { CheckCircle2Icon, PencilIcon, Trash2Icon } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { KolomForm } from '@/components/umum/kolom-form';
import { toast } from 'sonner';
import { formatAngka } from '@/lib/util/format-angka';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { formatTanggal } from '@/lib/util/waktu-wib';
import type { HasilAksi } from '@/lib/util/hasil-aksi';
import { hapusPO, terimaPO } from '../actions';
import type { ambilDetailPembelianByNomor } from '../queries';
import { parseAngkaLokal, skemaTerimaPo, ubahKeIsianAngka } from '../validasi';

// [AI] prompt: "Tambahkan form penerimaan di detail PO dan Server Action terimaPO yang dalam satu transaksi mencatat jumlah nyata, harga, dan ongkir, menambah stok lewat catatMutasiStok, memperbarui harga terakhir bahan, lalu mengubah status menjadi diterima."
//   Tugas 8 · Gerry
type DetailPembelian = NonNullable<Awaited<ReturnType<typeof ambilDetailPembelianByNomor>>>;

// [AI] prompt: "Tambahkan konfirmasi penerimaan PO yang menampilkan jumlah terbaca dengan formatAngka sebelum stok bertambah."
//   Tugas 8 · Gerry
function bacaAngkaForm(nilai: string): number {
  const angka = parseAngkaLokal(nilai);
  return Number.isFinite(angka) ? angka : 0;
}

// [AI] prompt: "Tambahkan form penerimaan di detail PO dan Server Action terimaPO yang dalam satu transaksi mencatat jumlah nyata, harga, dan ongkir, menambah stok lewat catatMutasiStok, memperbarui harga terakhir bahan, lalu mengubah status menjadi diterima."
//   Tugas 8 · Gerry
export function FormTerimaPo({
  detail,
  tanggalDefault,
}: {
  detail: DetailPembelian;
  tanggalDefault: string;
}) {
  const router = useRouter();
  const masihDipesan = detail.jenis === 'po' && detail.status === 'dipesan';
  const [tanggalDiterima, setTanggalDiterima] = useState(tanggalDefault);
  const [ongkirSupplier, setOngkirSupplier] = useState('0');
  const [konfirmasiTerbuka, setKonfirmasiTerbuka] = useState(false);
  const [barisItem, setBarisItem] = useState(() =>
    detail.items.map((item) => ({
      idDetailPembelian: item.idDetailPembelian,
      idBahan: item.idBahan,
      namaBahan: item.namaBahan,
      satuan: item.satuan,
      qtyDipesan: item.qtyDipesan,
      // [AI] prompt: "Tidak usah mari kita perbaiki" (memperbaiki: jumlah PO berdesimal menjadi 1.000 kali lipat di form ubah dan penerimaan)
      //   Tugas 8 · Willy
      qtyDiterima: ubahKeIsianAngka(
        detail.status === 'diterima' ? item.qtyDiterima ?? 0 : item.qtyDipesan,
      ),
      hargaSatuan: ubahKeIsianAngka(item.hargaSatuan),
    })),
  );
  const [hasilAksi, setHasilAksi] = useState<HasilAksi | null>(null);
  const [sedangProses, mulaiTransisi] = useTransition();
  const totalHitung = barisItem.reduce(
    (total, item) =>
      total + bacaAngkaForm(item.qtyDiterima) * bacaAngkaForm(item.hargaSatuan),
    bacaAngkaForm(ongkirSupplier),
  );

  // [AI] prompt: "Tambahkan konfirmasi penerimaan PO yang menampilkan jumlah terbaca dengan formatAngka sebelum stok bertambah."
  //   Tugas 8 · Gerry
  function tanganiSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const hasilValidasi = skemaTerimaPo.safeParse({
      tanggalDiterima,
      ongkirSupplier,
      items: barisItem.map((item) => ({
        idDetailPembelian: item.idDetailPembelian,
        idBahan: item.idBahan,
        qtyDiterima: item.qtyDiterima,
        hargaSatuan: item.hargaSatuan,
      })),
    });
    if (!hasilValidasi.success) {
      const pesan = hasilValidasi.error.issues
        .map((issue) => {
          const indeksItem = issue.path[0] === 'items' ? Number(issue.path[1]) : -1;
          if (!Number.isInteger(indeksItem) || indeksItem < 0) return issue.message;
          return `${barisItem[indeksItem]?.namaBahan ?? `Baris ${indeksItem + 1}`}: ${issue.message}`;
        })
        .join(' ');
      setHasilAksi({
        berhasil: false,
        pesan: pesan || 'Periksa kembali jumlah penerimaan.',
      });
      return;
    }
    setHasilAksi(null);
    setKonfirmasiTerbuka(true);
  }

  // [AI] prompt: "Tambahkan konfirmasi penerimaan PO yang menampilkan jumlah terbaca dengan formatAngka sebelum stok bertambah."
  //   Tugas 8 · Gerry
  function konfirmasiTerima() {
    mulaiTransisi(async () => {
      // [AI] prompt: "tutup PR nya, kemudian punya gerry yang sudah benar kita approve lalu perbaikannya aku yang buat" (memperbaiki: halaman rusak saat koneksi putus di penerimaan dan hapus PO)
      //   Tugas 8 · Willy
      try {
        const hasil = await terimaPO(detail.nomor, {
          tanggalDiterima,
          ongkirSupplier,
          items: barisItem.map((item) => ({
            idDetailPembelian: item.idDetailPembelian,
            idBahan: item.idBahan,
            namaBahan: item.namaBahan,
            qtyDiterima: item.qtyDiterima,
            hargaSatuan: item.hargaSatuan,
          })),
        });
        setHasilAksi(hasil);
        if (hasil.berhasil) {
          setKonfirmasiTerbuka(false);
          router.refresh();
        }
      } catch (error) {
        unstable_rethrow(error); // redirect dari wajibPeran() juga berupa error, jadi diteruskan
        // Jawaban server tidak sampai, jadi stok bisa saja sudah bertambah. Admin perlu memeriksa dulu.
        setHasilAksi({
          berhasil: false,
          pesan: 'Koneksi terputus. Muat ulang halaman dan periksa status PO sebelum mencoba lagi.',
        });
      }
    });
  }

  // [AI] prompt: "Buat halaman detail PO /admin/pembelian/[nomor], form ubah PO, dan aksi hapus PO yang hanya berlaku untuk status dipesan, masing-masing dalam transaksi dengan penguncian baris."
  //   Tugas 8 · Gerry
  function jalankanHapus() {
    mulaiTransisi(async () => {
      // [AI] prompt: "tutup PR nya, kemudian punya gerry yang sudah benar kita approve lalu perbaikannya aku yang buat" (memperbaiki: halaman rusak saat koneksi putus di penerimaan dan hapus PO)
      //   Tugas 8 · Willy
      try {
        const hasil = await hapusPO(detail.nomor);
        setHasilAksi(hasil);
        if (hasil.berhasil) {
          toast.success(hasil.pesan ?? 'PO berhasil dihapus.');
          router.push('/admin/pembelian');
        }
      } catch (error) {
        unstable_rethrow(error);
        // Lewat toast, karena pesan di halaman tertutup dialog hapus.
        toast.error('Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.');
      }
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{detail.jenis === 'po' ? 'Purchase order' : 'Eceran'}</Badge>
          {detail.status === 'diterima' ? (
            <Badge className="bg-sukses-latar text-sukses">Diterima</Badge>
          ) : detail.status === 'dipesan' ? (
            <Badge variant="secondary">Dipesan</Badge>
          ) : (
            <Badge variant="outline">Dibatalkan</Badge>
          )}
          <span className="text-sm text-muted-foreground">
            {/* [AI] prompt: "Aktifkan tab Catat eceran di /admin/pembelian dengan form supplier atau toko eceran, tanggal, dan baris bahan yang disimpan sebagai pembelian jenis eceran berstatus diterima dengan nomor EC-yymm-nnn, lalu dalam satu transaksi menambah stok lewat catatMutasiStok dan memperbarui harga terakhir bahan." */}
            {/*   Tugas 9 · Gerry */}
            {detail.jenis === 'eceran' ? 'Dibeli langsung' : detail.caraTerima === 'ambil' ? 'Ambil sendiri' : detail.caraTerima === 'kirim' ? 'Dikirim supplier' : '—'}
            {' · '}Dibuat {formatTanggal(detail.tanggal)}
          </span>
        </div>
        {masihDipesan && (
          <Button variant="outline" size="sm" asChild>
            <Link href={`/admin/pembelian/${detail.nomor}/ubah`}>
              <PencilIcon /> Ubah PO
            </Link>
          </Button>
        )}
      </div>

      <div className="grid gap-3 text-sm sm:grid-cols-2">
        <p><span className="text-muted-foreground">Supplier:</span> {detail.namaToko}</p>
        <p><span className="text-muted-foreground">Dicatat oleh:</span> {detail.namaPencatat}</p>
        {detail.catatan && <p className="sm:col-span-2"><span className="text-muted-foreground">Catatan:</span> {detail.catatan}</p>}
      </div>

      {hasilAksi?.pesan && !hasilAksi.berhasil && (
        <Alert variant="destructive"><AlertDescription>{hasilAksi.pesan}</AlertDescription></Alert>
      )}

      <Card>
        <CardContent className="p-0">
          <form onSubmit={tanganiSubmit}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Bahan</TableHead>
                  <TableHead className="text-right">Dipesan</TableHead>
                  <TableHead className="text-right">Diterima</TableHead>
                  <TableHead className="text-right">Harga satuan</TableHead>
                  <TableHead className="text-right">Subtotal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {barisItem.map((item, indeks) => {
                  const subtotal = bacaAngkaForm(item.qtyDiterima) * bacaAngkaForm(item.hargaSatuan);
                  return (
                    <TableRow key={item.idDetailPembelian}>
                      <TableCell className="font-medium">{item.namaBahan}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatAngka(item.qtyDipesan)} {item.satuan}
                      </TableCell>
                      <TableCell className="text-right">
                        {masihDipesan ? (
                          <div>
                          <Input
                            inputMode="decimal"
                            value={item.qtyDiterima}
                            onChange={(e) => setBarisItem((sebelumnya) => sebelumnya.map((row, i) => i === indeks ? { ...row, qtyDiterima: e.target.value } : row))}
                            aria-label={`Jumlah ${item.namaBahan} diterima`}
                            required
                            className="ml-auto w-28 text-right"
                          />
                          <p className="mt-1 text-right text-xs text-muted-foreground">
                            Koma untuk desimal; 1.500 berarti seribu lima ratus dan 1,5 berarti satu setengah.
                          </p>
                          </div>
                        ) : detail.status === 'dibatalkan' ? '—' : `${formatAngka(bacaAngkaForm(item.qtyDiterima))} ${item.satuan}`}
                      </TableCell>
                      <TableCell className="text-right">
                        {masihDipesan ? (
                          <Input
                            inputMode="decimal"
                            value={item.hargaSatuan}
                            onChange={(e) => setBarisItem((sebelumnya) => sebelumnya.map((row, i) => i === indeks ? { ...row, hargaSatuan: e.target.value } : row))}
                            aria-label={`Harga satuan ${item.namaBahan}`}
                            required
                            className="ml-auto w-32 text-right"
                          />
                        ) : formatRupiah(bacaAngkaForm(item.hargaSatuan))}
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {masihDipesan || detail.status === 'diterima' ? formatRupiah(subtotal) : '—'}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            <div className="flex flex-wrap items-end justify-between gap-4 border-t p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <KolomForm label="Tanggal diterima" htmlFor="tanggalDiterima">
                  {masihDipesan ? (
                    <Input
                      id="tanggalDiterima"
                      type="date"
                      value={tanggalDiterima}
                      onChange={(e) => setTanggalDiterima(e.target.value)}
                      required
                    />
                  ) : (
                    <span className="text-sm">{detail.tanggalDiterima ? formatTanggal(detail.tanggalDiterima) : '—'}</span>
                  )}
                </KolomForm>
                {/* [AI] prompt: "Aktifkan tab Catat eceran di /admin/pembelian dengan form supplier atau toko eceran, tanggal, dan baris bahan yang disimpan sebagai pembelian jenis eceran berstatus diterima dengan nomor EC-yymm-nnn, lalu dalam satu transaksi menambah stok lewat catatMutasiStok dan memperbarui harga terakhir bahan." */}
                {/*   Tugas 9 · Gerry */}
                <KolomForm label={detail.jenis === 'eceran' ? 'Ongkos (Rp)' : 'Ongkir supplier (Rp)'} htmlFor="ongkirSupplier">
                  {masihDipesan ? (
                    <Input
                      id="ongkirSupplier"
                      inputMode="decimal"
                      value={ongkirSupplier}
                      onChange={(e) => setOngkirSupplier(e.target.value)}
                      required
                    />
                  ) : (
                    <span className="text-sm">{formatRupiah(detail.ongkirSupplier)}</span>
                  )}
                </KolomForm>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Total biaya</p>
                  <p className="font-semibold tabular-nums">
                    {masihDipesan ? formatRupiah(totalHitung) : detail.status === 'diterima' ? formatRupiah(detail.totalBiaya) : '—'}
                  </p>
                </div>
                {masihDipesan && (
                  <>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button type="button" variant="destructive" disabled={sedangProses}>
                          <Trash2Icon /> Hapus PO
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Hapus {detail.nomor}?</AlertDialogTitle>
                          <AlertDialogDescription>PO dan seluruh detailnya akan dihapus. Tindakan ini tidak dapat dibatalkan.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel disabled={sedangProses}>Batal</AlertDialogCancel>
                          <AlertDialogAction variant="destructive" disabled={sedangProses} onClick={(e) => { e.preventDefault(); jalankanHapus(); }}>
                            Hapus PO
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                    <Button type="submit" disabled={sedangProses}>
                      <CheckCircle2Icon />
                      {sedangProses ? 'Memproses...' : 'Tinjau penerimaan'}
                    </Button>
                    <AlertDialog open={konfirmasiTerbuka} onOpenChange={setKonfirmasiTerbuka}>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Konfirmasi penerimaan {detail.nomor}</AlertDialogTitle>
                          <AlertDialogDescription>
                            Setelah dikonfirmasi, jumlah berikut akan menambah stok dan PO tidak dapat diubah atau dihapus.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <ul className="grid gap-2 text-sm">
                          {barisItem.map((item) => (
                            <li key={item.idDetailPembelian} className="flex justify-between gap-4">
                              <span>{item.namaBahan}</span>
                              <span className="font-medium tabular-nums">
                                {formatAngka(bacaAngkaForm(item.qtyDiterima))} {item.satuan}
                              </span>
                            </li>
                          ))}
                        </ul>
                        <p className="text-sm text-muted-foreground">
                          Total biaya: <span className="font-medium text-foreground">{formatRupiah(totalHitung)}</span>
                        </p>
                        {hasilAksi?.pesan && !hasilAksi.berhasil && (
                          <Alert variant="destructive"><AlertDescription>{hasilAksi.pesan}</AlertDescription></Alert>
                        )}
                        <AlertDialogFooter>
                          <AlertDialogCancel disabled={sedangProses}>Kembali</AlertDialogCancel>
                          <Button type="button" disabled={sedangProses} onClick={konfirmasiTerima}>
                            {sedangProses ? 'Memproses...' : 'Terima dan tambah stok'}
                          </Button>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </>
                )}
              </div>
            </div>
          </form>
        </CardContent>
      </Card>
      {hasilAksi?.berhasil && <p className="text-sm text-sukses">{hasilAksi.pesan}</p>}
    </div>
  );
}
