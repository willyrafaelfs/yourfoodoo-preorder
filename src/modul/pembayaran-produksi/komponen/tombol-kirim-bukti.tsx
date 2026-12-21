'use client';

import { unstable_rethrow } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { kirimBuktiViaWa } from '../actions';

// [AI] prompt: "Buat halaman /pesanan/[kode] untuk pelanggan pemiliknya yang menampilkan rincian, status, tagihan, dan rekening toko, beserta tombol Kirim bukti via WA yang mencatat pembayaran menunggu verifikasi lalu membuka wa.me berisi kode pesanan dan nominal, serta tombol batalkan untuk pesanan yang belum dibayar."
//   Tugas 9 · Adelio
// Tab kosong dibuka SEKARANG, saat tombol ditekan, karena browser memblokir window.open yang dipanggil setelah
// menunggu server. Setelah server menjawab, tab itu diarahkan ke wa.me. Bila tab tetap diblokir, tautan ditampilkan.
export function TombolKirimBukti({ kodePesanan }: { kodePesanan: string }) {
  const [sedangProses, mulaiTransisi] = useTransition();
  const [tautanWa, setTautanWa] = useState<string | null>(null);

  function kirim() {
    const tab = window.open('', '_blank');
    mulaiTransisi(async () => {
      try {
        const hasil = await kirimBuktiViaWa(kodePesanan);
        const url = hasil.nilai?.url;
        if (hasil.berhasil && url) {
          if (tab) tab.location.href = url;
          else setTautanWa(url);
          toast.success(hasil.pesan ?? 'Laporan bayar tercatat.');
        } else {
          tab?.close();
          toast.error(hasil.pesan ?? 'Laporan bayar gagal dicatat.');
        }
      } catch (e) {
        // redirect() dari wajibPelangganLengkap (sesi habis, profil belum lengkap) diteruskan ke Next.js.
        unstable_rethrow(e);
        tab?.close();
        toast.error('Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.');
      }
    });
  }

  return (
    <div className="grid gap-2">
      <Button size="lg" onClick={kirim} disabled={sedangProses}>
        {sedangProses ? 'Memproses...' : 'Kirim bukti via WhatsApp'}
      </Button>
      {tautanWa && (
        <a href={tautanWa} target="_blank" rel="noopener noreferrer" className="text-sm text-primary underline">
          Buka WhatsApp
        </a>
      )}
      <p className="text-xs text-muted-foreground">Membuka chat WhatsApp toko berisi kode pesanan dan nominal.</p>
    </div>
  );
}
