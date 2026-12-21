'use client';

import { useActionState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { KolomForm } from '@/components/umum/kolom-form';
import { TombolSimpan } from '@/components/umum/tombol-simpan';
import { HASIL_AWAL, type HasilAksi } from '@/lib/util/hasil-aksi';

// [AI] prompt: "Tambahkan aksi admin di detail pesanan untuk mengisi ongkir lewat isiOngkirPesanan, menyelesaikan pesanan yang sudah lunas, dan membatalkan pesanan sebelum diproduksi dengan alasan wajib serta menandai pembayaran yang sudah diterima sebagai dikembalikan dalam satu transaksi."
//   Tugas 9 · Adelio
// Ongkir diisi admin setelah tahu tarif kurir. Pembatasan siapa yang boleh diisi dilakukan server (isiOngkirPesanan).
export function FormOngkir({
  aksi,
  ongkirSaatIni,
}: {
  aksi: (state: HasilAksi, formData: FormData) => Promise<HasilAksi>;
  ongkirSaatIni: string | null;
}) {
  const [state, aksiForm] = useActionState(aksi, HASIL_AWAL);

  return (
    <form action={aksiForm} noValidate className="grid max-w-sm gap-3">
      {state.pesan && !state.berhasil && !state.galat && (
        <Alert variant="destructive">
          <AlertDescription>{state.pesan}</AlertDescription>
        </Alert>
      )}
      {/* key memasang ulang isian dengan nilai terakhir, karena React 19 mereset form setelah action. */}
      <KolomForm
        label="Ongkir (tarif kurir)"
        htmlFor="ongkir"
        petunjuk="Rupiah bulat 0–500000. Setelah disimpan, tagihan pelunasan muncul untuk pelanggan."
        galat={state.galat?.ongkir}
      >
        <Input
          key={state.nilai?.ongkir}
          id="ongkir"
          name="ongkir"
          inputMode="numeric"
          defaultValue={state.nilai?.ongkir ?? (ongkirSaatIni ? String(Math.round(Number(ongkirSaatIni))) : '')}
          aria-invalid={!!state.galat?.ongkir}
        />
      </KolomForm>
      <div>
        <TombolSimpan teks="Simpan ongkir" />
      </div>
    </form>
  );
}
