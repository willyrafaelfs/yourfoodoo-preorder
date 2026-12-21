import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// <select> bawaan browser (bukan Select shadcn) agar nilainya langsung ikut terkirim lewat FormData
// ke Server Action. Kelasnya disamakan dengan Input shadcn supaya tampilannya seragam.
export function Pilihan({ className, ...props }: ComponentProps<'select'>) {
  return (
    <select
      data-slot="pilihan"
      className={cn(
        'h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm',
        className,
      )}
      {...props}
    />
  );
}
