'use client';

import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// Harus diletakkan DI DALAM <form>, karena useFormStatus membaca status form induknya.
// Tombol nonaktif selama menyimpan agar data tidak terkirim dua kali.
export function TombolSimpan({ teks = 'Simpan' }: { teks?: string }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
      {pending ? 'Menyimpan...' : teks}
    </Button>
  );
}
