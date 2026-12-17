import type { ReactNode } from 'react';

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
type PropsJudulHalaman = {
  judul: string;
  deskripsi?: string;
  aksi?: ReactNode; // misalnya tombol "Tambah supplier"
};

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// Judul di kiri, tombol aksi di kanan. Di layar HP tombol turun ke bawah judul.
export function JudulHalaman({ judul, deskripsi, aksi }: PropsJudulHalaman) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">{judul}</h1>
        {deskripsi && <p className="max-w-prose text-sm text-muted-foreground">{deskripsi}</p>}
      </div>
      {aksi && <div className="flex shrink-0 gap-2">{aksi}</div>}
    </div>
  );
}
