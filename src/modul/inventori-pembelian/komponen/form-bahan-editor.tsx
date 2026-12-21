'use client';

import { useActionState, useState, type FormEvent } from 'react';
import { z } from 'zod';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Pilihan } from '@/components/umum/pilihan';
import { KolomForm } from '@/components/umum/kolom-form';
import { TombolSimpan } from '@/components/umum/tombol-simpan';
import { HASIL_AWAL, type HasilAksi } from '@/lib/util/hasil-aksi';
import { NILAI_JENIS_BAHAN, NILAI_SATUAN_BAHAN, skemaBahan } from '../validasi';

// [AI] prompt: "boleh perbaiki dulu lalu commit"
type PropsFormBahanEditor = {
  aksi: (state: HasilAksi, formData: FormData) => Promise<HasilAksi>;
  daftarSupplierAktif: { idSupplier: number; namaToko: string; statusAktif: boolean }[];
  data?: {
    namaBahan: string;
    jenis: string;
    satuan: string;
    stokMinimum: string;
    kelipatanBeli: string;
    idSupplier: number | null;
    statusAktif: boolean;
  };
  teksTombol?: string;
};

// [AI] prompt: "boleh perbaiki dulu lalu commit"
export function FormBahanEditor({
  aksi,
  daftarSupplierAktif,
  data,
  teksTombol = 'Simpan',
}: PropsFormBahanEditor) {
  const [state, aksiForm] = useActionState(aksi, HASIL_AWAL);
  const [galatBrowser, setGalatBrowser] = useState<HasilAksi['galat']>();
  const galat = galatBrowser ?? state.galat;

  return (
    <form
      action={aksiForm}
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        const hasil = skemaBahan.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
        if (!hasil.success) {
          event.preventDefault();
          setGalatBrowser(z.flattenError(hasil.error).fieldErrors);
        } else {
          setGalatBrowser(undefined);
        }
      }}
      className="grid max-w-xl gap-5"
    >
      {state.pesan && !state.berhasil && (
        <Alert variant="destructive"><AlertDescription>{state.pesan}</AlertDescription></Alert>
      )}
      <KolomForm label="Nama bahan" htmlFor="namaBahan" wajib galat={galat?.namaBahan}>
        <Input id="namaBahan" name="namaBahan" required maxLength={100} defaultValue={state.nilai?.namaBahan ?? data?.namaBahan ?? ''} />
      </KolomForm>
      <div className="grid gap-5 sm:grid-cols-2">
        <KolomForm label="Jenis" htmlFor="jenis" wajib galat={galat?.jenis}>
          <Pilihan id="jenis" name="jenis" defaultValue={state.nilai?.jenis ?? data?.jenis ?? ''}>
            <option value="">Pilih jenis</option>
            {NILAI_JENIS_BAHAN.map((jenis) => <option key={jenis} value={jenis}>{jenis === 'bahan' ? 'Bahan kue' : 'Kemasan'}</option>)}
          </Pilihan>
        </KolomForm>
        <KolomForm label="Satuan" htmlFor="satuan" wajib galat={galat?.satuan}>
          <Pilihan id="satuan" name="satuan" defaultValue={state.nilai?.satuan ?? data?.satuan ?? ''}>
            <option value="">Pilih satuan</option>
            {NILAI_SATUAN_BAHAN.map((satuan) => <option key={satuan} value={satuan}>{satuan}</option>)}
          </Pilihan>
        </KolomForm>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <KolomForm label="Stok minimum" htmlFor="stokMinimum" wajib galat={galat?.stokMinimum}>
          <Input id="stokMinimum" name="stokMinimum" type="number" min="0" max="999999" step="0.001" required defaultValue={state.nilai?.stokMinimum ?? data?.stokMinimum ?? '0'} />
        </KolomForm>
        <KolomForm label="Kelipatan beli" htmlFor="kelipatanBeli" wajib galat={galat?.kelipatanBeli}>
          <Input id="kelipatanBeli" name="kelipatanBeli" type="number" min="0.001" max="999999" step="0.001" required defaultValue={state.nilai?.kelipatanBeli ?? data?.kelipatanBeli ?? '1'} />
        </KolomForm>
      </div>
      <KolomForm label="Supplier langganan" htmlFor="idSupplier" galat={galat?.idSupplier}>
        <Pilihan id="idSupplier" name="idSupplier" defaultValue={state.nilai?.idSupplier ?? String(data?.idSupplier ?? '')}>
          <option value="">Tidak ada</option>
          {daftarSupplierAktif.map((supplier) => (
            <option key={supplier.idSupplier} value={supplier.idSupplier}>{supplier.namaToko}{!supplier.statusAktif ? ' · nonaktif dari data lama' : ''}</option>
          ))}
        </Pilihan>
      </KolomForm>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="statusAktif"
          value="true"
          defaultChecked={state.nilai ? state.nilai.statusAktif === 'true' : (data?.statusAktif ?? true)}
          className="size-4 accent-primary"
        />
        Bahan aktif
      </label>
      <TombolSimpan teks={teksTombol} />
    </form>
  );
}