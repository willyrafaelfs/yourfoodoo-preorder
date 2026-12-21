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
import { mulaiProduksi, tandaiSiap } from '../actions';

// [AI] prompt: "Tambahkan aksi mulaiProduksi untuk staf dapur yang dalam satu transaksi mengubah status pesanan menjadi diproduksi lalu memotong stok setiap bahan sebesar jumlah kue dikali takaran resep lewat catatMutasiStok, sehingga bila satu bahan kurang seluruh langkah dibatalkan, beserta aksi tandaiSiap."
//   Tugas 9 · Adelio
// Satu komponen untuk dua tombol di kartu pesanan. Mulai produksi meminta konfirmasi karena stok langsung terpotong
// dan tidak bisa diurungkan dari sini (koreksi lewat penyesuaian stok). Pesan galat panjang (stok kurang) ditampilkan
// tetap di kartu, bukan toast yang hilang sendiri, karena staf perlu membacanya lalu menghubungi admin.
export function TombolProduksi({ kodePesanan, aksi }: { kodePesanan: string; aksi: 'mulai' | 'siap' }) {
  const [terbuka, setTerbuka] = useState(false);
  const [sedangProses, mulaiTransisi] = useTransition();
  const [pesanGalat, setPesanGalat] = useState<string | null>(null);

  function jalankan(e?: MouseEvent) {
    e?.preventDefault(); // dialog ditutup manual setelah aksi selesai
    setPesanGalat(null);
    mulaiTransisi(async () => {
      try {
        const hasil = aksi === 'mulai' ? await mulaiProduksi(kodePesanan) : await tandaiSiap(kodePesanan);
        if (hasil.berhasil) toast.success(hasil.pesan ?? 'Berhasil.');
        else setPesanGalat(hasil.pesan ?? 'Aksi gagal.');
      } catch (e) {
        unstable_rethrow(e);
        setPesanGalat('Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.');
      }
      setTerbuka(false);
    });
  }

  return (
    <div className="mt-3 grid gap-2">
      {aksi === 'siap' ? (
        <Button size="lg" variant="outline" className="h-12 w-full text-base" onClick={() => jalankan()} disabled={sedangProses}>
          {sedangProses ? 'Memproses...' : 'Tandai siap'}
        </Button>
      ) : (
        <AlertDialog open={terbuka} onOpenChange={setTerbuka}>
          <AlertDialogTrigger asChild>
            <Button size="lg" className="h-12 w-full text-base" disabled={sedangProses}>
              Mulai produksi
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Mulai produksi {kodePesanan}?</AlertDialogTitle>
              <AlertDialogDescription>
                Stok semua bahan akan langsung terpotong sesuai resep. Bila ada bahan yang kurang, semuanya dibatalkan.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={sedangProses}>Kembali</AlertDialogCancel>
              <AlertDialogAction onClick={jalankan} disabled={sedangProses}>
                {sedangProses ? 'Memproses...' : 'Mulai produksi'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
      {pesanGalat && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {pesanGalat}
        </p>
      )}
    </div>
  );
}
