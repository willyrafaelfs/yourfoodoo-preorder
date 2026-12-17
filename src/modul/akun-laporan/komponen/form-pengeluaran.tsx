'use client';

import { useActionState, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { z } from 'zod';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { KolomForm } from '@/components/umum/kolom-form';
import { Pilihan } from '@/components/umum/pilihan';
import { TombolSimpan } from '@/components/umum/tombol-simpan';
import { HASIL_AWAL, type HasilAksi } from '@/lib/util/hasil-aksi';
import { KATEGORI_PENGELUARAN, NILAI_KATEGORI_PENGELUARAN, skemaPengeluaran } from '../validasi';

// [AI] prompt: "Buat halaman /admin/pengeluaran/baru berisi form catat pengeluaran dengan validasi di browser, serta Server Action tambahPengeluaran yang menyimpan data ke basis data."
type PropsFormPengeluaran = {
  aksi: (state: HasilAksi, formData: FormData) => Promise<HasilAksi>;
  // Dihitung di server (WIB) lalu dikirim ke sini, agar default dan batas `max` sama dengan aturan server.
  tanggalHariIni: string;
  // Diisi saat mengubah data; kosong saat mencatat data baru.
  data?: { tanggal: string; kategori: string; deskripsi: string; nominal: string };
  teksTombol?: string;
};

// [AI] prompt: "Buat halaman /admin/pengeluaran/baru berisi form catat pengeluaran dengan validasi di browser, serta Server Action tambahPengeluaran yang menyimpan data ke basis data."
// Satu form untuk catat dan ubah. Validasi dua lapis di browser:
// 1) atribut HTML (required, maxLength, max) dicek browser sebelum form terkirim;
// 2) skemaPengeluaran (Zod) yang sama dengan server dicek di onSubmit.
// Setelah itu server tetap memvalidasi ulang di Server Action.
export function FormPengeluaran({ aksi, tanggalHariIni, data, teksTombol = 'Simpan' }: PropsFormPengeluaran) {
  const [state, aksiForm] = useActionState(aksi, HASIL_AWAL);
  const [galatBrowser, setGalatBrowser] = useState<HasilAksi['galat']>();
  const galat = galatBrowser ?? state.galat;

  function periksaSebelumKirim(e: FormEvent<HTMLFormElement>) {
    const isian = Object.fromEntries(new FormData(e.currentTarget));
    const hasil = skemaPengeluaran.safeParse(isian);
    if (!hasil.success) {
      e.preventDefault(); // batalkan pengiriman, tampilkan galat tanpa ke server
      setGalatBrowser(z.flattenError(hasil.error).fieldErrors);
    } else {
      setGalatBrowser(undefined);
    }
  }

  // React 19 mengosongkan form setelah action selesai. Isian terakhir (state.nilai) dipakai lebih dulu
  // sebagai defaultValue sehingga isian tetap tampil bila gagal simpan.
  return (
    <form action={aksiForm} onSubmit={periksaSebelumKirim} className="grid max-w-xl gap-5">
      {state.pesan && !state.berhasil && (
        <Alert variant="destructive">
          <AlertDescription>{state.pesan}</AlertDescription>
        </Alert>
      )}

      <KolomForm label="Tanggal" htmlFor="tanggal" wajib galat={galat?.tanggal}>
        <Input
          id="tanggal"
          name="tanggal"
          type="date"
          required
          max={tanggalHariIni}
          defaultValue={state.nilai?.tanggal ?? data?.tanggal ?? tanggalHariIni}
          aria-invalid={!!galat?.tanggal}
          className="w-48"
        />
      </KolomForm>

      <KolomForm label="Kategori" htmlFor="kategori" wajib galat={galat?.kategori}>
        <Pilihan
          id="kategori"
          name="kategori"
          required
          defaultValue={state.nilai?.kategori ?? data?.kategori ?? ''}
          aria-invalid={!!galat?.kategori}
        >
          <option value="" disabled>
            Pilih kategori
          </option>
          {NILAI_KATEGORI_PENGELUARAN.map((nilai) => (
            <option key={nilai} value={nilai}>
              {KATEGORI_PENGELUARAN[nilai]}
            </option>
          ))}
        </Pilihan>
      </KolomForm>

      <KolomForm
        label="Deskripsi"
        htmlFor="deskripsi"
        wajib
        petunjuk="Contoh: Isi ulang gas 3 kg, atau Kurir antar pesanan YF-261114-003."
        galat={galat?.deskripsi}
      >
        <Input
          id="deskripsi"
          name="deskripsi"
          required
          maxLength={255}
          defaultValue={state.nilai?.deskripsi ?? data?.deskripsi}
          aria-invalid={!!galat?.deskripsi}
        />
      </KolomForm>

      <KolomForm
        label="Nominal (Rp)"
        htmlFor="nominal"
        wajib
        petunjuk="Angka saja tanpa titik, misalnya 22000."
        galat={galat?.nominal}
      >
        {/* type="text" + inputMode="numeric": keyboard angka di HP, tetapi tanpa tombol panah dan
            tanpa menerima "e" atau "-" seperti type="number". Aturan angka dicek oleh Zod. */}
        <Input
          id="nominal"
          name="nominal"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          required
          maxLength={9}
          defaultValue={state.nilai?.nominal ?? data?.nominal}
          aria-invalid={!!galat?.nominal}
          className="w-48"
        />
      </KolomForm>

      <div className="flex gap-2">
        <TombolSimpan teks={teksTombol} />
        <Button variant="outline" asChild>
          <Link href="/admin/pengeluaran">Batal</Link>
        </Button>
      </div>
    </form>
  );
}
