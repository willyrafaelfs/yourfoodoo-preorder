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
import { LABEL_JENIS_PEMBAYARAN, NILAI_JENIS_PEMBAYARAN, skemaPembayaran } from '../validasi';

// [AI] prompt: "Buat halaman /admin/verifikasi/baru dan Server Action tambahPembayaran yang memvalidasi kode pesanan, jenis, dan nominal di server terhadap tagihan saat ini, lalu menyimpan pembayaran menunggu dan mengubah status pesanan lewat ubahStatusPesanan dalam satu transaksi."
//   Tugas 8 · Adelio
type PropsFormPembayaran = {
  aksi: (state: HasilAksi, formData: FormData) => Promise<HasilAksi>;
};

// [AI] prompt: "Buat halaman /admin/verifikasi/baru dan Server Action tambahPembayaran yang memvalidasi kode pesanan, jenis, dan nominal di server terhadap tagihan saat ini, lalu menyimpan pembayaran menunggu dan mengubah status pesanan lewat ubahStatusPesanan dalam satu transaksi."
//   Tugas 8 · Adelio
// Browser hanya memeriksa bentuk isian (skemaPembayaran). Cocok tidaknya dengan tagihan diputuskan server,
// lalu pesannya ditampilkan di bawah isian yang salah.
export function FormPembayaran({ aksi }: PropsFormPembayaran) {
  const [state, aksiForm] = useActionState(aksi, HASIL_AWAL);
  const [galatBrowser, setGalatBrowser] = useState<HasilAksi['galat']>();
  const galat = galatBrowser ?? state.galat;

  function periksaSebelumKirim(e: FormEvent<HTMLFormElement>) {
    const hasil = skemaPembayaran.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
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

      <KolomForm
        label="Kode pesanan"
        htmlFor="kodePesanan"
        wajib
        petunjuk="Salin dari chat WhatsApp, misalnya YF-261114-004."
        galat={galat?.kodePesanan}
      >
        <Input
          id="kodePesanan"
          name="kodePesanan"
          required
          autoComplete="off"
          maxLength={20}
          defaultValue={state.nilai?.kodePesanan}
          aria-invalid={!!galat?.kodePesanan}
          className="w-56 font-mono uppercase"
        />
      </KolomForm>

      <KolomForm
        label="Jenis pembayaran"
        htmlFor="jenis"
        wajib
        petunjuk="DP = 50% harga kue. Pelunasan = sisa setelah DP, termasuk ongkir."
        galat={galat?.jenis}
      >
        {/* React 19 mereset form setelah action; key yang berubah memasang ulang <select> dengan pilihan terakhir. */}
        <Pilihan
          key={state.nilai?.jenis}
          id="jenis"
          name="jenis"
          required
          defaultValue={state.nilai?.jenis ?? ''}
          aria-invalid={!!galat?.jenis}
          className="w-56"
        >
          <option value="" disabled>
            Pilih jenis
          </option>
          {NILAI_JENIS_PEMBAYARAN.map((nilai) => (
            <option key={nilai} value={nilai}>
              {LABEL_JENIS_PEMBAYARAN[nilai]}
            </option>
          ))}
        </Pilihan>
      </KolomForm>

      <KolomForm
        label="Nominal (Rp)"
        htmlFor="nominal"
        wajib
        petunjuk="Sesuai bukti transfer, angka saja tanpa titik, misalnya 78000."
        galat={galat?.nominal}
      >
        <Input
          id="nominal"
          name="nominal"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          required
          defaultValue={state.nilai?.nominal}
          aria-invalid={!!galat?.nominal}
          className="w-56"
        />
      </KolomForm>

      <div className="flex gap-2">
        <TombolSimpan teks="Simpan laporan" />
        <Button variant="outline" asChild>
          <Link href="/admin/verifikasi">Batal</Link>
        </Button>
      </div>
    </form>
  );
}
