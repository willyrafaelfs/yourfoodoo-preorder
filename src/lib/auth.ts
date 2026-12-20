// [AI] prompt: "Buat halaman /masuk dan Server Action masuk yang memeriksa email dan password dengan bcrypt, membuat sesi di tabel sesi dengan token acak di cookie HttpOnly berumur 8 jam, serta aksi keluar yang menghapus sesi dan cookie."
//   Tugas 8 · Willy
// Login email + password dengan session di server (tabel `sesi`), dipakai semua modul.
import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { and, asc, eq, gt, lte, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { GalatAplikasi } from '@/lib/db/galat';
import { pengguna, sesi } from '@/lib/db/skema';

// [AI] prompt: "Buat halaman /masuk dan Server Action masuk yang memeriksa email dan password dengan bcrypt, membuat sesi di tabel sesi dengan token acak di cookie HttpOnly berumur 8 jam, serta aksi keluar yang menghapus sesi dan cookie."
//   Tugas 8 · Willy
export type Peran = 'admin' | 'staf_dapur' | 'pelanggan';

// [AI] prompt: "Buat halaman /masuk dan Server Action masuk yang memeriksa email dan password dengan bcrypt, membuat sesi di tabel sesi dengan token acak di cookie HttpOnly berumur 8 jam, serta aksi keluar yang menghapus sesi dan cookie."
//   Tugas 8 · Willy
export type PenggunaMasuk = { idPengguna: number; nama: string; email: string; peran: Peran };

// [AI] prompt: "Buat halaman /masuk dan Server Action masuk yang memeriksa email dan password dengan bcrypt, membuat sesi di tabel sesi dengan token acak di cookie HttpOnly berumur 8 jam, serta aksi keluar yang menghapus sesi dan cookie."
//   Tugas 8 · Willy
const NAMA_COOKIE_SESI = 'yf_sesi';

// [AI] prompt: "Buat halaman /masuk dan Server Action masuk yang memeriksa email dan password dengan bcrypt, membuat sesi di tabel sesi dengan token acak di cookie HttpOnly berumur 8 jam, serta aksi keluar yang menghapus sesi dan cookie."
//   Tugas 8 · Willy
// Satu hari kerja: pengguna tidak perlu login berulang, tetapi sesi yang lupa ditutup tidak berlaku selamanya.
const LAMA_SESI_JAM = 8;

// [AI] prompt: "Buat halaman /masuk dan Server Action masuk yang memeriksa email dan password dengan bcrypt, membuat sesi di tabel sesi dengan token acak di cookie HttpOnly berumur 8 jam, serta aksi keluar yang menghapus sesi dan cookie."
//   Tugas 8 · Willy
// Token mentah hanya ada di cookie browser; basis data menyimpan hash-nya. SHA-256 (cepat) cukup karena
// token 32 byte acak mustahil ditebak, berbeda dengan password yang butuh bcrypt (lambat).
function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

// [AI] prompt: "Buat halaman /masuk dan Server Action masuk yang memeriksa email dan password dengan bcrypt, membuat sesi di tabel sesi dengan token acak di cookie HttpOnly berumur 8 jam, serta aksi keluar yang menghapus sesi dan cookie."
//   Tugas 8 · Willy
// Halaman pertama setiap peran, dipakai setelah login.
export function ambilBerandaPeran(peran: Peran): string {
  if (peran === 'admin') return '/admin';
  if (peran === 'staf_dapur') return '/dapur';
  return '/';
}

// [AI] prompt: "Buat halaman /masuk dan Server Action masuk yang memeriksa email dan password dengan bcrypt, membuat sesi di tabel sesi dengan token acak di cookie HttpOnly berumur 8 jam, serta aksi keluar yang menghapus sesi dan cookie."
//   Tugas 8 · Willy
// Dipanggil setelah password terbukti benar. Hanya boleh dari Server Action, karena menulis cookie.
export async function buatSesi(idPengguna: number): Promise<void> {
  const token = randomBytes(32).toString('base64url');

  // Bersih-bersih: sesi lama akun ini yang sudah kedaluwarsa tidak berguna lagi.
  // Setara SQL: DELETE FROM sesi WHERE id_pengguna = $1 AND kedaluwarsa_pada <= now();
  await db.delete(sesi).where(and(eq(sesi.idPengguna, idPengguna), lte(sesi.kedaluwarsaPada, sql`now()`)));

  // Setara SQL: INSERT INTO sesi (id_sesi, id_pengguna, kedaluwarsa_pada)
  //             VALUES ($1, $2, now() + make_interval(hours => $3));
  // Waktunya memakai jam basis data, sama dengan jam yang dipakai saat memeriksa sesi.
  await db.insert(sesi).values({
    idSesi: hashToken(token),
    idPengguna,
    kedaluwarsaPada: sql`now() + make_interval(hours => ${LAMA_SESI_JAM})`,
  });

  const cookieStore = await cookies();
  cookieStore.set(NAMA_COOKIE_SESI, token, {
    httpOnly: true, // JavaScript di browser tidak bisa membaca token (mengurangi dampak XSS)
    sameSite: 'lax', // tidak ikut terkirim pada POST dari situs lain (mencegah CSRF)
    secure: process.env.NODE_ENV === 'production', // hanya lewat HTTPS; localhost saat dev memakai HTTP
    path: '/',
    maxAge: LAMA_SESI_JAM * 60 * 60, // dalam detik
  });
}

// [AI] prompt: "Buat halaman /masuk dan Server Action masuk yang memeriksa email dan password dengan bcrypt, membuat sesi di tabel sesi dengan token acak di cookie HttpOnly berumur 8 jam, serta aksi keluar yang menghapus sesi dan cookie."
//   Tugas 8 · Willy
// Logout: baris sesi dihapus juga, bukan hanya cookie. Jadi token yang sempat disalin orang lain ikut mati.
export async function hapusSesiSaatIni(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(NAMA_COOKIE_SESI)?.value;
  if (token) {
    // Setara SQL: DELETE FROM sesi WHERE id_sesi = $1;
    await db.delete(sesi).where(eq(sesi.idSesi, hashToken(token)));
  }
  cookieStore.delete(NAMA_COOKIE_SESI);
}

// [AI] prompt: "Buat halaman /masuk dan Server Action masuk yang memeriksa email dan password dengan bcrypt, membuat sesi di tabel sesi dengan token acak di cookie HttpOnly berumur 8 jam, serta aksi keluar yang menghapus sesi dan cookie."
//   Tugas 8 · Willy
/** Pengguna dari cookie sesi yang masih berlaku, atau null. Dipakai layout untuk menampilkan nama. */
export async function ambilPenggunaMasuk(): Promise<PenggunaMasuk | null> {
  const token = (await cookies()).get(NAMA_COOKIE_SESI)?.value;
  if (!token) return null;

  // Setara SQL: SELECT p.id_pengguna, p.nama, p.email, p.peran
  //             FROM sesi s JOIN pengguna p ON s.id_pengguna = p.id_pengguna
  //             WHERE s.id_sesi = $1 AND s.kedaluwarsa_pada > now() AND p.status_aktif = true;
  // Peran dan status dibaca dari tabel pengguna setiap permintaan, jadi perubahan oleh admin langsung berlaku.
  const [baris] = await db
    .select({
      idPengguna: pengguna.idPengguna,
      nama: pengguna.nama,
      email: pengguna.email,
      peran: pengguna.peran,
    })
    .from(sesi)
    .innerJoin(pengguna, eq(sesi.idPengguna, pengguna.idPengguna))
    .where(
      and(
        eq(sesi.idSesi, hashToken(token)),
        gt(sesi.kedaluwarsaPada, sql`now()`),
        eq(pengguna.statusAktif, true),
      ),
    )
    .limit(1);

  if (!baris) return null;
  // Kolom peran bertipe VARCHAR; isinya dijamin salah satu Peran oleh ck_pengguna_peran.
  return { ...baris, peran: baris.peran as Peran };
}

// [AI] prompt: "Buat utilitas bersama untuk format rupiah, format angka, tanggal WIB, hasil Server Action, penerjemah galat PostgreSQL, dan pengguna sementara sebelum fitur login dibuat di Tugas 8."
export type PeranStaf = 'admin' | 'staf_dapur';

// [AI] prompt: "Buat utilitas bersama untuk format rupiah, format angka, tanggal WIB, hasil Server Action, penerjemah galat PostgreSQL, dan pengguna sementara sebelum fitur login dibuat di Tugas 8."
export type PenggunaSementara = {
  idPengguna: number;
  nama: string;
  peran: PeranStaf;
};

// [AI] prompt: "Buat utilitas bersama untuk format rupiah, format angka, tanggal WIB, hasil Server Action, penerjemah galat PostgreSQL, dan pengguna sementara sebelum fitur login dibuat di Tugas 8."
// Selama login belum ada, kolom seperti `dicatat_oleh` diisi dengan pengguna aktif pertama
// (urut id_pengguna) yang berperan sesuai.
/** @deprecated Sisa Tugas 7, dihapus setelah semua modul pindah ke `wajibPeran()`. Jangan dipakai di kode baru. */
export async function ambilPenggunaSementara(peran: PeranStaf): Promise<PenggunaSementara> {
  const [penggunaPertama] = await db
    .select({ idPengguna: pengguna.idPengguna, nama: pengguna.nama })
    .from(pengguna)
    .where(and(eq(pengguna.peran, peran), eq(pengguna.statusAktif, true)))
    .orderBy(asc(pengguna.idPengguna))
    .limit(1);

  if (!penggunaPertama) {
    throw new GalatAplikasi(
      'PENGGUNA_TIDAK_ADA',
      `Belum ada pengguna aktif dengan peran ${peran}. Jalankan ulang skrip db/sql Tugas 6.`,
    );
  }

  return { ...penggunaPertama, peran };
}
