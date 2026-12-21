// [AI] prompt: "Tambahkan halaman error.tsx dan global-error.tsx yang menampilkan pesan ramah tanpa detail teknis, serta fungsi catatGalat di src/lib/log.ts yang mencatat detail galat dan konteksnya ke log server, lalu pakai di terjemahkanGalatDb dan Route Handler."
//   Tugas 9 · Willy
// Pencatatan galat di server. Pengguna hanya melihat pesan ramah; detail teknis (pesan asli, stack, isi query)
// hanya masuk ke sini, agar tidak membocorkan struktur basis data atau data orang lain ke browser.
import 'server-only';

// [AI] prompt: "Tambahkan halaman error.tsx dan global-error.tsx yang menampilkan pesan ramah tanpa detail teknis, serta fungsi catatGalat di src/lib/log.ts yang mencatat detail galat dan konteksnya ke log server, lalu pakai di terjemahkanGalatDb dan Route Handler."
//   Tugas 9 · Willy
/**
 * Menulis satu baris JSON ke console.error: { waktu, konteks, pesan, penyebab?, stack? }.
 * konteks = di mana galat terjadi, misalnya 'login google: callback' atau 'basis data'.
 * Contoh: catch (e) { catatGalat('api tagihan', e); return Response.json({ galat: '...' }, { status: 500 }); }
 */
// Satu baris JSON (bukan teks bebas berbaris-baris) supaya satu galat = satu baris log: mudah dicari dengan
// grep di terminal, dan terbaca rapi bila log dikirim ke layanan seperti Vercel Logs.
export function catatGalat(konteks: string, e: unknown): void {
  const galat = e instanceof Error ? e : null;
  // Drizzle membungkus galat PostgreSQL: pesan aslinya (misalnya "duplicate key value ...") ada di `cause`.
  const penyebab = galat?.cause instanceof Error ? galat.cause.message : undefined;

  console.error(
    JSON.stringify({
      waktu: new Date().toISOString(),
      konteks,
      pesan: galat ? galat.message : String(e), // yang dilempar bisa juga bukan Error, misalnya string
      penyebab,
      stack: galat?.stack,
    }),
  );
}
