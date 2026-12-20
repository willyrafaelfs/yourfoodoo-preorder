'use client';

import { useActionState, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { z } from 'zod';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { GalatKolom } from '@/components/umum/galat-kolom';
import { KolomForm } from '@/components/umum/kolom-form';
import { TombolSimpan } from '@/components/umum/tombol-simpan';
import { HASIL_AWAL, type HasilAksi } from '@/lib/util/hasil-aksi';
import { skemaVerifikasi } from '../validasi';

// [AI] prompt: "Buat halaman /admin/verifikasi/[id] dengan pilihan terima atau tolak beserta catatan, Server Action verifikasiPembayaran yang mengubah status pembayaran dan pesanan dalam satu transaksi, serta aksi hapus untuk laporan yang masih menunggu."
//   Tugas 8 · Adelio
const PILIHAN_KEPUTUSAN = [
  { nilai: 'terima', label: 'Terima', petunjuk: 'Uang sudah masuk dan nominalnya cocok dengan mutasi bank.' },
  { nilai: 'tolak', label: 'Tolak', petunjuk: 'Bukti tidak sah, uang belum masuk, atau nominalnya tidak cocok.' },
];

// [AI] prompt: "Buat halaman /admin/verifikasi/[id] dengan pilihan terima atau tolak beserta catatan, Server Action verifikasiPembayaran yang mengubah status pembayaran dan pesanan dalam satu transaksi, serta aksi hapus untuk laporan yang masih menunggu."
//   Tugas 8 · Adelio
type PropsFormVerifikasi = {
  aksi: (state: HasilAksi, formData: FormData) => Promise<HasilAksi>;
};

// [AI] prompt: "Buat halaman /admin/verifikasi/[id] dengan pilihan terima atau tolak beserta catatan, Server Action verifikasiPembayaran yang mengubah status pembayaran dan pesanan dalam satu transaksi, serta aksi hapus untuk laporan yang masih menunggu."
//   Tugas 8 · Adelio
// Tidak ada pilihan awal dan keputusan disimpan lewat tombol terpisah, karena verifikasi tidak bisa dibatalkan.
export function FormVerifikasi({ aksi }: PropsFormVerifikasi) {
  const [state, aksiForm] = useActionState(aksi, HASIL_AWAL);
  const [galatBrowser, setGalatBrowser] = useState<HasilAksi['galat']>();
  const galat = galatBrowser ?? state.galat;

  function periksaSebelumKirim(e: FormEvent<HTMLFormElement>) {
    const hasil = skemaVerifikasi.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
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

      {/* key memasang ulang pilihan dengan keputusan terakhir, karena React 19 mereset form setelah action. */}
      <fieldset key={state.nilai?.keputusan} className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">Keputusan</legend>
        {PILIHAN_KEPUTUSAN.map((pilihan) => (
          <label
            key={pilihan.nilai}
            className="flex cursor-pointer gap-3 rounded-lg border p-3 has-checked:border-primary has-checked:bg-secondary"
          >
            <input
              type="radio"
              name="keputusan"
              value={pilihan.nilai}
              required
              defaultChecked={state.nilai?.keputusan === pilihan.nilai}
              className="mt-0.5 size-4 accent-primary"
            />
            <span className="text-sm">
              <span className="font-medium">{pilihan.label}</span>
              <span className="block text-muted-foreground">{pilihan.petunjuk}</span>
            </span>
          </label>
        ))}
        <GalatKolom pesan={galat?.keputusan} />
      </fieldset>

      <KolomForm
        label="Catatan"
        htmlFor="catatan"
        petunjuk="Wajib bila ditolak, misalnya: Nominal transfer kurang Rp10.000."
        galat={galat?.catatan}
      >
        <Textarea
          id="catatan"
          name="catatan"
          rows={3}
          maxLength={255}
          defaultValue={state.nilai?.catatan}
          aria-invalid={!!galat?.catatan}
        />
      </KolomForm>

      <div className="flex gap-2">
        <TombolSimpan teks="Simpan keputusan" />
        <Button variant="outline" asChild>
          <Link href="/admin/verifikasi">Batal</Link>
        </Button>
      </div>
    </form>
  );
}
