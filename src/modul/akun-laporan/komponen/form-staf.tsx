'use client';

import { useActionState, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { z } from 'zod';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { KolomForm } from '@/components/umum/kolom-form';
import { Pilihan } from '@/components/umum/pilihan';
import { TombolSimpan } from '@/components/umum/tombol-simpan';
import { HASIL_AWAL, type HasilAksi } from '@/lib/util/hasil-aksi';
import { LABEL_PERAN_STAF, NILAI_PERAN_STAF, skemaTambahStaf, skemaUbahStaf } from '../validasi';

// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
type PropsFormStaf = {
  aksi: (state: HasilAksi, formData: FormData) => Promise<HasilAksi>;
  // Diisi saat mengubah akun; kosong saat menambah. Tidak memuat password maupun hash-nya.
  data?: { nama: string; email: string; peran: string; statusAktif: boolean };
};

// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
// Satu form untuk tambah dan ubah. Bedanya: password wajib saat tambah, opsional saat ubah.
export function FormStaf({ aksi, data }: PropsFormStaf) {
  const [state, aksiForm] = useActionState(aksi, HASIL_AWAL);
  const [galatBrowser, setGalatBrowser] = useState<HasilAksi['galat']>();
  const galat = galatBrowser ?? state.galat;
  const sedangMenambah = !data;
  const statusAwal = state.nilai ? state.nilai.statusAktif === 'true' : (data?.statusAktif ?? true);

  function periksaSebelumKirim(e: FormEvent<HTMLFormElement>) {
    const skema = sedangMenambah ? skemaTambahStaf : skemaUbahStaf;
    const hasil = skema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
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

      <KolomForm label="Nama" htmlFor="nama" wajib galat={galat?.nama}>
        <Input
          id="nama"
          name="nama"
          required
          maxLength={100}
          defaultValue={state.nilai?.nama ?? data?.nama}
          aria-invalid={!!galat?.nama}
        />
      </KolomForm>

      <KolomForm label="Email" htmlFor="email" wajib petunjuk="Dipakai untuk masuk." galat={galat?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="off"
          required
          maxLength={100}
          defaultValue={state.nilai?.email ?? data?.email}
          aria-invalid={!!galat?.email}
        />
      </KolomForm>

      <KolomForm label="Peran" htmlFor="peran" wajib galat={galat?.peran}>
        {/* key memaksa <select> dibuat ulang setelah server menolak; tanpa itu pilihannya kembali ke nilai awal. */}
        <Pilihan
          key={state.nilai?.peran}
          id="peran"
          name="peran"
          required
          defaultValue={state.nilai?.peran ?? data?.peran ?? 'staf_dapur'}
          aria-invalid={!!galat?.peran}
          className="w-48"
        >
          {NILAI_PERAN_STAF.map((nilai) => (
            <option key={nilai} value={nilai}>
              {LABEL_PERAN_STAF[nilai]}
            </option>
          ))}
        </Pilihan>
      </KolomForm>

      {/* Tanpa maxLength: browser akan memotong password yang ditempel tanpa memberi tahu. */}
      <KolomForm
        label={sedangMenambah ? 'Password' : 'Password baru'}
        htmlFor="password"
        wajib={sedangMenambah}
        petunjuk={
          sedangMenambah
            ? '8 sampai 72 karakter, minimal satu huruf dan satu angka.'
            : 'Kosongkan bila tidak ingin mengganti. 8 sampai 72 karakter, minimal satu huruf dan satu angka.'
        }
        galat={galat?.password}
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required={sedangMenambah}
          aria-invalid={!!galat?.password}
        />
      </KolomForm>

      <KolomForm
        label={sedangMenambah ? 'Konfirmasi password' : 'Konfirmasi password baru'}
        htmlFor="konfirmasiPassword"
        wajib={sedangMenambah}
        galat={galat?.konfirmasiPassword}
      >
        <Input
          id="konfirmasiPassword"
          name="konfirmasiPassword"
          type="password"
          autoComplete="new-password"
          required={sedangMenambah}
          aria-invalid={!!galat?.konfirmasiPassword}
        />
      </KolomForm>

      <div className="grid gap-1.5">
        <div className="flex items-center gap-2.5">
          {/* key: sama seperti Peran. Tanpa itu, centang yang dimatikan menyala lagi setelah server menolak,
              sehingga akun tersimpan aktif tanpa disadari. */}
          <Checkbox
            key={state.nilai?.statusAktif}
            id="statusAktif"
            name="statusAktif"
            value="true"
            defaultChecked={statusAwal}
          />
          <Label htmlFor="statusAktif">Akun aktif (bisa masuk)</Label>
        </div>
        {!sedangMenambah && (
          <p className="text-xs text-muted-foreground">
            Mengganti password, peran, atau status akan mengeluarkan akun ini dari semua perangkat.
          </p>
        )}
      </div>

      <div className="flex gap-2">
        <TombolSimpan teks={sedangMenambah ? 'Simpan akun' : 'Simpan perubahan'} />
        <Button variant="outline" asChild>
          <Link href="/admin/staf">Batal</Link>
        </Button>
      </div>
    </form>
  );
}
