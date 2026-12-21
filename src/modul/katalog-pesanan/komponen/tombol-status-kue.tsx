'use client';

import { useTransition } from 'react';
import { unstable_rethrow, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ubahStatusKue } from '../actions';

// [AI] prompt: "Tambahkan aksi hapus kue dengan konfirmasi dan aksi aktifkan/nonaktifkan, dengan pesan yang jelas bila kue sudah pernah dipesan sehingga ditolak oleh foreign key."
//   Tugas 7 · Jiyad
// Tombol memanggil Server Action lalu memperbarui daftar tanpa navigasi penuh.
export function TombolStatusKue({
  idKue,
  statusAktif,
}: {
  idKue: number;
  statusAktif: boolean;
}) {
  const [sedangMenyimpan, mulaiTransisi] = useTransition();
  const router = useRouter();

  // [AI] prompt: "Tambahkan aksi hapus kue dengan konfirmasi dan aksi aktifkan/nonaktifkan, dengan pesan yang jelas bila kue sudah pernah dipesan sehingga ditolak oleh foreign key."
  //   Tugas 7 · Jiyad
  // Hasil gagal ditampilkan langsung agar kesalahan perubahan status tidak tersembunyi.
  function ubahStatus() {
    mulaiTransisi(async () => {
      try {
        const hasil = await ubahStatusKue(idKue, !statusAktif);
        if (!hasil.berhasil) {
          toast.error(hasil.pesan ?? 'Status kue gagal diubah.');
          return;
        }
        toast.success(hasil.pesan ?? 'Status kue berhasil diubah.');
        router.refresh();
      } catch (e) {
        // [AI] prompt: "sudah aku merge, perbaiki tombol status kue" (memperbaiki: sesi habis tampil sebagai koneksi putus)
        //   Tugas 8 · Willy
        // redirect() dari wajibPeran() saat sesi habis juga berupa error, jadi diteruskan ke Next.js.
        unstable_rethrow(e);
        toast.error('Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.');
      }
    });
  }

  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      disabled={sedangMenyimpan}
      onClick={ubahStatus}
    >
      {sedangMenyimpan
        ? 'Menyimpan...'
        : statusAktif
          ? 'Nonaktifkan'
          : 'Aktifkan'}
    </Button>
  );
}
