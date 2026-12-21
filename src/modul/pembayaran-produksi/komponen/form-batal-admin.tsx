'use client';

import { useActionState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Textarea } from '@/components/ui/textarea';
import { KolomForm } from '@/components/umum/kolom-form';
import { TombolSimpan } from '@/components/umum/tombol-simpan';
import { HASIL_AWAL, type HasilAksi } from '@/lib/util/hasil-aksi';

// [AI] prompt: "Tambahkan aksi admin di detail pesanan untuk mengisi ongkir lewat isiOngkirPesanan, menyelesaikan pesanan yang sudah lunas, dan membatalkan pesanan sebelum diproduksi dengan alasan wajib serta menandai pembayaran yang sudah diterima sebagai dikembalikan dalam satu transaksi."
//   Tugas 9 · Adelio
// Pembatalan tidak bisa diurungkan, jadi alasan wajib diisi dan tombolnya berwarna peringatan di bagian bawah halaman.
export function FormBatalAdmin({
  aksi,
  adaPembayaranDiterima,
}: {
  aksi: (state: HasilAksi, formData: FormData) => Promise<HasilAksi>;
  adaPembayaranDiterima: boolean;
}) {
  const [state, aksiForm] = useActionState(aksi, HASIL_AWAL);

  return (
    <form action={aksiForm} noValidate className="grid max-w-xl gap-3">
      {state.pesan && !state.berhasil && !state.galat && (
        <Alert variant="destructive">
          <AlertDescription>{state.pesan}</AlertDescription>
        </Alert>
      )}
      <KolomForm
        label="Alasan pembatalan"
        htmlFor="alasan"
        wajib
        petunjuk={
          adaPembayaranDiterima
            ? 'Pembayaran yang sudah diterima ditandai dikembalikan. Kembalikan uangnya ke pelanggan secara manual.'
            : 'Laporan bayar yang masih menunggu akan ditolak.'
        }
        galat={state.galat?.alasan}
      >
        <Textarea
          key={state.nilai?.alasan}
          id="alasan"
          name="alasan"
          rows={3}
          maxLength={255}
          defaultValue={state.nilai?.alasan}
          aria-invalid={!!state.galat?.alasan}
        />
      </KolomForm>
      <div>
        <TombolSimpan teks="Batalkan pesanan" />
      </div>
    </form>
  );
}
