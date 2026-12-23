// [AI] prompt: "Tambahkan login Google untuk pelanggan dengan alur Authorization Code dan PKCE memakai fetch ke endpoint Google, lalu buat atau hubungkan akun pelanggan berdasarkan google_id dan email, dan simpan sesinya di tabel sesi yang sudah ada."
//   Tugas 9 · Willy
// Login Google (pelanggan, admin, dan staf dapur), ditulis sendiri dengan fetch (tanpa Auth.js atau pustaka OAuth).
// Alasannya: admin dan staf sudah memakai sesi di tabel `sesi` (Tugas 8). Bila pelanggan memakai Auth.js,
// aplikasi punya dua mekanisme sesi yang harus dijaga bersama. Dengan cara ini Google hanya dipakai untuk
// memastikan "orang ini pemilik email X"; setelah itu buatSesi() yang sama dipakai untuk semua peran,
// dan wajibPeran()/ambilPenggunaMasuk() tidak perlu tahu cara orang itu masuk.
//
// Alur Authorization Code + PKCE:
// 1. /api/auth/google/mulai   : buat state + code_verifier acak, simpan di cookie, arahkan browser ke Google.
// 2. Google                   : pengguna memilih akun dan setuju, lalu Google mengarahkan kembali dengan ?code=&state=.
// 3. /api/auth/google/callback: cocokkan state, tukar code (+ code_verifier) dengan token, ambil profil,
//                               cari akun (atau buat akun pelanggan), buat sesi.
import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { cekProfilLengkap, type Peran } from '@/lib/auth';
import { db } from '@/lib/db';
import { pengguna } from '@/lib/db/skema';

// [AI] prompt: "Tambahkan login Google untuk pelanggan dengan alur Authorization Code dan PKCE memakai fetch ke endpoint Google, lalu buat atau hubungkan akun pelanggan berdasarkan google_id dan email, dan simpan sesinya di tabel sesi yang sudah ada."
//   Tugas 9 · Willy
// Endpoint resmi Google (OpenID Connect).
export const URL_OTORISASI_GOOGLE = 'https://accounts.google.com/o/oauth2/v2/auth';
const URL_TOKEN_GOOGLE = 'https://oauth2.googleapis.com/token';
const URL_USERINFO_GOOGLE = 'https://openidconnect.googleapis.com/v1/userinfo';

// [AI] prompt: "Tambahkan login Google untuk pelanggan dengan alur Authorization Code dan PKCE memakai fetch ke endpoint Google, lalu buat atau hubungkan akun pelanggan berdasarkan google_id dan email, dan simpan sesinya di tabel sesi yang sudah ada."
//   Tugas 9 · Willy
// Cookie sementara yang menyimpan state, code_verifier, dan tujuan selama pengguna berada di halaman Google.
// Path-nya hanya /api/auth/google, jadi tidak ikut terkirim ke halaman lain.
export const NAMA_COOKIE_GOOGLE = 'yf_google';
export const PATH_COOKIE_GOOGLE = '/api/auth/google';
export const UMUR_COOKIE_GOOGLE_DETIK = 10 * 60; // 10 menit cukup untuk memilih akun di Google

// [AI] prompt: "Tambahkan login Google untuk pelanggan dengan alur Authorization Code dan PKCE memakai fetch ke endpoint Google, lalu buat atau hubungkan akun pelanggan berdasarkan google_id dan email, dan simpan sesinya di tabel sesi yang sudah ada."
//   Tugas 9 · Willy
// Batas waktu setiap permintaan ke Google, agar halaman tidak menggantung bila Google lambat.
const BATAS_WAKTU_GOOGLE_MS = 10_000;

// [AI] prompt: "Tambahkan login Google untuk pelanggan dengan alur Authorization Code dan PKCE memakai fetch ke endpoint Google, lalu buat atau hubungkan akun pelanggan berdasarkan google_id dan email, dan simpan sesinya di tabel sesi yang sudah ada."
//   Tugas 9 · Willy
export type SimpananGoogle = { state: string; verifier: string; lanjut: string };

