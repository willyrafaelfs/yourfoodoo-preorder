'use client';

import { useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { PlusIcon, Trash2Icon } from 'lucide-react';
import { unstable_rethrow } from 'next/navigation';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { KolomForm } from '@/components/umum/kolom-form';
import { Pilihan } from '@/components/umum/pilihan';
import { formatRupiah } from '@/lib/util/format-rupiah';
import type { HasilAksi } from '@/lib/util/hasil-aksi';
import type { ambilBahanAktifUntukPilihan, ambilSupplierAktifUntukPilihan } from '../queries';
import { parseAngkaLokal, ubahKeIsianAngka } from '../validasi';

// [AI] prompt: "Buat halaman /admin/pembelian/baru dengan form PO berbaris bahan dinamis dan Server Action tambahPO yang memvalidasi di server lalu menyimpan header dan detail dalam satu transaksi."
//   Tugas 8 · Gerry
type BahanPilihan = Awaited<ReturnType<typeof ambilBahanAktifUntukPilihan>>[number];
// [AI] prompt: "Buat halaman /admin/pembelian/baru dengan form PO berbaris bahan dinamis dan Server Action tambahPO yang memvalidasi di server lalu menyimpan header dan detail dalam satu transaksi."
//   Tugas 8 · Gerry
type SupplierPilihan = Awaited<ReturnType<typeof ambilSupplierAktifUntukPilihan>>[number];

// [AI] prompt: "Buat halaman /admin/pembelian/baru dengan form PO berbaris bahan dinamis dan Server Action tambahPO yang memvalidasi di server lalu menyimpan header dan detail dalam satu transaksi."
//   Tugas 8 · Gerry
type BarisItemForm = {
  idBahan: string;
  qtyDipesan: string;
  hargaSatuan: string;
};

// [AI] prompt: "Buat halaman /admin/pembelian/baru dengan form PO berbaris bahan dinamis dan Server Action tambahPO yang memvalidasi di server lalu menyimpan header dan detail dalam satu transaksi."
//   Tugas 8 · Gerry
type DataPoForm = {
  idSupplier: number;
  tanggal: string;
  caraTerima: string;
  catatan: string | null;
  items: {
    idBahan: number;
    qtyDipesan: string;
    hargaSatuan: string;
  }[];
};

// [AI] prompt: "Terima angka PO dengan format Indonesia dan tampilkan jumlah yang sama pada perkiraan biaya."
//   Tugas 8 · Gerry
function bacaAngkaForm(nilai: string): number {
  const angka = parseAngkaLokal(nilai);
  return Number.isFinite(angka) ? angka : 0;
}

// [AI] prompt: "Buat halaman /admin/pembelian/baru dengan form PO berbaris bahan dinamis dan Server Action tambahPO yang memvalidasi di server lalu menyimpan header dan detail dalam satu transaksi."
//   Tugas 8 · Gerry
// [AI] prompt: "Aktifkan tab Catat eceran di /admin/pembelian dengan form supplier atau toko eceran, tanggal, dan baris bahan yang disimpan sebagai pembelian jenis eceran berstatus diterima dengan nomor EC-yymm-nnn, lalu dalam satu transaksi menambah stok lewat catatMutasiStok dan memperbarui harga terakhir bahan."
//   Tugas 9 · Gerry
// jenis="eceran" dipakai tab Catat eceran: tanpa cara terima, dengan ongkos, dan stok langsung bertambah.
export function FormPembelian({
  daftarSupplier,
  daftarBahan,
  tanggalDefault,
  dataAwal,
  aksiSimpan,
  jenis = 'po',
  isianAwal,
}: {
  daftarSupplier: SupplierPilihan[];
  daftarBahan: BahanPilihan[];
  tanggalDefault: string;
  dataAwal?: DataPoForm;
  aksiSimpan: (input: unknown) => Promise<HasilAksi>;
  jenis?: 'po' | 'eceran';
  // [AI] prompt: "Hitung kebutuhan bahan dari pesanan terkonfirmasi yang belum diproduksi, lalu tampilkan stok tersedia, peringatan stok minimum, dan saran beli yang dibulatkan ke atas ke kelipatan beli di halaman bahan baku sesuai AB-08 dan AB-09."
  //   Tugas 9 · Gerry
  // Isian awal dari saran beli (halaman bahan baku). Berbeda dengan dataAwal, form tetap form baru.
  isianAwal?: { idSupplier: number | null; items: { idBahan: number; qty: string }[] };
}) {
  const eceran = jenis === 'eceran';
  const [idSupplier, setIdSupplier] = useState(
    String(dataAwal?.idSupplier ?? isianAwal?.idSupplier ?? daftarSupplier[0]?.idSupplier ?? ''),
  );
  const [tanggal, setTanggal] = useState(dataAwal?.tanggal ?? tanggalDefault);
  const [caraTerima, setCaraTerima] = useState(dataAwal?.caraTerima ?? 'kirim');
  const [catatan, setCatatan] = useState(dataAwal?.catatan ?? '');
  // [AI] prompt: "Aktifkan tab Catat eceran di /admin/pembelian dengan form supplier atau toko eceran, tanggal, dan baris bahan yang disimpan sebagai pembelian jenis eceran berstatus diterima dengan nomor EC-yymm-nnn, lalu dalam satu transaksi menambah stok lewat catatMutasiStok dan memperbarui harga terakhir bahan."
  //   Tugas 9 · Gerry
  const [ongkos, setOngkos] = useState('');
  const [items, setItems] = useState<BarisItemForm[]>(() =>
    // [AI] prompt: "Tidak usah mari kita perbaiki" (memperbaiki: jumlah PO berdesimal menjadi 1.000 kali lipat di form ubah dan penerimaan)
    //   Tugas 8 · Willy
    dataAwal?.items.map((item) => ({
      idBahan: String(item.idBahan),
      qtyDipesan: ubahKeIsianAngka(item.qtyDipesan),
      hargaSatuan: ubahKeIsianAngka(item.hargaSatuan),
    })) ??
    // [AI] prompt: "Hitung kebutuhan bahan dari pesanan terkonfirmasi yang belum diproduksi, lalu tampilkan stok tersedia, peringatan stok minimum, dan saran beli yang dibulatkan ke atas ke kelipatan beli di halaman bahan baku sesuai AB-08 dan AB-09."
    //   Tugas 9 · Gerry
    isianAwal?.items.map((item) => ({
      ...barisAwal(daftarBahan.find((bahan) => bahan.idBahan === item.idBahan)),
      qtyDipesan: ubahKeIsianAngka(item.qty),
    })) ?? [barisAwal(daftarBahan.find((bahan) => bahan.statusAktif))],
  );
  const [hasilAksi, setHasilAksi] = useState<HasilAksi | null>(null);
  const [sedangSimpan, mulaiTransisi] = useTransition();
  const bahanById = new Map(daftarBahan.map((bahan) => [String(bahan.idBahan), bahan]));
  const perkiraanTotal = items.reduce(
    (total, item) =>
      total + bacaAngkaForm(item.qtyDipesan) * bacaAngkaForm(item.hargaSatuan),
    0,
  ) + (eceran ? bacaAngkaForm(ongkos) : 0);

  // [AI] prompt: "Buat halaman /admin/pembelian/baru dengan form PO berbaris bahan dinamis dan Server Action tambahPO yang memvalidasi di server lalu menyimpan header dan detail dalam satu transaksi."
  //   Tugas 8 · Gerry
  function ubahBahanBaris(indeks: number, idBahan: string) {
    const bahan = bahanById.get(idBahan);
    setItems((sebelumnya) =>
      sebelumnya.map((baris, i) =>
        i === indeks
          ? {
              idBahan,
              qtyDipesan: baris.qtyDipesan || '1',
              hargaSatuan:
                bahan?.hargaSatuanTerakhir == null
                  ? ''
                  : ubahKeIsianAngka(bahan.hargaSatuanTerakhir),
            }
          : baris,
      ),
    );
  }

  // [AI] prompt: "Buat halaman /admin/pembelian/baru dengan form PO berbaris bahan dinamis dan Server Action tambahPO yang memvalidasi di server lalu menyimpan header dan detail dalam satu transaksi."
  //   Tugas 8 · Gerry
  function tanganiSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setHasilAksi(null);
    mulaiTransisi(async () => {
      try {
        const hasil = await aksiSimpan({
          idSupplier,
          tanggal,
          caraTerima,
          catatan,
          items,
          ongkos,
        });
        setHasilAksi(hasil);
      } catch (error) {
        unstable_rethrow(error);
        setHasilAksi({
          berhasil: false,
          pesan: eceran
            ? 'Koneksi terputus. Isian tetap tersedia; periksa daftar pembelian dulu agar belanja tidak tercatat dua kali.'
            : 'Koneksi terputus. Isian tetap tersedia; periksa daftar PO sebelum mencoba lagi.',
        });
      }
    });
  }

  return (
    <Card>
      {/* [AI] prompt: "Aktifkan tab Catat eceran di /admin/pembelian dengan form supplier atau toko eceran, tanggal, dan baris bahan yang disimpan sebagai pembelian jenis eceran berstatus diterima dengan nomor EC-yymm-nnn, lalu dalam satu transaksi menambah stok lewat catatMutasiStok dan memperbarui harga terakhir bahan." */}
      {/*   Tugas 9 · Gerry */}
      {/* Tab hanya di halaman baru; form ubah PO tidak bisa berpindah menjadi eceran. */}
      {!dataAwal && (
        <CardHeader className="flex flex-row items-center gap-2 border-b">
          <Button size="sm" variant={eceran ? 'outline' : 'default'} asChild>
            <Link href="/admin/pembelian/baru" aria-current={eceran ? undefined : 'page'}>Buat PO</Link>
          </Button>
          <Button size="sm" variant={eceran ? 'default' : 'outline'} asChild>
            <Link href="/admin/pembelian/baru?jenis=eceran" aria-current={eceran ? 'page' : undefined}>Catat eceran</Link>
          </Button>
        </CardHeader>
      )}
      <CardContent className="pt-6">
        {hasilAksi?.pesan && !hasilAksi.berhasil && (
          <Alert variant="destructive" className="mb-5">
            <AlertDescription>{hasilAksi.pesan}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={tanganiSubmit} className="grid gap-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <KolomForm label={eceran ? 'Supplier atau toko eceran' : 'Supplier'} htmlFor="idSupplier" wajib>
              <Pilihan
                id="idSupplier"
                value={idSupplier}
                onChange={(e) => setIdSupplier(e.target.value)}
                aria-invalid={Boolean(hasilAksi?.galat?.idSupplier?.length)}
                required
              >
                <option value="">{eceran ? 'Pilih supplier atau toko' : 'Pilih supplier'}</option>
                {/* [AI] prompt: "tutup PR nya, kemudian punya gerry yang sudah benar kita approve lalu perbaikannya aku yang buat" (memperbaiki: PO dengan supplier nonaktif tidak bisa diubah) */}
                {/*   Tugas 8 · Willy */}
                {daftarSupplier.map((supplier) => (
                  <option key={supplier.idSupplier} value={supplier.idSupplier}>
                    {supplier.namaToko}{!supplier.statusAktif ? ' · nonaktif dari PO lama' : ''}
                  </option>
                ))}
              </Pilihan>
              <PesanGalat galat={hasilAksi?.galat?.idSupplier} />
            </KolomForm>
            <KolomForm label={eceran ? 'Tanggal belanja' : 'Tanggal PO'} htmlFor="tanggal" wajib>
              <Input
                id="tanggal"
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                aria-invalid={Boolean(hasilAksi?.galat?.tanggal?.length)}
                required
              />
              <PesanGalat galat={hasilAksi?.galat?.tanggal} />
            </KolomForm>
            {/* [AI] prompt: "Aktifkan tab Catat eceran di /admin/pembelian dengan form supplier atau toko eceran, tanggal, dan baris bahan yang disimpan sebagai pembelian jenis eceran berstatus diterima dengan nomor EC-yymm-nnn, lalu dalam satu transaksi menambah stok lewat catatMutasiStok dan memperbarui harga terakhir bahan." */}
            {/*   Tugas 9 · Gerry */}
            {/* Eceran tidak punya cara terima (kolom cara_terima dibiarkan NULL); gantinya kolom ongkos. */}
            {eceran ? (
              <KolomForm label="Ongkos (Rp)" htmlFor="ongkos">
                <Input
                  id="ongkos"
                  inputMode="decimal"
                  value={ongkos}
                  onChange={(e) => setOngkos(e.target.value)}
                  aria-invalid={Boolean(hasilAksi?.galat?.ongkos?.length)}
                  placeholder="Kosongkan bila tidak ada"
                />
                <PesanGalat galat={hasilAksi?.galat?.ongkos} />
              </KolomForm>
            ) : (
              <KolomForm label="Cara terima" htmlFor="caraTerima" wajib>
                <Pilihan
                  id="caraTerima"
                  value={caraTerima}
                  onChange={(e) => setCaraTerima(e.target.value)}
                  aria-invalid={Boolean(hasilAksi?.galat?.caraTerima?.length)}
                  required
                >
                  <option value="kirim">Dikirim supplier</option>
                  <option value="ambil">Ambil sendiri</option>
                </Pilihan>
                <PesanGalat galat={hasilAksi?.galat?.caraTerima} />
              </KolomForm>
            )}
          </div>

          <KolomForm label={eceran ? 'Catatan' : 'Catatan PO'} htmlFor="catatan">
            <Input
              id="catatan"
              maxLength={255}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              aria-invalid={Boolean(hasilAksi?.galat?.catatan?.length)}
              placeholder={eceran ? 'Misalnya untuk menutup kekurangan pesanan YF-... (opsional)' : 'Catatan tambahan untuk supplier (opsional)'}
            />
            <PesanGalat galat={hasilAksi?.galat?.catatan} />
          </KolomForm>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">Daftar bahan</h2>
                {/* [AI] prompt: "Hitung kebutuhan bahan dari pesanan terkonfirmasi yang belum diproduksi, lalu tampilkan stok tersedia, peringatan stok minimum, dan saran beli yang dibulatkan ke atas ke kelipatan beli di halaman bahan baku sesuai AB-08 dan AB-09." */}
                {/*   Tugas 9 · Gerry */}
                {isianAwal && !dataAwal && (
                  <p className="text-xs text-muted-foreground">Jumlah terisi dari saran beli dan bisa diubah.</p>
                )}
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={items.length >= 20}
                onClick={() => setItems((sebelumnya) => [...sebelumnya, barisAwal(daftarBahan.find((bahan) => bahan.statusAktif))])}
              >
                <PlusIcon /> Tambah baris
              </Button>
            </div>
            {items.map((baris, indeks) => {
              const namaField = (field: string) => `items.${indeks}.${field}`;
              const info = bahanById.get(baris.idBahan);
              return (
                <div
                  key={indeks}
                  className="grid items-start gap-3 rounded-md border p-3 sm:grid-cols-12"
                >
                  <div className="sm:col-span-5">
                    <label className="mb-1 block text-sm font-medium" htmlFor={`bahan-${indeks}`}>
                      Bahan {indeks + 1}
                    </label>
                    <Pilihan
                      id={`bahan-${indeks}`}
                      value={baris.idBahan}
                      onChange={(e) => ubahBahanBaris(indeks, e.target.value)}
                      aria-invalid={Boolean(hasilAksi?.galat?.[namaField('idBahan')]?.length)}
                      required
                    >
                      <option value="">Pilih bahan</option>
                      {daftarBahan.map((bahan) => (
                        <option
                          key={bahan.idBahan}
                          value={bahan.idBahan}
                          disabled={!bahan.statusAktif && baris.idBahan !== String(bahan.idBahan)}
                        >
                          {bahan.namaBahan} ({bahan.satuan}){!bahan.statusAktif ? ' · nonaktif dari PO lama' : ''}
                        </option>
                      ))}
                    </Pilihan>
                    <PesanGalat galat={hasilAksi?.galat?.[namaField('idBahan')]} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-sm font-medium" htmlFor={`qty-${indeks}`}>
                      {eceran ? 'Jumlah dibeli' : 'Jumlah'}{info ? ` (${info.satuan})` : ''}
                    </label>
                    <Input
                      id={`qty-${indeks}`}
                      inputMode="decimal"
                      value={baris.qtyDipesan}
                      onChange={(e) => setItems((sebelumnya) => sebelumnya.map((row, i) => i === indeks ? { ...row, qtyDipesan: e.target.value } : row))}
                      aria-invalid={Boolean(hasilAksi?.galat?.[namaField('qtyDipesan')]?.length)}
                      required
                    />
                    <p className="mt-1 text-xs text-muted-foreground">
                      Koma untuk desimal; 1.500 berarti seribu lima ratus dan 1,5 berarti satu setengah.
                    </p>
                    <PesanGalat galat={hasilAksi?.galat?.[namaField('qtyDipesan')]} />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-sm font-medium" htmlFor={`harga-${indeks}`}>
                      Harga satuan (Rp)
                    </label>
                    <Input
                      id={`harga-${indeks}`}
                      inputMode="decimal"
                      value={baris.hargaSatuan}
                      onChange={(e) => setItems((sebelumnya) => sebelumnya.map((row, i) => i === indeks ? { ...row, hargaSatuan: e.target.value } : row))}
                      aria-invalid={Boolean(hasilAksi?.galat?.[namaField('hargaSatuan')]?.length)}
                      required
                    />
                    <PesanGalat galat={hasilAksi?.galat?.[namaField('hargaSatuan')]} />
                  </div>
                  <div className="flex items-center justify-between gap-2 sm:col-span-2 sm:justify-end sm:pt-6">
                    <span className="text-sm font-medium tabular-nums">
                      {formatRupiah(bacaAngkaForm(baris.qtyDipesan) * bacaAngkaForm(baris.hargaSatuan))}
                    </span>
                    {items.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Hapus baris bahan ${indeks + 1}`}
                        onClick={() => setItems((sebelumnya) => sebelumnya.filter((_, i) => i !== indeks))}
                      >
                        <Trash2Icon />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
            <PesanGalat galat={hasilAksi?.galat?.items} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">
                {eceran ? 'Total belanja (termasuk ongkos)' : 'Perkiraan total'}:{' '}
                <span className="font-semibold text-foreground">{formatRupiah(perkiraanTotal)}</span>
              </p>
              {eceran && (
                <p className="text-xs text-muted-foreground">
                  Belanja eceran langsung tercatat diterima dan stok bahan langsung bertambah saat disimpan.
                </p>
              )}
            </div>
            <Button type="submit" disabled={sedangSimpan || daftarSupplier.length === 0 || daftarBahan.length === 0}>
              {sedangSimpan ? 'Menyimpan...' : dataAwal ? 'Simpan perubahan' : eceran ? 'Simpan belanja eceran' : 'Simpan PO'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

// [AI] prompt: "Buat halaman /admin/pembelian/baru dengan form PO berbaris bahan dinamis dan Server Action tambahPO yang memvalidasi di server lalu menyimpan header dan detail dalam satu transaksi."
//   Tugas 8 · Gerry
function barisAwal(bahan?: BahanPilihan): BarisItemForm {
  return {
    idBahan: bahan ? String(bahan.idBahan) : '',
    qtyDipesan: '1',
    hargaSatuan:
      bahan?.hargaSatuanTerakhir == null ? '' : ubahKeIsianAngka(bahan.hargaSatuanTerakhir),
  };
}

// [AI] prompt: "Buat halaman /admin/pembelian/baru dengan form PO berbaris bahan dinamis dan Server Action tambahPO yang memvalidasi di server lalu menyimpan header dan detail dalam satu transaksi."
//   Tugas 8 · Gerry
function PesanGalat({ galat }: { galat?: string[] }) {
  if (!galat?.length) return null;
  return <p className="mt-1 text-xs text-destructive">{galat.join(' ')}</p>;
}
