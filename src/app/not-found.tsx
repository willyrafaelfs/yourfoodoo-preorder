'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// Ditampilkan untuk alamat yang belum ada, termasuk menu modul yang halamannya belum dibangun.
// Komponen client karena tombol "Kembali" memakai riwayat browser (router.back()).
export default function HalamanTidakDitemukan() {
  const router = useRouter();

  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">Halaman ini belum tersedia</h1>
      <p className="text-muted-foreground">
        Alamatnya salah, atau halamannya masih dibangun oleh anggota tim.
      </p>
      <div className="flex gap-2">
        <Button onClick={() => router.back()}>Kembali</Button>
        <Button variant="outline" asChild>
          <Link href="/">Ke beranda</Link>
        </Button>
      </div>
    </main>
  );
}