// [AI] prompt: "Tambahkan login Google untuk pelanggan dengan alur Authorization Code dan PKCE memakai fetch ke endpoint Google, lalu buat atau hubungkan akun pelanggan berdasarkan google_id dan email, dan simpan sesinya di tabel sesi yang sudah ada."
//   Tugas 9 · Willy
// Kredensial dibaca dari .env.local. Galat yang dilempar hanya masuk log server, bukan ke pengguna.
export function ambilKredensialGoogle(): { idKlien: string; rahasiaKlien: string } {
  const idKlien = process.env.AUTH_GOOGLE_ID;
  const rahasiaKlien = process.env.AUTH_GOOGLE_SECRET;
  if (!idKlien || !rahasiaKlien) {
    throw new Error('AUTH_GOOGLE_ID atau AUTH_GOOGLE_SECRET belum diisi di .env.local');
  }
  return { idKlien, rahasiaKlien };
}

// [AI] prompt: "Tambahkan login Google untuk pelanggan dengan alur Authorization Code dan PKCE memakai fetch ke endpoint Google, lalu buat atau hubungkan akun pelanggan berdasarkan google_id dan email, dan simpan sesinya di tabel sesi yang sudah ada."
//   Tugas 9 · Willy
// Alamat callback harus SAMA PERSIS dengan "Authorized redirect URI" di Google Cloud Console, dan sama
// antara langkah mulai dan callback. Diturunkan dari alamat permintaan: localhost:3000 saat dev.
export function ambilUrlCallback(asal: string): string {
  return new URL('/api/auth/google/callback', asal).toString();
}

// [AI] prompt: "Tambahkan login Google untuk pelanggan dengan alur Authorization Code dan PKCE memakai fetch ke endpoint Google, lalu buat atau hubungkan akun pelanggan berdasarkan google_id dan email, dan simpan sesinya di tabel sesi yang sudah ada."
//   Tugas 9 · Willy
// state     : nilai acak yang harus kembali utuh dari Google. Mencegah orang lain "menyuntikkan" hasil login
//             miliknya ke browser korban (CSRF login): callback tanpa state yang cocok dengan cookie ditolak.
// verifier  : rahasia PKCE yang tidak pernah dikirim ke Google pada langkah 1; yang dikirim hanya hash-nya
//             (challenge). Saat menukar code, verifier aslinya dikirim, jadi code yang dicuri di tengah jalan
//             tidak berguna tanpa verifier yang ada di cookie HttpOnly.
export function buatPkce(): { state: string; verifier: string; challenge: string } {
  const state = randomBytes(16).toString('base64url');
  const verifier = randomBytes(32).toString('base64url'); // 43 karakter, sesuai syarat PKCE (43–128)
  // S256: challenge = BASE64URL(SHA256(verifier)) tanpa padding "=".
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  return { state, verifier, challenge };
}

// [AI] prompt: "Tambahkan login Google untuk pelanggan dengan alur Authorization Code dan PKCE memakai fetch ke endpoint Google, lalu buat atau hubungkan akun pelanggan berdasarkan google_id dan email, dan simpan sesinya di tabel sesi yang sudah ada."
//   Tugas 9 · Willy
// Isi cookie bisa diubah pemilik browser, jadi bentuknya diperiksa dulu. Rusak atau kosong → null (ditolak).
export function bacaSimpananGoogle(isiCookie: string | undefined): SimpananGoogle | null {
  if (!isiCookie) return null;
  try {
    const data: unknown = JSON.parse(isiCookie);
    const s = data as Partial<SimpananGoogle>;
    if (typeof s.state !== 'string' || typeof s.verifier !== 'string' || typeof s.lanjut !== 'string') return null;
    return { state: s.state, verifier: s.verifier, lanjut: s.lanjut };
  } catch {
    return null;
  }
}

// [AI] prompt: "Tambahkan login Google untuk pelanggan dengan alur Authorization Code dan PKCE memakai fetch ke endpoint Google, lalu buat atau hubungkan akun pelanggan berdasarkan google_id dan email, dan simpan sesinya di tabel sesi yang sudah ada."
//   Tugas 9 · Willy
export type ProfilGoogle = { googleId: string; email: string; emailTerverifikasi: boolean; nama: string };

