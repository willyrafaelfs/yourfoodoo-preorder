'use client';

import { PrinterIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

// [AI] prompt: "Buat halaman /admin/pembelian/[nomor]/cetak berupa dokumen PO yang rapi saat dicetak dengan tombol Cetak yang memanggil window.print, serta tombol kirim PO lewat tautan wa.me ke nomor supplier."
//   Tugas 9 · Gerry
// Komponen klien kecil karena window.print hanya ada di browser. Dialog cetak browser juga menyediakan
// pilihan "Simpan sebagai PDF", jadi tidak perlu paket pembuat PDF.
export function TombolCetak() {
  return (
    <Button type="button" onClick={() => window.print()}>
      <PrinterIcon />
      Cetak
    </Button>
  );
}
