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
  formatSelisihDariMili,
  hitungSelisihMili,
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
  jumlah: string; // tanpa tanda, desimal koma, untuk isian form
  jumlahTersimpan: string; // bertanda, apa adanya dari basis data, untuk menghitung peringatan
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
  const [peringatanStok, setPeringatanStok] = useState<string>();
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

  // [AI] prompt: "Perbaiki form penyesuaian agar menerima desimal koma, mempertahankan pilihan setelah ditolak server, dan memperingatkan bila pengurangan melebihi stok."
  // Peringatan saja, tidak menahan submit: stok di layar bisa sudah basi, jadi keputusan tetap di server.
  function periksaStok(e: FormEvent<HTMLFormElement>) {
    const isian = Object.fromEntries(new FormData(e.currentTarget));
    const hasil = skemaUbahPenyesuaian
      .pick({ arah: true, jumlah: true })
      .safeParse(isian);
    const bahan =
      data ?? daftarBahanAktif.find((b) => String(b.idBahan) === isian.idBahan);
    if (!hasil.success || !bahan) {
      setPeringatanStok(undefined);
      return;
    }

    // Mode ubah: yang mengubah stok hanya selisih dari jumlah yang sudah tersimpan.
    const selisihMili = hitungSelisihMili(
      data?.jumlahTersimpan ?? 0,
      hasil.data.arah,
      hasil.data.jumlah,
    );
    const stokMili = Math.round(Number(bahan.stokSaatIni) * 1000);
    setPeringatanStok(
      stokMili + selisihMili < 0
        ? `Stok ${bahan.namaBahan} saat ini ${formatAngka(bahan.stokSaatIni)} ${bahan.satuan}. Pengurangan ${formatAngka(formatSelisihDariMili(-selisihMili))} ${bahan.satuan} membuat stok minus.`
        : undefined,
    );
  }

  return (
    <form
      action={aksiForm}
      onSubmit={periksaSebelumKirim}
      onChange={periksaStok}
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
            // [AI] prompt: "Perbaiki form penyesuaian agar menerima desimal koma, mempertahankan pilihan setelah ditolak server, dan memperingatkan bila pengurangan melebihi stok."
            // React 19 mereset form setelah action, dan <select> kembali ke pilihan saat pertama dipasang.
            // key yang berubah memasang ulang <select> dengan pilihan terakhir pengguna.
            key={state.nilai?.idBahan}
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
          // [AI] prompt: "Perbaiki form penyesuaian agar menerima desimal koma, mempertahankan pilihan setelah ditolak server, dan memperingatkan bila pengurangan melebihi stok."
          key={state.nilai?.arah} // alasan sama dengan pilihan bahan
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
            ? `Pakai koma untuk desimal, misalnya 0,5. Stok bahan ikut disesuaikan (maksimal ${JUMLAH_MAKSIMUM}).`
            : `Pakai koma untuk desimal, misalnya 0,5. Satuan mengikuti bahan yang dipilih (maksimal ${JUMLAH_MAKSIMUM}).`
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
        {/* [AI] prompt: "Perbaiki form penyesuaian agar menerima desimal koma, mempertahankan pilihan setelah ditolak server, dan memperingatkan bila pengurangan melebihi stok." */}
        {peringatanStok && (
          <p role="status" className="text-sm text-destructive">
            {peringatanStok}
          </p>
        )}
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
