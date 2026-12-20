'use client';

import { useActionState, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { z } from 'zod';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { KolomForm } from '@/components/umum/kolom-form';
import { Pilihan } from '@/components/umum/pilihan';
import { TombolSimpan } from '@/components/umum/tombol-simpan';
import { formatAngka } from '@/lib/util/format-angka';
import { HASIL_AWAL, type HasilAksi } from '@/lib/util/hasil-aksi';
import type { ambilBahanAktifUntukPilihan } from '../queries';
import {
  JUMLAH_MAKSIMUM,
  LABEL_ARAH_PENYESUAIAN,
  NILAI_ARAH_PENYESUAIAN,
  skemaPenyesuaian,
  skemaUbahPenyesuaian,
  type ArahPenyesuaian,
} from '../validasi';

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
type DataUbahPenyesuaian = {
  namaBahan: string;
  satuan: string;
  stokSaatIni: string;
  arah: ArahPenyesuaian;
  jumlah: string;
  keterangan: string;
};

// [AI] prompt: "Lanjutkan ke LANGKAH 3 sesuai panduan project: implementasikan catatMutasiStok, buat Server Action pada actions.ts, form penyesuaian stok, dan halaman /dapur/stok/penyesuaian/baru secara transaksional serta cegah stok negatif."
//   Tugas 7 · Adelio
type PropsFormPenyesuaian = {
  aksi: (state: HasilAksi, formData: FormData) => Promise<HasilAksi>;
  daftarBahanAktif?: Awaited<ReturnType<typeof ambilBahanAktifUntukPilihan>>;
  data?: DataUbahPenyesuaian;
  teksTombol?: string;
};

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
// Satu form untuk catat baru dan ubah/koreksi penyesuaian stok (W-21).
// Pada mode ubah (`data` terisi), bahan bersifat tetap dan tidak bisa diganti.
export function FormPenyesuaian({
  aksi,
  daftarBahanAktif = [],
  data,
  teksTombol = 'Simpan penyesuaian',
}: PropsFormPenyesuaian) {
  const [state, aksiForm] = useActionState(aksi, HASIL_AWAL);
  const [galatBrowser, setGalatBrowser] = useState<HasilAksi['galat']>();
  const galat = galatBrowser ?? state.galat;
  const modeUbah = !!data;

  function periksaSebelumKirim(e: FormEvent<HTMLFormElement>) {
    const isian = Object.fromEntries(new FormData(e.currentTarget));
    const skema = modeUbah ? skemaUbahPenyesuaian : skemaPenyesuaian;
    const hasil = skema.safeParse(isian);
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
      className="grid gap-5"
    >
      {state.pesan && !state.berhasil && (
        <Alert variant="destructive">
          <AlertDescription>{state.pesan}</AlertDescription>
        </Alert>
      )}

      {modeUbah ? (
        <div className="rounded-lg border bg-muted/50 p-3.5 text-sm">
          <p className="text-xs text-muted-foreground">Bahan baku (tetap)</p>
          <p className="font-semibold">{data.namaBahan}</p>
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            Stok saat ini: {formatAngka(data.stokSaatIni)} {data.satuan}
          </p>
        </div>
      ) : (
        <KolomForm label="Bahan baku" htmlFor="idBahan" wajib galat={galat?.idBahan}>
          <Pilihan
            id="idBahan"
            name="idBahan"
            required
            defaultValue={state.nilai?.idBahan ?? ''}
            aria-invalid={!!galat?.idBahan}
            className="h-11 text-base"
          >
            <option value="" disabled>
              Pilih bahan baku
            </option>
            {daftarBahanAktif.map((bahan) => (
              <option key={bahan.idBahan} value={bahan.idBahan}>
                {bahan.namaBahan} (stok: {formatAngka(bahan.stokSaatIni)}{' '}
                {bahan.satuan})
              </option>
            ))}
          </Pilihan>
        </KolomForm>
      )}

      <KolomForm label="Arah penyesuaian" htmlFor="arah" wajib galat={galat?.arah}>
        <Pilihan
          id="arah"
          name="arah"
          required
          defaultValue={state.nilai?.arah ?? data?.arah ?? 'kurangi'}
          aria-invalid={!!galat?.arah}
          className="h-11 text-base"
        >
          {NILAI_ARAH_PENYESUAIAN.map((nilai) => (
            <option key={nilai} value={nilai}>
              {LABEL_ARAH_PENYESUAIAN[nilai]}
            </option>
          ))}
        </Pilihan>
      </KolomForm>

      <KolomForm
        label="Jumlah"
        htmlFor="jumlah"
        wajib
        petunjuk={
          // [AI] prompt: "Perbaiki ubahPenyesuaian agar mengubah baris penyesuaian terakhir secara langsung dan menyesuaikan stok dengan selisihnya dalam satu transaksi."
          modeUbah
            ? `Jika arah atau jumlah diubah, stok bahan ikut disesuaikan (maksimal ${JUMLAH_MAKSIMUM}).`
            : `Lebih dari 0, maksimal 3 angka desimal (maksimal ${JUMLAH_MAKSIMUM}). Satuan mengikuti bahan yang dipilih.`
        }
        galat={galat?.jumlah}
      >
        <Input
          id="jumlah"
          name="jumlah"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          required
          defaultValue={state.nilai?.jumlah ?? data?.jumlah}
          aria-invalid={!!galat?.jumlah}
          className="h-11 text-base"
        />
      </KolomForm>

      <KolomForm
        label="Keterangan"
        htmlFor="keterangan"
        wajib
        petunjuk={
          modeUbah
            ? 'Mengubah keterangan saja tidak mengubah stok bahan.'
            : 'Minimal 5 karakter. Contoh: Telur pecah saat ditata di kulkas.'
        }
        galat={galat?.keterangan}
      >
        <Textarea
          id="keterangan"
          name="keterangan"
          required
          minLength={5}
          maxLength={255}
          rows={3}
          defaultValue={state.nilai?.keterangan ?? data?.keterangan}
          aria-invalid={!!galat?.keterangan}
          className="text-base"
        />
      </KolomForm>

      <div className="flex flex-wrap gap-3 pt-1">
        <TombolSimpan teks={teksTombol} />
        <Button variant="outline" asChild>
          <Link href="/dapur/stok">Batal</Link>
        </Button>
      </div>
    </form>
  );
}
