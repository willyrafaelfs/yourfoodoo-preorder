'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { KolomForm } from '@/components/umum/kolom-form';
import { TombolSimpan } from '@/components/umum/tombol-simpan';
import { HASIL_AWAL, type HasilAksi } from '@/lib/util/hasil-aksi';

// [AI] prompt: "Buat form tambah dan ubah kuota harian dengan validasi server lengkap, pengecekan tanggal ganda, dan larangan kapasitas di bawah jumlah pesanan yang sudah terisi."
//   Tugas 8 · Jiyad
type DataFormKuota = {
  tanggal: string;
  kapasitas: number;
  keterangan: string | null;
  terisi: number;
  jumlahPesanan: number;
};

// [AI] prompt: "Buat form tambah dan ubah kuota harian dengan validasi server lengkap, pengecekan tanggal ganda, dan larangan kapasitas di bawah jumlah pesanan yang sudah terisi."
//   Tugas 8 · Jiyad
type PropsFormKuota = {
  aksi: (state: HasilAksi, formData: FormData) => Promise<HasilAksi>;
  data?: DataFormKuota;
};

// [AI] prompt: "Buat form tambah dan ubah kuota harian dengan validasi server lengkap, pengecekan tanggal ganda, dan larangan kapasitas di bawah jumlah pesanan yang sudah terisi."
//   Tugas 8 · Jiyad
// noValidate dipakai agar semua isian diuji langsung oleh validasi Zod di server dengan pesan konsisten.
// key dari state.nilai memulihkan isian setelah Server Action menolak input (React 19 mereset form).
export function FormKuota({ aksi, data }: PropsFormKuota) {
  const [state, aksiForm] = useActionState(aksi, HASIL_AWAL);
  const tanggalTerkunci = (data?.jumlahPesanan ?? 0) > 0;
  const tautanBatal = data
    ? `/admin/kuota?bulan=${data.tanggal.slice(0, 7)}`
    : '/admin/kuota';
  const formKey = state.nilai ? JSON.stringify(state.nilai) : 'awal';
  const petunjukKapasitas =
    data && data.terisi > 0
      ? `0–100. Minimal ${data.terisi} karena sudah ada ${data.terisi} pesanan aktif.`
      : '0–100. Isi 0 bila toko tutup.';

  return (
    <form
      key={formKey}
      action={aksiForm}
      noValidate
      className="grid max-w-xl gap-4"
    >
      {state.pesan && !state.berhasil && (
        <Alert variant="destructive">
          <AlertDescription>{state.pesan}</AlertDescription>
        </Alert>
      )}

      <KolomForm
        label="Tanggal"
        htmlFor="tanggal"
        wajib
        petunjuk={
          tanggalTerkunci
            ? 'Tanggal tidak bisa diubah karena sudah ada pesanan.'
            : undefined
        }
        galat={state.galat?.tanggal}
      >
        {tanggalTerkunci && data ? (
          <>
            <Input
              id="tanggal"
              type="date"
              value={data.tanggal}
              disabled
              readOnly
              aria-invalid={!!state.galat?.tanggal}
            />
            <input type="hidden" name="tanggal" value={data.tanggal} />
          </>
        ) : (
          <Input
            id="tanggal"
            name="tanggal"
            type="date"
            defaultValue={state.nilai?.tanggal ?? data?.tanggal ?? ''}
            aria-invalid={!!state.galat?.tanggal}
          />
        )}
      </KolomForm>

      <KolomForm
        label="Kapasitas"
        htmlFor="kapasitas"
        wajib
        petunjuk={petunjukKapasitas}
        galat={state.galat?.kapasitas}
      >
        <Input
          id="kapasitas"
          name="kapasitas"
          type="number"
          step={1}
          inputMode="numeric"
          defaultValue={state.nilai?.kapasitas ?? String(data?.kapasitas ?? 15)}
          aria-invalid={!!state.galat?.kapasitas}
        />
      </KolomForm>

      <KolomForm
        label="Keterangan"
        htmlFor="keterangan"
        petunjuk="Opsional, maksimal 150 karakter."
        galat={state.galat?.keterangan}
      >
        <Textarea
          id="keterangan"
          name="keterangan"
          maxLength={150}
          rows={3}
          defaultValue={state.nilai?.keterangan ?? data?.keterangan ?? ''}
          aria-invalid={!!state.galat?.keterangan}
        />
      </KolomForm>

      <div className="flex gap-2">
        <TombolSimpan teks={data ? 'Simpan perubahan' : 'Simpan kuota'} />
        <Button variant="outline" asChild>
          <Link href={tautanBatal}>Batal</Link>
        </Button>
      </div>
    </form>
  );
}
