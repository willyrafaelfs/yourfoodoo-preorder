import { JudulHalaman } from '@/components/umum/judul-halaman';

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// Placeholder W-01. Diganti oleh pemilik modul Katalog & Pemesanan.
export default function HalamanKatalog() {
  return (
    <JudulHalaman
      judul="Katalog"
      deskripsi="Katalog kue (W-01) dibangun oleh modul Katalog & Pemesanan."
    />
  );
}