// [AI] prompt: "Tambahkan login Google untuk pelanggan dengan alur Authorization Code dan PKCE memakai fetch ke endpoint Google, lalu buat atau hubungkan akun pelanggan berdasarkan google_id dan email, dan simpan sesinya di tabel sesi yang sudah ada."
//   Tugas 9 · Willy
// Langkah 3 alur: code → access token → profil.
// Profil diambil dari endpoint userinfo (bukan dengan membuka id_token sendiri) karena jawabannya datang
// langsung dari server Google lewat HTTPS, jadi tidak perlu memeriksa tanda tangan JWT.
export async function ambilProfilGoogle(code: string, verifier: string, urlCallback: string): Promise<ProfilGoogle> {
  const { idKlien, rahasiaKlien } = ambilKredensialGoogle();

  const jawabanToken = await fetch(URL_TOKEN_GOOGLE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: idKlien,
      client_secret: rahasiaKlien, // dikirim dari server, tidak pernah sampai ke browser
      redirect_uri: urlCallback,
      grant_type: 'authorization_code',
      code_verifier: verifier,
    }),
    signal: AbortSignal.timeout(BATAS_WAKTU_GOOGLE_MS),
    cache: 'no-store',
  });
  if (!jawabanToken.ok) {
    // Isi jawaban Google (misalnya "invalid_grant") masuk log untuk dicari penyebabnya.
    throw new Error(`Token Google ditolak (${jawabanToken.status}): ${await jawabanToken.text()}`);
  }
  const token = (await jawabanToken.json()) as { access_token?: string };
  if (!token.access_token) throw new Error('Jawaban token Google tidak berisi access_token');

  const jawabanProfil = await fetch(URL_USERINFO_GOOGLE, {
    headers: { Authorization: `Bearer ${token.access_token}` },
    signal: AbortSignal.timeout(BATAS_WAKTU_GOOGLE_MS),
    cache: 'no-store',
  });
  if (!jawabanProfil.ok) {
    throw new Error(`Profil Google gagal diambil (${jawabanProfil.status}): ${await jawabanProfil.text()}`);
  }
  const profil = (await jawabanProfil.json()) as {
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
  };
  if (!profil.sub || !profil.email) throw new Error('Profil Google tidak berisi sub atau email');

  const email = profil.email.trim().toLowerCase();
  return {
    googleId: profil.sub, // id akun Google yang tetap, walaupun pemiliknya mengganti email
    email,
    emailTerverifikasi: profil.email_verified === true,
    // Nama boleh kosong di Google; sementara dipakai bagian depan email, bisa diubah di /profil.
    nama: (profil.name?.trim() || email.split('@')[0]).slice(0, 100),
  };
}

// [AI] prompt: "Tambahkan login Google untuk pelanggan dengan alur Authorization Code dan PKCE memakai fetch ke endpoint Google, lalu buat atau hubungkan akun pelanggan berdasarkan google_id dan email, dan simpan sesinya di tabel sesi yang sudah ada."
//   Tugas 9 · Willy
// [AI] prompt: "Izinkan admin dan staf dapur masuk dengan Google bila emailnya sudah terdaftar di tabel pengguna, arahkan sesuai perannya, tolak akun Google lain yang mencoba memakai akun yang sudah terhubung, lepaskan hubungan Google saat email staf diganti, lalu ganti email admin dan satu staf dapur di data awal dengan Gmail uji yang saya berikan."
//   Revisi dosen · Willy
export type HasilAkunGoogle =
  | { diterima: true; idPengguna: number; peran: Peran; sudahLengkap: boolean }
  | { diterima: false; pesan: string };

