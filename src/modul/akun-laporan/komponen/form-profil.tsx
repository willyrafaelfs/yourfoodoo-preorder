'use client';

import { useActionState, useState, type FormEvent } from 'react';
import { z } from 'zod';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { KolomForm } from '@/components/umum/kolom-form';
import { TombolSimpan } from '@/components/umum/tombol-simpan';
import { HASIL_AWAL, type HasilAksi } from '@/lib/util/hasil-aksi';
import { simpanProfil } from '../actions-profil';
import { skemaProfil } from '../validasi';

// [AI] prompt: "Buat halaman /profil untuk melengkapi nama, nomor WhatsApp, alamat, dan patokan pelanggan dengan validasi server, fungsi wajibPelangganLengkap sesuai kontrak, serta perluas proxy dan layout toko untuk halaman pelanggan."
//   Tugas 9 · Willy
type PropsFormProfil = {
  data: { nama: string; email: string; noHp: string | null; alamat: string | null; patokanAlamat: string | null };
  lanjut: string; // '' bila /profil dibuka dari menu
};

// [AI] prompt: "Buat halaman /profil untuk melengkapi nama, nomor WhatsApp, alamat, dan patokan pelanggan dengan validasi server, fungsi wajibPelangganLengkap sesuai kontrak, serta perluas proxy dan layout toko untuk halaman pelanggan."
//   Tugas 9 · Willy
// Pola sama dengan form lain: diperiksa di browser dulu (cepat), lalu diperiksa ulang di Server Action (aman).
export function FormProfil({ data, lanjut }: PropsFormProfil) {
  const [state, aksiForm] = useActionState(simpanProfil, HASIL_AWAL);
  const [galatBrowser, setGalatBrowser] = useState<HasilAksi['galat']>();
  const galat = galatBrowser ?? state.galat;

  function periksaSebelumKirim(e: FormEvent<HTMLFormElement>) {
    const hasil = skemaProfil.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!hasil.success) {
      e.preventDefault();
      setGalatBrowser(z.flattenError(hasil.error).fieldErrors);
    } else {
      setGalatBrowser(undefined);
    }
  }

  return (
    <form action={aksiForm} onSubmit={periksaSebelumKirim} className="grid max-w-xl gap-5">
      {state.pesan && !state.berhasil && (
        <Alert variant="destructive">
          <AlertDescription>{state.pesan}</AlertDescription>
        </Alert>
      )}

      {/* Tujuan setelah tersimpan; diperiksa ulang di server dengan ambilLanjutAman(). */}
      <input type="hidden" name="lanjut" value={lanjut} />

      {/* Email berasal dari akun Google, jadi hanya ditampilkan. */}
      <KolomForm label="Email" htmlFor="email" petunjuk="Dari akun Google, tidak bisa diubah di sini.">
        <Input id="email" value={data.email} readOnly disabled />
      </KolomForm>

      <KolomForm label="Nama" htmlFor="nama" wajib galat={galat?.nama}>
        <Input
          id="nama"
          name="nama"
          required
          maxLength={100}
          autoComplete="name"
          defaultValue={state.nilai?.nama ?? data.nama}
          aria-invalid={!!galat?.nama}
        />
      </KolomForm>

      <KolomForm
        label="Nomor WhatsApp"
        htmlFor="noHp"
        wajib
        petunjuk="Diawali 08 atau 628, contoh: 081234567890. Dipakai admin untuk konfirmasi pesanan."
        galat={galat?.noHp}
      >
        <Input
          id="noHp"
          name="noHp"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          required
          maxLength={20}
          defaultValue={state.nilai?.noHp ?? data.noHp ?? ''}
          aria-invalid={!!galat?.noHp}
          className="w-56"
        />
      </KolomForm>

      <KolomForm
        label="Alamat"
        htmlFor="alamat"
        wajib
        petunjuk="Nama jalan, nomor rumah, RT/RW, kelurahan, dan kecamatan."
        galat={galat?.alamat}
      >
        <Textarea
          id="alamat"
          name="alamat"
          required
          maxLength={500}
          rows={3}
          autoComplete="street-address"
          defaultValue={state.nilai?.alamat ?? data.alamat ?? ''}
          aria-invalid={!!galat?.alamat}
        />
      </KolomForm>

      <KolomForm
        label="Patokan"
        htmlFor="patokanAlamat"
        petunjuk="Opsional, misalnya: pagar hijau sebelah masjid."
        galat={galat?.patokanAlamat}
      >
        <Input
          id="patokanAlamat"
          name="patokanAlamat"
          maxLength={150}
          defaultValue={state.nilai?.patokanAlamat ?? data.patokanAlamat ?? ''}
          aria-invalid={!!galat?.patokanAlamat}
        />
      </KolomForm>

      <div>
        <TombolSimpan teks={lanjut ? 'Simpan dan lanjutkan' : 'Simpan profil'} />
      </div>
    </form>
  );
}
