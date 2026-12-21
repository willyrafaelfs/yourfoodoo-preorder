'use client';

import { unstable_rethrow } from 'next/navigation';
import { useState, useTransition, type MouseEvent } from 'react';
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
import { batalkanPesananSaya } from '../actions';

// [AI] prompt: "Buat halaman /pesanan/[kode] untuk pelanggan pemiliknya yang menampilkan rincian, status, tagihan, dan rekening toko, beserta tombol Kirim bukti via WA yang mencatat pembayaran menunggu verifikasi lalu membuka wa.me berisi kode pesanan dan nominal, serta tombol batalkan untuk pesanan yang belum dibayar."
//   Tugas 9 · Adelio
// Konfirmasi dulu karena pesanan yang dibatalkan tidak bisa dibuka lagi; slot kuotanya langsung dilepas.
export function TombolBatalPesanan({ kodePesanan }: { kodePesanan: string }) {
  const [terbuka, setTerbuka] = useState(false);
  const [sedangProses, mulaiTransisi] = useTransition();

  function batalkan(e: MouseEvent) {
    e.preventDefault(); // dialog ditutup manual setelah aksi selesai
    mulaiTransisi(async () => {
      try {
        const hasil = await batalkanPesananSaya(kodePesanan);
        if (hasil.berhasil) toast.success(hasil.pesan ?? 'Pesanan dibatalkan.');
        else toast.error(hasil.pesan ?? 'Pesanan gagal dibatalkan.');
      } catch (e) {
        unstable_rethrow(e);
        toast.error('Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.');
      }
      setTerbuka(false);
    });
  }

  return (
    <AlertDialog open={terbuka} onOpenChange={setTerbuka}>
      <AlertDialogTrigger asChild>
        <Button variant="outline" size="lg">
          Batalkan pesanan
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Batalkan pesanan {kodePesanan}?</AlertDialogTitle>
          <AlertDialogDescription>Pesanan yang dibatalkan tidak bisa dibuka kembali.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={sedangProses}>Kembali</AlertDialogCancel>
          <AlertDialogAction onClick={batalkan} disabled={sedangProses} variant="destructive">
            {sedangProses ? 'Membatalkan...' : 'Batalkan pesanan'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
