'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { unstable_rethrow } from 'next/navigation';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { KolomForm } from '@/components/umum/kolom-form';
import type { HasilAksi } from '@/lib/util/hasil-aksi';
import { terimaPO } from '../actions';
import type { ambilDetailPembelianByNomor } from '../queries';
import { ubahKeIsianAngka } from '../validasi';

// [AI] prompt: "boleh perbaiki dulu lalu commit"
type DetailPo = NonNullable<Awaited<ReturnType<typeof ambilDetailPembelianByNomor>>>;

// [AI] prompt: "boleh perbaiki dulu lalu commit"
export function FormPenerimaanPo({ detail, tanggalDefault }: { detail: DetailPo; tanggalDefault: string }) {
  const router = useRouter();
  const [tanggalDiterima, setTanggalDiterima] = useState(tanggalDefault);
  const [ongkirSupplier, setOngkirSupplier] = useState('0');
  const [items, setItems] = useState(() => detail.items.map((item) => ({
    idDetailPembelian: item.idDetailPembelian,
    idBahan: item.idBahan,
    namaBahan: item.namaBahan,
    qtyDiterima: ubahKeIsianAngka(item.qtyDipesan),
    hargaSatuan: ubahKeIsianAngka(item.hargaSatuan),
  })));
  const [hasilAksi, setHasilAksi] = useState<HasilAksi | null>(null);
  const [sedangProses, mulaiTransisi] = useTransition();

  if (detail.jenis !== 'po' || detail.status !== 'dipesan') {
    return <p className="text-sm text-muted-foreground">Penerimaan hanya tersedia untuk PO yang masih berstatus dipesan.</p>;
  }

  return (
    <form
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setHasilAksi(null);
        mulaiTransisi(async () => {
          try {
            const hasil = await terimaPO(detail.nomor, { tanggalDiterima, ongkirSupplier, items });
            setHasilAksi(hasil);
            if (hasil.berhasil) router.refresh();
          } catch (error) {
            unstable_rethrow(error);
            setHasilAksi({ berhasil: false, pesan: 'Koneksi terputus. Muat ulang halaman dan periksa status PO sebelum mencoba lagi.' });
          }
        });
      }}
      className="grid gap-5"
    >
      {hasilAksi?.pesan && <Alert variant={hasilAksi.berhasil ? 'default' : 'destructive'}><AlertDescription>{hasilAksi.pesan}</AlertDescription></Alert>}
      <h2 className="text-lg font-semibold">Konfirmasi penerimaan</h2>
      <div className="grid max-w-xl gap-5 sm:grid-cols-2">
        <KolomForm label="Tanggal diterima" htmlFor="tanggalDiterima" wajib>
          <Input id="tanggalDiterima" type="date" required value={tanggalDiterima} onChange={(event) => setTanggalDiterima(event.target.value)} />
        </KolomForm>
        <KolomForm label="Ongkos kirim (Rp)" htmlFor="ongkirSupplier" wajib>
          <Input id="ongkirSupplier" type="number" min="0" step="0.01" required value={ongkirSupplier} onChange={(event) => setOngkirSupplier(event.target.value)} />
        </KolomForm>
      </div>
      <div className="grid gap-3">
        {items.map((item, indeks) => (
          <div key={item.idDetailPembelian} className="grid gap-3 border-b pb-4 sm:grid-cols-[minmax(0,1fr)_10rem_10rem] sm:items-end">
            <div className="text-sm font-medium">{item.namaBahan}</div>
            <KolomForm label={`Diterima (${detail.items[indeks].satuan})`} htmlFor={`qty-${item.idDetailPembelian}`} wajib>
              <Input id={`qty-${item.idDetailPembelian}`} type="text" inputMode="decimal" required value={item.qtyDiterima} onChange={(event) => setItems((sebelumnya) => sebelumnya.map((baris, i) => i === indeks ? { ...baris, qtyDiterima: event.target.value } : baris))} />
            </KolomForm>
            <KolomForm label="Harga satuan (Rp)" htmlFor={`harga-${item.idDetailPembelian}`} wajib>
              <Input id={`harga-${item.idDetailPembelian}`} type="text" inputMode="decimal" required value={item.hargaSatuan} onChange={(event) => setItems((sebelumnya) => sebelumnya.map((baris, i) => i === indeks ? { ...baris, hargaSatuan: event.target.value } : baris))} />
            </KolomForm>
          </div>
        ))}
      </div>
      <div><Button type="submit" disabled={sedangProses}>{sedangProses ? 'Menyimpan...' : 'Konfirmasi penerimaan'}</Button></div>
    </form>
  );
}