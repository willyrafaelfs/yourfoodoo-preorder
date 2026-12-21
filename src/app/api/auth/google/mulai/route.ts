import { cookies } from 'next/headers';
import type { NextRequest } from 'next/server';
import { ambilLanjutAman } from '@/lib/auth';
import { catatGalat } from '@/lib/log';
import {
  ambilKredensialGoogle,
  ambilUrlCallback,
  buatPkce,
  jawabanHalamanGalat,
  NAMA_COOKIE_GOOGLE,
  PATH_COOKIE_GOOGLE,
  UMUR_COOKIE_GOOGLE_DETIK,
  URL_OTORISASI_GOOGLE,
  type SimpananGoogle,
} from '@/modul/akun-laporan/login-google';

// [AI] prompt: "Tambahkan login Google untuk pelanggan dengan alur Authorization Code dan PKCE memakai fetch ke endpoint Google, lalu buat atau hubungkan akun pelanggan berdasarkan google_id dan email, dan simpan sesinya di tabel sesi yang sudah ada."
//   Tugas 9 · Willy
// GET /api/auth/google/mulai?lanjut=/checkout
// Langkah 1 alur: siapkan state dan PKCE, simpan di cookie, lalu arahkan browser ke halaman pilih akun Google.
export async function GET(request: NextRequest) {
  let idKlien: string;
  try {
    idKlien = ambilKredensialGoogle().idKlien;
  } catch (e) {
    // [AI] prompt: "Tambahkan halaman error.tsx dan global-error.tsx yang menampilkan pesan ramah tanpa detail teknis, serta fungsi catatGalat di src/lib/log.ts yang mencatat detail galat dan konteksnya ke log server, lalu pakai di terjemahkanGalatDb dan Route Handler."
    //   Tugas 9 · Willy
    catatGalat('login google: mulai', e);
    return jawabanHalamanGalat('Login Google belum bisa dipakai. Silakan hubungi admin Yourfoodoo.', 500);
  }

  const { state, verifier, challenge } = buatPkce();
  const simpanan: SimpananGoogle = {
    state,
    verifier,
    lanjut: ambilLanjutAman(request.nextUrl.searchParams.get('lanjut')),
  };

  (await cookies()).set(NAMA_COOKIE_GOOGLE, JSON.stringify(simpanan), {
    httpOnly: true, // verifier tidak boleh terbaca JavaScript di browser
    // 'lax' (bukan 'strict'): kembalinya dari accounts.google.com adalah navigasi GET dari situs lain,
    // dan cookie 'lax' tetap ikut pada navigasi seperti itu.
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: PATH_COOKIE_GOOGLE,
    maxAge: UMUR_COOKIE_GOOGLE_DETIK,
  });

  const urlGoogle = new URL(URL_OTORISASI_GOOGLE);
  urlGoogle.search = new URLSearchParams({
    client_id: idKlien,
    redirect_uri: ambilUrlCallback(request.nextUrl.origin),
    response_type: 'code', // Authorization Code: Google mengembalikan code, bukan token, ke browser
    scope: 'openid email profile',
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    prompt: 'select_account', // selalu tampilkan pilihan akun, berguna bila satu browser punya beberapa akun
  }).toString();

  return Response.redirect(urlGoogle, 302);
}
