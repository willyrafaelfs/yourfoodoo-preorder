'use client';

import { KotakGalat } from '@/modul/akun-laporan/komponen/kotak-galat';

// [AI] prompt: "Tambahkan halaman error.tsx dan global-error.tsx yang menampilkan pesan ramah tanpa detail teknis, serta fungsi catatGalat di src/lib/log.ts yang mencatat detail galat dan konteksnya ke log server, lalu pakai di terjemahkanGalatDb dan Route Handler."
//   Tugas 9 · Willy
// Ditampilkan bila halaman mana pun (toko, dapur, /masuk, ...) melempar galat yang tidak ditangkap.
// Wajib komponen client karena error boundary React berjalan di browser. Root layout (font, tema) tetap tampil;
// galat di root layout sendiri ditangani global-error.tsx.
export default function HalamanGalat({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="flex flex-1 flex-col">
      <KotakGalat error={error} retry={retry} hrefBeranda="/" />
    </main>
  );
}
