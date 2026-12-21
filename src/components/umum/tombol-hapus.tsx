'use client';

import { useState, useTransition, type MouseEvent } from 'react';
import { unstable_rethrow } from 'next/navigation';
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
import type { HasilAksi } from '@/lib/util/hasil-aksi';

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
type PropsTombolHapus = {
  // Server Action yang sudah di-bind dengan id, misalnya hapusSupplier.bind(null, supplier.idSupplier)
  aksiHapus: () => Promise<HasilAksi>;
  namaData: string;
};

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// [AI] prompt: "PR 2 masih menunggu review, lanjut perbaiki toast di tombol-hapus.tsx"
//   Tugas 8 · Willy
// Minta konfirmasi dulu, lalu jalankan aksi hapus. Dialog tetap terbuka selama proses
// agar pengguna melihat "Menghapus...", dan hasilnya ditampilkan lewat toast.
export function TombolHapus({ aksiHapus, namaData }: PropsTombolHapus) {
  const [sudahTerbuka, setSudahTerbuka] = useState(false);
  const [adaProsesHapus, mulaiTransisi] = useTransition();

  function jalankanHapus(e: MouseEvent) {
    // Cegah dialog tertutup otomatis; ditutup manual setelah aksi selesai.
    e.preventDefault();
    mulaiTransisi(async () => {
      try {
        const hasil = await aksiHapus();
        if (hasil.berhasil) {
          toast.success(hasil.pesan ?? 'Data berhasil dihapus.');
        } else {
          toast.error(hasil.pesan ?? 'Data gagal dihapus.');
        }
      } catch (e) {
        // redirect() dari wajibPeran() (sesi habis atau peran tidak sesuai) juga berupa error. Diteruskan ke
        // Next.js agar pengguna diarahkan tanpa melihat toast "tidak dapat menghubungi server" yang keliru.
        unstable_rethrow(e);
        // Misalnya koneksi ke server terputus sebelum aksi selesai.
        toast.error('Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.');
      }
      setSudahTerbuka(false);
    });
  }

  return (
    <AlertDialog open={sudahTerbuka} onOpenChange={setSudahTerbuka}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" size="sm">
          Hapus
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus {namaData}?</AlertDialogTitle>
          <AlertDialogDescription>Data yang dihapus tidak bisa dikembalikan.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={adaProsesHapus}>Batal</AlertDialogCancel>
          {/* [AI] prompt: "Iya, kemudian lanjut ke langkah 6" (persetujuan usulan: ganti kelas warna tombol konfirmasi dengan variant="destructive") */}
          {/* Pakai variant, bukan className: helper cn tidak menghapus kelas Tailwind yang bertabrakan,
              sehingga bg-destructive kalah oleh bg-primary bawaan tombol. */}
          <AlertDialogAction onClick={jalankanHapus} disabled={adaProsesHapus} variant="destructive">
            {adaProsesHapus ? 'Menghapus...' : 'Hapus'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
