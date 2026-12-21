'use client';

import { unstable_rethrow } from 'next/navigation';
import { useTransition } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { selesaikanPesanan } from '../actions';

// [AI] prompt: "Tambahkan aksi admin di detail pesanan untuk mengisi ongkir lewat isiOngkirPesanan, menyelesaikan pesanan yang sudah lunas, dan membatalkan pesanan sebelum diproduksi dengan alasan wajib serta menandai pembayaran yang sudah diterima sebagai dikembalikan dalam satu transaksi."
//   Tugas 9 · Adelio
// Pesan penolakan dari server (misalnya belum lunas, sisa Rp…) ditampilkan apa adanya lewat toast.
export function TombolSelesaikanPesanan({ kodePesanan }: { kodePesanan: string }) {
  const [sedangProses, mulaiTransisi] = useTransition();

  function selesaikan() {
    mulaiTransisi(async () => {
      try {
        const hasil = await selesaikanPesanan(kodePesanan);
        if (hasil.berhasil) toast.success(hasil.pesan ?? 'Pesanan ditandai selesai.');
        else toast.error(hasil.pesan ?? 'Pesanan gagal diselesaikan.');
      } catch (e) {
        unstable_rethrow(e);
        toast.error('Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.');
      }
    });
  }

  return (
    <Button onClick={selesaikan} disabled={sedangProses}>
      {sedangProses ? 'Memproses...' : 'Tandai selesai'}
    </Button>
  );
}
