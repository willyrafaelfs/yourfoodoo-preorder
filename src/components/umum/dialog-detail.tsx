'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

// [AI] prompt: "Buat komponen DialogDetail yang dibuka lewat parameter ?detail= di URL, pakai di halaman /admin/pesanan dan /admin/verifikasi untuk menampilkan komponen rincian yang sudah ada tanpa pindah halaman dan tanpa kehilangan filter, lalu isi otomatis kode pesanan di form Catat laporan bayar dari parameter ?kode=."
//   Revisi dosen · Willy
// Halaman server merender komponen ini hanya bila ?detail= menunjuk data yang ada, jadi keberadaannya berarti
// "terbuka". Menutup = membuang ?detail= dari URL; parameter lain (filter) tetap. Tombol Kembali browser juga
// menutupnya, karena membuka pop-up menambah satu riwayat.
export function DialogDetail({ judul, children }: { judul: string; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // Ditutup di layar seketika, tanpa menunggu server merender ulang halaman.
  const [terbuka, setTerbuka] = useState(true);

  function ubahTerbuka(buka: boolean) {
    if (buka) return;
    setTerbuka(false);
    const parameter = new URLSearchParams(searchParams);
    parameter.delete('detail');
    router.replace(parameter.size > 0 ? `${pathname}?${parameter}` : pathname, { scroll: false });
  }

  return (
    <Dialog open={terbuka} onOpenChange={ubahTerbuka}>
      <DialogContent className="flex flex-col overflow-hidden sm:max-w-3xl" aria-describedby={undefined}>
        <DialogTitle className="mb-3">{judul}</DialogTitle>
        {/* Hanya isinya yang digulir, sehingga judul dan tombol tutup tetap terlihat. */}
        <div className="min-h-0 overflow-y-auto">{children}</div>
      </DialogContent>
    </Dialog>
  );
}
