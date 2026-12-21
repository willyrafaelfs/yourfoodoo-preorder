'use client';

import { useActionState, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { z } from 'zod';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { KolomForm } from '@/components/umum/kolom-form';
import { TombolSimpan } from '@/components/umum/tombol-simpan';
import { HASIL_AWAL, type HasilAksi } from '@/lib/util/hasil-aksi';
import { skemaSupplier } from '../validasi';

// [AI] prompt: "Buat form tambah dan ubah supplier di /admin/supplier/baru dan /admin/supplier/[id]/ubah dengan validasi di browser, serta Server Action tambahSupplier dan ubahSupplier."
// Tugas 7 · Gerry
type PropsFormSupplier = {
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

// [AI] prompt: "Buat form tambah dan ubah supplier di /admin/supplier/baru dan /admin/supplier/[id]/ubah dengan validasi di browser, serta Server Action tambahSupplier dan ubahSupplier."
// Tugas 7 · Gerry
export function FormSupplier({
  aksi,
  data,
  teksTombol = 'Simpan',
}: PropsFormSupplier) {
  const [state, aksiForm] = useActionState(aksi, HASIL_AWAL);
  const [galatBrowser, setGalatBrowser] = useState<HasilAksi['galat']>();
  // [AI] prompt: "tutup PR nya, kemudian punya gerry yang sudah benar kita approve lalu perbaikannya aku yang buat" (memperbaiki: isian form kembali ke awal setelah ditolak server)
  //   Tugas 8 · Willy
  const statusAwal = state.nilai ? state.nilai.statusAktif === 'true' : (data?.statusAktif ?? true);
  const galat = galatBrowser ?? state.galat;

  function periksaSebelumKirim(e: FormEvent<HTMLFormElement>) {
    const isian = Object.fromEntries(new FormData(e.currentTarget));
    const hasil = skemaSupplier.safeParse(isian);
    if (!hasil.success) {
      e.preventDefault();
      setGalatBrowser(z.flattenError(hasil.error).fieldErrors);
    } else {
      setGalatBrowser(undefined);
    }
  }

  return (
    <form
      action={aksiForm}
      onSubmit={periksaSebelumKirim}
      className="grid max-w-xl gap-5"
    >
      {state.pesan && !state.berhasil && (
        <Alert variant="destructive">
          <AlertDescription>{state.pesan}</AlertDescription>
        </Alert>
      )}

      <KolomForm label="Nama toko" htmlFor="namaToko" wajib galat={galat?.namaToko}>
        <Input
          id="namaToko"
          name="namaToko"
          required
          minLength={3}
          maxLength={100}
          defaultValue={state.nilai?.namaToko ?? data?.namaToko}
          aria-invalid={!!galat?.namaToko}
        />
      </KolomForm>

      <KolomForm label="Nama kontak" htmlFor="namaKontak" galat={galat?.namaKontak}>
        <Input
          id="namaKontak"
          name="namaKontak"
          maxLength={100}
          defaultValue={state.nilai?.namaKontak ?? data?.namaKontak ?? ''}
          aria-invalid={!!galat?.namaKontak}
        />
      </KolomForm>

      <KolomForm
        label="No. HP / WhatsApp"
        htmlFor="noHp"
        petunjuk="Opsional. Bila diisi, gunakan awalan 08 atau 628 (10–15 digit angka)."
        galat={galat?.noHp}
      >
        <Input
          id="noHp"
          name="noHp"
          type="tel"
          inputMode="numeric"
          maxLength={15}
          defaultValue={state.nilai?.noHp ?? data?.noHp ?? ''}
          aria-invalid={!!galat?.noHp}
        />
      </KolomForm>

      <KolomForm label="Alamat" htmlFor="alamat" galat={galat?.alamat}>
        <Textarea
          id="alamat"
          name="alamat"
          rows={3}
          maxLength={500}
          defaultValue={state.nilai?.alamat ?? data?.alamat ?? ''}
          aria-invalid={!!galat?.alamat}
        />
      </KolomForm>

      <KolomForm
        label="Barang dipasok"
        htmlFor="barangDipasok"
        petunjuk="Contoh: Tepung, butter, gula, cokelat."
        galat={galat?.barangDipasok}
      >
        <Input
          id="barangDipasok"
          name="barangDipasok"
          maxLength={255}
          defaultValue={state.nilai?.barangDipasok ?? data?.barangDipasok ?? ''}
          aria-invalid={!!galat?.barangDipasok}
        />
      </KolomForm>

      <div className="flex items-center gap-2.5">
        {/* [AI] prompt: "tutup PR nya, kemudian punya gerry yang sudah benar kita approve lalu perbaikannya aku yang buat" (memperbaiki: isian form kembali ke awal setelah ditolak server) */}
        {/*   Tugas 8 · Willy */}
        {/* React 19 mereset form setelah action; key memasang ulang centang dengan nilai yang terakhir dikirim.
            Tanpa itu, centang yang dimatikan menyala lagi dan data tersimpan aktif tanpa disadari. */}
        <Checkbox
          key={state.nilai?.statusAktif}
          id="statusAktif"
          name="statusAktif"
          value="true"
          defaultChecked={statusAwal}
        />
        <Label htmlFor="statusAktif">Supplier aktif (tampil di pilihan form)</Label>
      </div>

      <div className="flex gap-3 pt-2">
        <TombolSimpan teks={teksTombol} />
        <Button variant="outline" asChild>
          <Link href="/admin/supplier">Batal</Link>
        </Button>
      </div>
    </form>
  );
}
