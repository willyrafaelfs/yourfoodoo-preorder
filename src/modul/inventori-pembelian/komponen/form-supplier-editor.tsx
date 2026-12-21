'use client';

import { useActionState, useState, type FormEvent } from 'react';
import { z } from 'zod';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { KolomForm } from '@/components/umum/kolom-form';
import { TombolSimpan } from '@/components/umum/tombol-simpan';
import { HASIL_AWAL, type HasilAksi } from '@/lib/util/hasil-aksi';
import { skemaSupplier } from '../validasi';

// [AI] prompt: "boleh perbaiki dulu lalu commit"
type PropsFormSupplierEditor = {
  aksi: (state: HasilAksi, formData: FormData) => Promise<HasilAksi>;
  data?: {
    namaToko: string;
    namaKontak: string | null;
    noHp: string | null;
    alamat: string | null;
    barangDipasok: string | null;
    statusAktif: boolean;
  };
  teksTombol?: string;
};

// [AI] prompt: "boleh perbaiki dulu lalu commit"
export function FormSupplierEditor({
  aksi,
  data,
  teksTombol = 'Simpan',
}: PropsFormSupplierEditor) {
  const [state, aksiForm] = useActionState(aksi, HASIL_AWAL);
  const [galatBrowser, setGalatBrowser] = useState<HasilAksi['galat']>();
  const galat = galatBrowser ?? state.galat;

  return (
    <form
      action={aksiForm}
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        const hasil = skemaSupplier.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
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
      <KolomForm label="Nama toko" htmlFor="namaToko" wajib galat={galat?.namaToko}>
        <Input id="namaToko" name="namaToko" required minLength={3} maxLength={100} defaultValue={state.nilai?.namaToko ?? data?.namaToko ?? ''} />
      </KolomForm>
      <KolomForm label="Nama kontak" htmlFor="namaKontak" galat={galat?.namaKontak}>
        <Input id="namaKontak" name="namaKontak" maxLength={100} defaultValue={state.nilai?.namaKontak ?? data?.namaKontak ?? ''} />
      </KolomForm>
      <KolomForm label="No. HP / WhatsApp" htmlFor="noHp" galat={galat?.noHp}>
        <Input id="noHp" name="noHp" type="tel" inputMode="numeric" defaultValue={state.nilai?.noHp ?? data?.noHp ?? ''} />
      </KolomForm>
      <KolomForm label="Alamat" htmlFor="alamat" galat={galat?.alamat}>
        <Textarea id="alamat" name="alamat" maxLength={500} defaultValue={state.nilai?.alamat ?? data?.alamat ?? ''} />
      </KolomForm>
      <KolomForm label="Barang yang dipasok" htmlFor="barangDipasok" galat={galat?.barangDipasok}>
        <Input id="barangDipasok" name="barangDipasok" maxLength={255} defaultValue={state.nilai?.barangDipasok ?? data?.barangDipasok ?? ''} />
      </KolomForm>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="statusAktif"
          value="true"
          defaultChecked={state.nilai ? state.nilai.statusAktif === 'true' : (data?.statusAktif ?? true)}
          className="size-4 accent-primary"
        />
        Supplier aktif
      </label>
      <TombolSimpan teks={teksTombol} />
    </form>
  );
}