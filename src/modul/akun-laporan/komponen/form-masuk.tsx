'use client';

import { useActionState, useState, type FormEvent } from 'react';
import { z } from 'zod';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { KolomForm } from '@/components/umum/kolom-form';
import { HASIL_AWAL, type HasilAksi } from '@/lib/util/hasil-aksi';
import { masuk } from '../actions-sesi';
import { skemaMasuk } from '../validasi';

// [AI] prompt: "Buat halaman /masuk dan Server Action masuk yang memeriksa email dan password dengan bcrypt, membuat sesi di tabel sesi dengan token acak di cookie HttpOnly berumur 8 jam, serta aksi keluar yang menghapus sesi dan cookie."
//   Tugas 8 · Willy
// Pola sama dengan form lain: diperiksa di browser dulu (cepat), lalu diperiksa ulang di Server Action (aman).
export function FormMasuk() {
  const [state, aksiForm, sedangMasuk] = useActionState(masuk, HASIL_AWAL);
  const [galatBrowser, setGalatBrowser] = useState<HasilAksi['galat']>();
  const galat = galatBrowser ?? state.galat;

  function periksaSebelumKirim(e: FormEvent<HTMLFormElement>) {
    const hasil = skemaMasuk.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!hasil.success) {
      e.preventDefault();
      setGalatBrowser(z.flattenError(hasil.error).fieldErrors);
    } else {
      setGalatBrowser(undefined);
    }
  }

  return (
    <form action={aksiForm} onSubmit={periksaSebelumKirim} className="grid gap-4">
      {state.pesan && !state.berhasil && (
        <Alert variant="destructive">
          <AlertDescription>{state.pesan}</AlertDescription>
        </Alert>
      )}

      <KolomForm label="Email" htmlFor="email" galat={galat?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          maxLength={100}
          defaultValue={state.nilai?.email}
          aria-invalid={!!galat?.email}
          className="h-11"
        />
      </KolomForm>

      {/* Tanpa defaultValue: password selalu kosong lagi setelah gagal masuk. */}
      <KolomForm label="Password" htmlFor="password" galat={galat?.password}>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={!!galat?.password}
          className="h-11"
        />
      </KolomForm>

      <Button type="submit" disabled={sedangMasuk} className="h-11 w-full text-base">
        {sedangMasuk ? 'Memeriksa...' : 'Masuk'}
      </Button>
    </form>
  );
}
