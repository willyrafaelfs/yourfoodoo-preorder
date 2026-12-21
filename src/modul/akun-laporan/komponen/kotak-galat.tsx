'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';

// [AI] prompt: "Tambahkan halaman error.tsx dan global-error.tsx yang menampilkan pesan ramah tanpa detail teknis, serta fungsi catatGalat di src/lib/log.ts yang mencatat detail galat dan konteksnya ke log server, lalu pakai di terjemahkanGalatDb dan Route Handler."
//   Tugas 9 · Willy
type PropsKotakGalat = {
  error: unknown; // nilai yang dilempar; di Next.js 16 bisa bukan Error, jadi dipersempit dulu
  retry: () => void;
  hrefBeranda: string; // '/' untuk toko, '/admin' untuk area admin
};

// [AI] prompt: "Tambahkan halaman error.tsx dan global-error.tsx yang menampilkan pesan ramah tanpa detail teknis, serta fungsi catatGalat di src/lib/log.ts yang mencatat detail galat dan konteksnya ke log server, lalu pakai di terjemahkanGalatDb dan Route Handler."
//   Tugas 9 · Willy
// Isi bersama halaman galat (src/app/error.tsx dan src/app/admin/error.tsx).
// error.message SENGAJA tidak ditampilkan: bisa berisi isi query atau nama tabel. Yang ditampilkan hanya
// digest, kode pendek buatan Next.js yang juga tercetak di log server. Bila pengguna melapor "kode abc123",
// admin mencari kode itu di log untuk melihat detail lengkapnya.
export function KotakGalat({ error, retry, hrefBeranda }: PropsKotakGalat) {
  const digest =
    error instanceof Error && 'digest' in error && typeof error.digest === 'string' ? error.digest : null;

  return (
    <div role="alert" className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">Terjadi kesalahan</h1>
      <p className="text-muted-foreground">Terjadi kesalahan. Silakan coba lagi; bila berulang, hubungi admin.</p>
      {/* Galat dari komponen di browser tidak punya digest, jadi baris ini hanya muncul untuk galat server. */}
      {digest && (
        <p className="text-sm text-muted-foreground">
          Kode referensi: <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground">{digest}</code>
        </p>
      )}
      <div className="flex gap-2">
        {/* retry() meminta ulang data ke server lalu merender ulang bagian yang gagal. */}
        <Button onClick={() => retry()}>Coba lagi</Button>
        <Button variant="outline" asChild>
          <Link href={hrefBeranda}>Ke beranda</Link>
        </Button>
      </div>
    </div>
  );
}
