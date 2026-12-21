'use client';

import { KotakGalat } from '@/modul/akun-laporan/komponen/kotak-galat';

// [AI] prompt: "Tambahkan halaman error.tsx dan global-error.tsx yang menampilkan pesan ramah tanpa detail teknis, serta fungsi catatGalat di src/lib/log.ts yang mencatat detail galat dan konteksnya ke log server, lalu pakai di terjemahkanGalatDb dan Route Handler."
//   Tugas 9 · Willy
// Galat di halaman admin. Berada di dalam layout admin, jadi sidebar tetap tampil dan admin bisa langsung
// pindah ke menu lain tanpa memuat ulang aplikasi.
export default function HalamanGalatAdmin({ error, retry }: { error: unknown; retry: () => void }) {
  return <KotakGalat error={error} retry={retry} hrefBeranda="/admin" />;
}
