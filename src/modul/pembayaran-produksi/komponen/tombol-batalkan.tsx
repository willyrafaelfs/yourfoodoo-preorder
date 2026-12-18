'use client';

import { useState, useTransition, type MouseEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Undo2Icon } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { batalkanPenyesuaian } from '../actions';

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
type PropsTombolBatalkan = {
  idRiwayat: number;
  namaBahan: string;
  ringkasanJumlah: string;
};

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
// Dialog konfirmasi pembatalan penyesuaian stok: tidak menghapus baris lama,
// tetapi mencatat mutasi pembalik baru untuk mengembalikan stok bahan.
export function TombolBatalkan({
  idRiwayat,
  namaBahan,
  ringkasanJumlah,
}: PropsTombolBatalkan) {
  const [sudahTerbuka, setSudahTerbuka] = useState(false);
  const [adaProses, mulaiTransisi] = useTransition();
  const router = useRouter();

  function jalankanPembatalan(e: MouseEvent) {
    e.preventDefault();
    mulaiTransisi(async () => {
      try {
        const hasil = await batalkanPenyesuaian(idRiwayat);
        if (hasil.berhasil) {
          toast.success(hasil.pesan ?? 'Penyesuaian berhasil dibatalkan.');
          router.refresh();
        } else {
          toast.error(hasil.pesan ?? 'Penyesuaian gagal dibatalkan.');
        }
      } catch {
        toast.error(
          'Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.',
        );
      }
      setSudahTerbuka(false);
    });
  }

  return (
    <AlertDialog open={sudahTerbuka} onOpenChange={setSudahTerbuka}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" size="sm" className="h-9">
          <Undo2Icon aria-hidden="true" />
          Batalkan
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Batalkan penyesuaian {namaBahan} ({ringkasanJumlah})?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Sistem akan mencatat mutasi pembalik baru di riwayat stok untuk
            mengembalikan stok bahan. Catatan lama tetap tersimpan sebagai
            jejak audit.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={adaProses}>Tutup</AlertDialogCancel>
          <AlertDialogAction
            onClick={jalankanPembatalan}
            disabled={adaProses}
            variant="destructive"
          >
            {adaProses ? 'Membatalkan...' : 'Ya, batalkan'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
