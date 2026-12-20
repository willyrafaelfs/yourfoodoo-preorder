'use client';

import { useTransition } from 'react';
import { unstable_rethrow } from 'next/navigation';
import { PowerIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ubahStatusStaf } from '../actions-staf';

// [AI] prompt: "Tambahkan aksi hapus dan aktifkan/nonaktifkan akun staf yang menolak menghapus atau menonaktifkan akun sendiri dan admin aktif terakhir, serta mengeluarkan akun yang dinonaktifkan dengan menghapus sesinya."
//   Tugas 8 · Willy
// Tanpa dialog konfirmasi karena bisa dibatalkan dengan satu klik lagi; hasilnya tampil sebagai toast.
export function TombolStatusStaf({ idPengguna, statusAktif }: { idPengguna: number; statusAktif: boolean }) {
  const [adaProses, mulaiTransisi] = useTransition();

  function jalankan() {
    mulaiTransisi(async () => {
      try {
        const hasil = await ubahStatusStaf(idPengguna, !statusAktif);
        if (hasil.berhasil) toast.success(hasil.pesan);
        else toast.error(hasil.pesan);
      } catch (e) {
        // redirect() dari wajibPeran() (sesi habis) juga berupa error; diteruskan agar Next.js yang mengarahkan.
        unstable_rethrow(e);
        toast.error('Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.');
      }
    });
  }

  return (
    <Button type="button" variant="ghost" size="sm" onClick={jalankan} disabled={adaProses}>
      <PowerIcon />
      <span className="sr-only lg:not-sr-only">{statusAktif ? 'Nonaktifkan' : 'Aktifkan'}</span>
    </Button>
  );
}
