'use server';

import { redirect } from 'next/navigation';
import bcrypt from 'bcryptjs';
import { and, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import { ambilBerandaPeran, buatSesi, hapusSesiSaatIni, type Peran } from '@/lib/auth';
import { db } from '@/lib/db';
import { terjemahkanGalatDb } from '@/lib/db/galat';
import { pengguna } from '@/lib/db/skema';
import type { HasilAksi } from '@/lib/util/hasil-aksi';
import { skemaMasuk } from './validasi';

// [AI] prompt: "Buat halaman /masuk dan Server Action masuk yang memeriksa email dan password dengan bcrypt, membuat sesi di tabel sesi dengan token acak di cookie HttpOnly berumur 8 jam, serta aksi keluar yang menghapus sesi dan cookie."
//   Tugas 8 · Willy
// Satu pesan untuk semua kegagalan, agar orang luar tidak bisa mencari tahu email mana yang terdaftar.
const PESAN_GAGAL_MASUK = 'Email atau password salah';

// [AI] prompt: "Buat halaman /masuk dan Server Action masuk yang memeriksa email dan password dengan bcrypt, membuat sesi di tabel sesi dengan token acak di cookie HttpOnly berumur 8 jam, serta aksi keluar yang menghapus sesi dan cookie."
//   Tugas 8 · Willy
// Hash bcrypt (biaya 12) dari teks acak yang tidak disimpan di mana pun, jadi tidak ada password yang cocok.
// Dibandingkan saat email tidak ditemukan supaya lama prosesnya sama dengan email yang terdaftar.
const HASH_TIRUAN = '$2b$12$ZC4OLKqQ.5V8Wa35ZTTkTuWtIV1drkuDiKIqBz3SfxWtxspMsBkt6';

// [AI] prompt: "Buat halaman /masuk dan Server Action masuk yang memeriksa email dan password dengan bcrypt, membuat sesi di tabel sesi dengan token acak di cookie HttpOnly berumur 8 jam, serta aksi keluar yang menghapus sesi dan cookie."
//   Tugas 8 · Willy
// Alur: validasi → cari akun → bandingkan password → buat sesi → buka halaman sesuai peran.
export async function masuk(_stateSebelum: HasilAksi, formData: FormData): Promise<HasilAksi> {
  const isian = {
    email: String(formData.get('email') ?? ''),
    password: String(formData.get('password') ?? ''),
  };
  // Hanya email yang dikembalikan ke form; password tidak pernah dikirim balik ke browser.
  const nilai = { email: isian.email };

  const hasil = skemaMasuk.safeParse(isian);
  if (!hasil.success) {
    return {
      berhasil: false,
      pesan: 'Periksa kembali isian yang ditandai.',
      galat: z.flattenError(hasil.error).fieldErrors,
      nilai,
    };
  }

  let peran: Peran;
  try {
    // Setara SQL: SELECT id_pengguna, peran, password_hash FROM pengguna
    //             WHERE email = $1 AND peran IN ('admin', 'staf_dapur') AND status_aktif = true;
    // Akun nonaktif dan pelanggan tidak ikut terambil, jadi hasilnya sama dengan email yang tidak terdaftar.
    const [akun] = await db
      .select({ idPengguna: pengguna.idPengguna, peran: pengguna.peran, passwordHash: pengguna.passwordHash })
      .from(pengguna)
      .where(
        and(
          eq(pengguna.email, hasil.data.email),
          inArray(pengguna.peran, ['admin', 'staf_dapur']),
          eq(pengguna.statusAktif, true),
        ),
      )
      .limit(1);

    // Password tidak bisa "dibuka" dari hash. bcrypt meng-hash password yang diketik dengan garam (salt)
    // yang tersimpan di dalam hash, lalu membandingkan hasilnya.
    const passwordCocok = await bcrypt.compare(hasil.data.password, akun?.passwordHash ?? HASH_TIRUAN);
    if (!akun || !passwordCocok) {
      return { berhasil: false, pesan: PESAN_GAGAL_MASUK, nilai };
    }

    await buatSesi(akun.idPengguna);
    peran = akun.peran as Peran;
  } catch (e) {
    return { berhasil: false, pesan: terjemahkanGalatDb(e), nilai };
  }

  // Di luar try/catch karena redirect() bekerja dengan melempar error khusus.
  redirect(ambilBerandaPeran(peran));
}

// [AI] prompt: "Buat halaman /masuk dan Server Action masuk yang memeriksa email dan password dengan bcrypt, membuat sesi di tabel sesi dengan token acak di cookie HttpOnly berumur 8 jam, serta aksi keluar yang menghapus sesi dan cookie."
//   Tugas 8 · Willy
// Dipanggil tombol "Keluar" di layout admin dan dapur.
export async function keluar(): Promise<void> {
  await hapusSesiSaatIni();
  redirect('/masuk');
}
