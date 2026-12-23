'use client';

import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

// [AI] prompt: "Jadikan bagian pembayaran di halaman detail pesanan pelanggan sebuah kartu di posisi paling atas yang menampilkan kode pesanan, nominal, rekening toko, dan batas bayar dengan tombol salin, lalu ganti tombol kirim bukti via WhatsApp dengan form unggah bukti yang mencatat laporan pembayaran."
//   Revisi dosen · Willy
// `label` menyebut apa yang disalin, dipakai pesan toast dan pembaca layar.
export function TombolSalin({ teks, label }: { teks: string; label: string }) {
  async function salin() {
    try {
      await navigator.clipboard.writeText(teks);
      toast.success(`${label} disalin.`);
    } catch {
      // Browser hanya mengizinkan salin otomatis di HTTPS atau localhost.
      toast.error(`Tidak bisa menyalin otomatis. Salin ${label.toLowerCase()} secara manual.`);
    }
  }

  return (
    <Button type="button" variant="outline" size="sm" onClick={salin} aria-label={`Salin ${label.toLowerCase()}`}>
      Salin
    </Button>
  );
}
