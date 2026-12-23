'use client';

import { unstable_rethrow } from 'next/navigation';
import { useActionState, useState, type ChangeEvent } from 'react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { KolomForm } from '@/components/umum/kolom-form';
import { HASIL_AWAL, type HasilAksi } from '@/lib/util/hasil-aksi';
import { laporkanPembayaran } from '../actions';

// [AI] prompt: "Jadikan bagian pembayaran di halaman detail pesanan pelanggan sebuah kartu di posisi paling atas yang menampilkan kode pesanan, nominal, rekening toko, dan batas bayar dengan tombol salin, lalu ganti tombol kirim bukti via WhatsApp dengan form unggah bukti yang mencatat laporan pembayaran."
//   Revisi dosen · Willy
// Sama dengan batas di bukti.ts (server tetap memeriksa ulang). Dicek juga di browser karena kiriman di atas
// 4 MB ditolak Next.js sebelum sampai ke Server Action.
const BATAS_UKURAN_BUKTI = 3 * 1024 * 1024;

// [AI] prompt: "Jadikan bagian pembayaran di halaman detail pesanan pelanggan sebuah kartu di posisi paling atas yang menampilkan kode pesanan, nominal, rekening toko, dan batas bayar dengan tombol salin, lalu ganti tombol kirim bukti via WhatsApp dengan form unggah bukti yang mencatat laporan pembayaran."
//   Revisi dosen · Willy
export function FormUnggahBukti({ kodePesanan }: { kodePesanan: string }) {
  const [galatUkuran, setGalatUkuran] = useState<string>();
  const [state, aksiForm, sedangKirim] = useActionState(async (sebelum: HasilAksi, formData: FormData) => {
    try {
      const hasil = await laporkanPembayaran(kodePesanan, sebelum, formData);
      // Toast dipanggil di sini karena form ini hilang begitu halaman diperbarui.
      if (hasil.berhasil) toast.success(hasil.pesan);
      return hasil;
    } catch (e) {
      // redirect() dari wajibPelangganLengkap (sesi habis, profil belum lengkap) diteruskan ke Next.js.
      unstable_rethrow(e);
      return { berhasil: false, pesan: 'Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.' };
    }
  }, HASIL_AWAL);

  function periksaUkuran(e: ChangeEvent<HTMLInputElement>) {
    const berkas = e.target.files?.[0];
    if (berkas && berkas.size > BATAS_UKURAN_BUKTI) {
      e.target.value = '';
      setGalatUkuran('Ukuran gambar paling besar 3 MB.');
    } else {
      setGalatUkuran(undefined);
    }
  }

  return (
    <form action={aksiForm} className="grid gap-3">
      {state.pesan && !state.berhasil && (
        <Alert variant="destructive">
          <AlertDescription>{state.pesan}</AlertDescription>
        </Alert>
      )}
      <KolomForm label="Bukti transfer (JPG, PNG, atau WEBP, maksimal 3 MB)" htmlFor="bukti" galat={galatUkuran ? [galatUkuran] : undefined}>
        <Input
          id="bukti"
          name="bukti"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required
          onChange={periksaUkuran}
          className="h-11"
        />
      </KolomForm>
      <Button type="submit" size="lg" disabled={sedangKirim}>
        {sedangKirim ? 'Mengunggah...' : 'Unggah bukti transfer'}
      </Button>
    </form>
  );
}
