'use client';

import { Plus_Jakarta_Sans } from 'next/font/google';
import { KotakGalat } from '@/modul/akun-laporan/komponen/kotak-galat';
import './globals.css';

// [AI] prompt: "Tambahkan halaman error.tsx dan global-error.tsx yang menampilkan pesan ramah tanpa detail teknis, serta fungsi catatGalat di src/lib/log.ts yang mencatat detail galat dan konteksnya ke log server, lalu pakai di terjemahkanGalatDb dan Route Handler."
//   Tugas 9 · Willy
// Font yang sama dengan root layout. Halaman ini tidak memakai root layout, jadi tanpa ini teks tampil
// dengan font serif bawaan browser.
const fontJakarta = Plus_Jakarta_Sans({ variable: '--font-sans', subsets: ['latin'] });

// [AI] prompt: "Tambahkan halaman error.tsx dan global-error.tsx yang menampilkan pesan ramah tanpa detail teknis, serta fungsi catatGalat di src/lib/log.ts yang mencatat detail galat dan konteksnya ke log server, lalu pakai di terjemahkanGalatDb dan Route Handler."
//   Tugas 9 · Willy
// Jaring terakhir: dipakai bila root layout (src/app/layout.tsx) sendiri yang gagal. Halaman ini MENGGANTIKAN
// root layout, jadi harus menulis <html> dan <body> sendiri dan mengimpor globals.css agar warna tema tetap ada.
// Export metadata tidak didukung di sini, jadi judul tab memakai <title> langsung.
export default function GalatGlobal({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="id" className={`${fontJakarta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <title>Terjadi kesalahan · Yourfoodoo</title>
        <main className="flex flex-1 flex-col">
          <KotakGalat error={error} retry={retry} hrefBeranda="/" />
        </main>
      </body>
    </html>
  );
}