// [AI] prompt: "Tambahkan login Google untuk pelanggan dengan alur Authorization Code dan PKCE memakai fetch ke endpoint Google, lalu buat atau hubungkan akun pelanggan berdasarkan google_id dan email, dan simpan sesinya di tabel sesi yang sudah ada."
//   Tugas 9 · Willy
// Urutan pencarian: google_id dulu (tetap walau email diganti), lalu email, lalu buat akun baru.
// Galat basis data dilempar ke pemanggil (callback) yang mencatatnya dan menampilkan pesan ramah.
// [AI] prompt: "Izinkan admin dan staf dapur masuk dengan Google bila emailnya sudah terdaftar di tabel pengguna, arahkan sesuai perannya, tolak akun Google lain yang mencoba memakai akun yang sudah terhubung, lepaskan hubungan Google saat email staf diganti, lalu ganti email admin dan satu staf dapur di data awal dengan Gmail uji yang saya berikan."
//   Revisi dosen · Willy
// Berlaku untuk semua peran. Akun baru yang dibuat di sini selalu pelanggan: Google tidak pernah membuat
// admin atau staf, keduanya hanya dibuat lewat halaman Akun staf.
export async function cariAtauBuatAkunGoogle(profil: ProfilGoogle): Promise<HasilAkunGoogle> {
  const kolom = {
    idPengguna: pengguna.idPengguna,
    peran: pengguna.peran,
    googleId: pengguna.googleId,
    noHp: pengguna.noHp,
    alamat: pengguna.alamat,
    statusAktif: pengguna.statusAktif,
  };

  // 1. Setara SQL: SELECT ... FROM pengguna WHERE google_id = $1;
  const [akunGoogle] = await db.select(kolom).from(pengguna).where(eq(pengguna.googleId, profil.googleId)).limit(1);
  // 2. Belum pernah login Google → Setara SQL: SELECT ... FROM pengguna WHERE email = $1;
  const [akun] = akunGoogle
    ? [akunGoogle]
    : await db.select(kolom).from(pengguna).where(eq(pengguna.email, profil.email)).limit(1);

  if (akun) {
    if (!akun.statusAktif) {
      return { diterima: false, pesan: 'Akun ini sedang dinonaktifkan. Silakan hubungi admin Yourfoodoo.' };
    }
    // Kolom peran bertipe VARCHAR; isinya dijamin salah satu Peran oleh ck_pengguna_peran.
    const peran = akun.peran as Peran;
    // [AI] prompt: "Izinkan admin dan staf dapur masuk dengan Google bila emailnya sudah terdaftar di tabel pengguna, arahkan sesuai perannya, tolak akun Google lain yang mencoba memakai akun yang sudah terhubung, lepaskan hubungan Google saat email staf diganti, lalu ganti email admin dan satu staf dapur di data awal dengan Gmail uji yang saya berikan."
    //   Revisi dosen · Willy
    // Admin dan staf yang sudah terhubung ke satu akun Google tidak boleh diambil alih akun Google lain yang
    // emailnya sama. Hubungannya baru lepas bila admin mengganti email akun itu di halaman Akun staf.
    if (peran !== 'pelanggan' && akun.googleId !== null && akun.googleId !== profil.googleId) {
      return {
        diterima: false,
        pesan: 'Akun ini sudah terhubung ke akun Google lain. Silakan hubungi admin Yourfoodoo.',
      };
    }
    // Ditemukan lewat email tetapi google_id berbeda (misalnya data contoh yang google_id-nya rekaan):
    // Google sudah memastikan orang ini pemilik email tersebut, jadi akunnya dihubungkan ke akun Google ini.
    if (akun.googleId !== profil.googleId) {
      // Setara SQL: UPDATE pengguna SET google_id = $1 WHERE id_pengguna = $2;
      await db.update(pengguna).set({ googleId: profil.googleId }).where(eq(pengguna.idPengguna, akun.idPengguna));
    }
    // Nomor HP dan alamat hanya dibutuhkan pelanggan, jadi admin dan staf selalu dianggap lengkap.
    const sudahLengkap = peran !== 'pelanggan' || cekProfilLengkap(akun.noHp, akun.alamat);
    return { diterima: true, idPengguna: akun.idPengguna, peran, sudahLengkap };
  }

  // 3. Belum ada sama sekali → akun pelanggan baru. no_hp dan alamat dilengkapi di /profil.
  // Setara SQL: INSERT INTO pengguna (nama, email, google_id, peran)
  //             VALUES ($1, $2, $3, 'pelanggan') RETURNING id_pengguna;
  const [baru] = await db
    .insert(pengguna)
    .values({ nama: profil.nama, email: profil.email, googleId: profil.googleId, peran: 'pelanggan' })
    .returning({ idPengguna: pengguna.idPengguna });
  return { diterima: true, idPengguna: baru.idPengguna, peran: 'pelanggan', sudahLengkap: false };
}

// [AI] prompt: "Tambahkan login Google untuk pelanggan dengan alur Authorization Code dan PKCE memakai fetch ke endpoint Google, lalu buat atau hubungkan akun pelanggan berdasarkan google_id dan email, dan simpan sesinya di tabel sesi yang sudah ada."
//   Tugas 9 · Willy
// Route Handler tidak merender komponen React, jadi pesan gagal dikirim sebagai halaman HTML kecil.
// Pesan hanya berasal dari teks tetap di kode ini (bukan dari URL atau Google), jadi aman disisipkan.
export function jawabanHalamanGalat(pesan: string, status: number): Response {
  const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Gagal masuk · Yourfoodoo</title>
<style>body{font-family:system-ui,sans-serif;max-width:24rem;margin:15vh auto;padding:0 1rem;line-height:1.5}</style>
</head>
<body>
<h1>Gagal masuk</h1>
<p>${pesan}</p>
<p><a href="/masuk">Kembali ke halaman masuk</a></p>
</body>
</html>`;
  return new Response(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
