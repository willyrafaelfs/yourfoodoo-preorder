// [AI] prompt: "Buat halaman /masuk dan Server Action masuk yang memeriksa email dan password dengan bcrypt, membuat sesi di tabel sesi dengan token acak di cookie HttpOnly berumur 8 jam, serta aksi keluar yang menghapus sesi dan cookie."
//   Tugas 8 · Willy
// Session di server (tabel `sesi`) untuk semua peran: admin/staf masuk dengan email + password,
// pelanggan dengan Google (src/app/api/auth/google). Keduanya berakhir di buatSesi() yang sama.
import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { and, eq, gt, lte, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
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

// [AI] prompt: "Tambahkan login Google untuk pelanggan dengan alur Authorization Code dan PKCE memakai fetch ke endpoint Google, lalu buat atau hubungkan akun pelanggan berdasarkan google_id dan email, dan simpan sesinya di tabel sesi yang sudah ada."
//   Tugas 9 · Willy
// Tujuan setelah login (?lanjut=...) datang dari URL, jadi bisa diisi orang lain. Hanya path di situs ini
// yang diterima. "//contoh.com" dan "/\contoh.com" ditolak karena browser membacanya sebagai alamat situs lain
// (open redirect: korban mengira membuka Yourfoodoo, lalu dibawa ke situs palsu).
export function ambilLanjutAman(lanjut: string | null | undefined): string {
  if (!lanjut || !lanjut.startsWith('/') || lanjut.startsWith('//') || lanjut.startsWith('/\\')) return '/';
  return lanjut;
}

// [AI] prompt: "Buat halaman /masuk dan Server Action masuk yang memeriksa email dan password dengan bcrypt, membuat sesi di tabel sesi dengan token acak di cookie HttpOnly berumur 8 jam, serta aksi keluar yang menghapus sesi dan cookie."
//   Tugas 8 · Willy
// Dipanggil setelah login berhasil (password benar, atau Google sudah memastikan pemilik akun).
// Hanya boleh dari Server Action atau Route Handler, karena menulis cookie.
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

// [AI] prompt: "Buat wajibPeran dan wajibPeranApi sesuai kontrak, proxy.ts yang menyaring /admin dan /dapur tanpa cookie sesi, halaman /tidak-berhak, tombol keluar dan nama pengguna di layout, lalu pasang wajibPeran di setiap halaman dan aksi modul Pengeluaran."
//   Tugas 8 · Willy
/**
 * Untuk SETIAP page.tsx dan SETIAP Server Action yang dilindungi, dipanggil paling atas (sebelum try/catch).
 * Tanpa sesi → redirect('/masuk'). Peran tidak termasuk daftar → redirect('/tidak-berhak').
 */
// Harus di luar try/catch karena redirect() bekerja dengan melempar error khusus; di dalam try, error itu
// tertangkap catch dan pengguna malah melihat pesan galat.
export async function wajibPeran(...peran: Peran[]): Promise<PenggunaMasuk> {
  const penggunaMasuk = await ambilPenggunaMasuk();
  if (!penggunaMasuk) redirect('/masuk');
  if (!peran.includes(penggunaMasuk.peran)) redirect('/tidak-berhak');
  return penggunaMasuk;
}

// [AI] prompt: "Buat wajibPeran dan wajibPeranApi sesuai kontrak, proxy.ts yang menyaring /admin dan /dapur tanpa cookie sesi, halaman /tidak-berhak, tombol keluar dan nama pengguna di layout, lalu pasang wajibPeran di setiap halaman dan aksi modul Pengeluaran."
//   Tugas 8 · Willy
/**
 * Untuk Route Handler (endpoint JSON). Mengembalikan PenggunaMasuk, atau Response JSON
 * 401 { galat: 'Silakan masuk terlebih dahulu.' } / 403 { galat: 'Anda tidak berhak mengakses data ini.' }.
 * Pemakaian: const hasil = await wajibPeranApi('admin'); if (hasil instanceof Response) return hasil;
 */
// Pemanggil endpoint adalah kode (fetch), bukan orang, jadi dijawab dengan status HTTP, bukan diarahkan ke halaman.
// 401 = belum dikenal (belum masuk), 403 = dikenal tetapi tidak berhak.
export async function wajibPeranApi(...peran: Peran[]): Promise<PenggunaMasuk | Response> {
  const penggunaMasuk = await ambilPenggunaMasuk();
  if (!penggunaMasuk) {
    return Response.json({ galat: 'Silakan masuk terlebih dahulu.' }, { status: 401 });
  }
  if (!peran.includes(penggunaMasuk.peran)) {
    return Response.json({ galat: 'Anda tidak berhak mengakses data ini.' }, { status: 403 });
  }
  return penggunaMasuk;
}

// [AI] prompt: "Buat halaman /profil untuk melengkapi nama, nomor WhatsApp, alamat, dan patokan pelanggan dengan validasi server, fungsi wajibPelangganLengkap sesuai kontrak, serta perluas proxy dan layout toko untuk halaman pelanggan."
//   Tugas 9 · Willy
// Profil pelanggan dianggap lengkap bila no_hp dan alamat terisi: keduanya dibutuhkan untuk konfirmasi lewat
// WhatsApp dan mengantar pesanan. Dipakai login Google (ke /profil atau tidak) dan wajibPelangganLengkap().
export function cekProfilLengkap(noHp: string | null, alamat: string | null): boolean {
  return Boolean(noHp?.trim() && alamat?.trim());
}

// [AI] prompt: "Buat halaman /profil untuk melengkapi nama, nomor WhatsApp, alamat, dan patokan pelanggan dengan validasi server, fungsi wajibPelangganLengkap sesuai kontrak, serta perluas proxy dan layout toko untuk halaman pelanggan."
//   Tugas 9 · Willy
/** Untuk halaman dan aksi pelanggan yang butuh profil lengkap (checkout, kirim bukti).
 *  Tanpa sesi → redirect('/masuk?lanjut=<path>'); bukan pelanggan → '/tidak-berhak';
 *  no_hp atau alamat kosong → redirect('/profil?lanjut=<path>'). */
// Sama seperti wajibPeran(): panggil di baris paling atas, di luar try/catch.
// `lanjut` adalah path halaman pemanggil (misalnya '/checkout'), agar pelanggan dikembalikan ke sana.
export async function wajibPelangganLengkap(lanjut: string): Promise<PenggunaMasuk> {
  const tujuan = encodeURIComponent(ambilLanjutAman(lanjut));
  const penggunaMasuk = await ambilPenggunaMasuk();
  if (!penggunaMasuk) redirect(`/masuk?lanjut=${tujuan}`);
  if (penggunaMasuk.peran !== 'pelanggan') redirect('/tidak-berhak');

  // Dibaca dari basis data setiap kali (bukan disimpan di sesi), jadi profil yang baru diisi langsung berlaku.
  // Setara SQL: SELECT no_hp, alamat FROM pengguna WHERE id_pengguna = $1;
  const [profil] = await db
    .select({ noHp: pengguna.noHp, alamat: pengguna.alamat })
    .from(pengguna)
    .where(eq(pengguna.idPengguna, penggunaMasuk.idPengguna))
    .limit(1);
  if (!profil || !cekProfilLengkap(profil.noHp, profil.alamat)) redirect(`/profil?lanjut=${tujuan}`);

  return penggunaMasuk;
}
