'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import bcrypt from 'bcryptjs';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import { wajibPeran } from '@/lib/auth';
import { db, type Transaksi } from '@/lib/db';
import { ambilGalatPg, GalatAplikasi, terjemahkanGalatDb } from '@/lib/db/galat';
import { pengguna, sesi } from '@/lib/db/skema';
import type { HasilAksi } from '@/lib/util/hasil-aksi';
import {
  NILAI_PERAN_STAF,
  skemaTambahStaf,
  skemaUbahStaf,
  ubahKeIdPengeluaran as ubahKeId, // aturannya sama untuk semua id: bilangan bulat 1 sampai batas INTEGER
} from './validasi';

// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
// Biaya 12 = 2^12 putaran. Sengaja lambat (sekitar seperempat detik) agar menebak password dari hash yang bocor
// menjadi sangat mahal, tetapi masih wajar untuk satu kali login.
const BIAYA_BCRYPT = 12;

// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
const PESAN_STAF_TIDAK_ADA = 'Akun staf tidak ditemukan.';

// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
// Isian mentah dari form.
function ambilIsianForm(formData: FormData) {
  return {
    nama: String(formData.get('nama') ?? ''),
    email: String(formData.get('email') ?? ''),
    peran: String(formData.get('peran') ?? ''),
    password: String(formData.get('password') ?? ''),
    konfirmasiPassword: String(formData.get('konfirmasiPassword') ?? ''),
    statusAktif: String(formData.get('statusAktif') ?? 'false'),
  };
}

// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
// Isian yang dikembalikan ke form bila gagal. Password sengaja tidak ikut: tidak pernah dikirim balik ke browser.
function ambilNilaiKembali(isian: ReturnType<typeof ambilIsianForm>): Record<string, string> {
  return { nama: isian.nama, email: isian.email, peran: isian.peran, statusAktif: isian.statusAktif };
}

// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
// Email kembar ditampilkan tepat di bawah kolom Email; galat lain menjadi pesan umum di atas form.
// Dicek lewat constraint, bukan SELECT lebih dulu, karena dua admin bisa menyimpan email sama bersamaan.
function susunGalatSimpan(e: unknown, nilai: Record<string, string>): HasilAksi {
  if (ambilGalatPg(e)?.constraint === 'uq_pengguna_email') {
    return {
      berhasil: false,
      pesan: 'Periksa kembali isian yang ditandai.',
      galat: { email: ['Email sudah dipakai akun lain.'] },
      nilai,
    };
  }
  return { berhasil: false, pesan: terjemahkanGalatDb(e), nilai };
}

// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
// Setara SQL: SELECT id_pengguna FROM pengguna
//             WHERE peran = 'admin' AND status_aktif = true ORDER BY id_pengguna FOR UPDATE;
// Barisnya dikunci sampai transaksi selesai. Tanpa kunci, dua admin yang saling menurunkan peran pada saat
// bersamaan sama-sama melihat "masih ada admin lain", lalu toko tidak punya admin sama sekali.
async function cekAdminAktifTerakhir(tx: Transaksi, idPengguna: number): Promise<boolean> {
  const adminAktif = await tx
    .select({ idPengguna: pengguna.idPengguna })
    .from(pengguna)
    .where(and(eq(pengguna.peran, 'admin'), eq(pengguna.statusAktif, true)))
    .orderBy(asc(pengguna.idPengguna))
    .for('update');
  return adminAktif.length === 1 && adminAktif[0].idPengguna === idPengguna;
}

// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
// Alur: cek peran → validasi → hash password → INSERT → kembali ke daftar.
export async function tambahStaf(_stateSebelum: HasilAksi, formData: FormData): Promise<HasilAksi> {
  await wajibPeran('admin');

  const isian = ambilIsianForm(formData);
  const nilai = ambilNilaiKembali(isian);

  const hasil = skemaTambahStaf.safeParse(isian);
  if (!hasil.success) {
    return {
      berhasil: false,
      pesan: 'Periksa kembali isian yang ditandai.',
      galat: z.flattenError(hasil.error).fieldErrors,
      nilai,
    };
  }

  try {
    // Yang disimpan hanya hash. bcrypt menambahkan salt acak, jadi dua akun dengan password sama punya hash berbeda.
    const passwordHash = await bcrypt.hash(hasil.data.password, BIAYA_BCRYPT);

    // Setara SQL: INSERT INTO pengguna (nama, email, peran, password_hash, status_aktif)
    //             VALUES ($1, $2, $3, $4, $5);
    await db.insert(pengguna).values({
      nama: hasil.data.nama,
      email: hasil.data.email,
      peran: hasil.data.peran,
      passwordHash,
      statusAktif: hasil.data.statusAktif,
    });
  } catch (e) {
    return susunGalatSimpan(e, nilai);
  }

  revalidatePath('/admin/staf');
  redirect('/admin/staf?pesan=ditambah');
}

// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
// Id diikat lewat ubahStaf.bind(null, id) di halaman ubah. Perubahan akun dan penghapusan sesi ada dalam satu
// transaksi: keduanya berhasil, atau keduanya batal.
// [AI] prompt: "Izinkan admin dan staf dapur masuk dengan Google bila emailnya sudah terdaftar di tabel pengguna, arahkan sesuai perannya, tolak akun Google lain yang mencoba memakai akun yang sudah terhubung, lepaskan hubungan Google saat email staf diganti, lalu ganti email admin dan satu staf dapur di data awal dengan Gmail uji yang saya berikan."
//   Revisi dosen · Willy
// Email baru berarti pemilik akun Google yang lama tidak boleh masuk lagi: google_id dikosongkan dan semua
// sesinya dihapus. Akun Google pada email baru terhubung saat pertama kali dipakai masuk.
export async function ubahStaf(
  idPengguna: number,
  _stateSebelum: HasilAksi,
  formData: FormData,
): Promise<HasilAksi> {
  const admin = await wajibPeran('admin');

  const isian = ambilIsianForm(formData);
  const nilai = ambilNilaiKembali(isian);

  // Nilai yang diikat dengan bind tetap dikirim lewat browser, jadi diperiksa ulang di sini.
  const id = ubahKeId(idPengguna);
  if (id === null) return { berhasil: false, pesan: PESAN_STAF_TIDAK_ADA, nilai };

  const hasil = skemaUbahStaf.safeParse(isian);
  if (!hasil.success) {
    return {
      berhasil: false,
      pesan: 'Periksa kembali isian yang ditandai.',
      galat: z.flattenError(hasil.error).fieldErrors,
      nilai,
    };
  }
  const { nama, email, peran, password, statusAktif } = hasil.data;

  try {
    // Password kosong berarti tidak diganti. Di-hash sebelum transaksi agar kunci baris tidak tertahan lama.
    const passwordHashBaru = password === '' ? null : await bcrypt.hash(password, BIAYA_BCRYPT);

    await db.transaction(async (tx) => {
      const adminAktifTerakhir = await cekAdminAktifTerakhir(tx, id);

      // Setara SQL: SELECT email, peran, status_aktif FROM pengguna
      //             WHERE id_pengguna = $1 AND peran IN ('admin', 'staf_dapur') FOR UPDATE;
      const [lama] = await tx
        .select({ email: pengguna.email, peran: pengguna.peran, statusAktif: pengguna.statusAktif })
        .from(pengguna)
        .where(and(eq(pengguna.idPengguna, id), inArray(pengguna.peran, [...NILAI_PERAN_STAF])))
        .for('update');
      if (!lama) throw new GalatAplikasi('STAF_TIDAK_DITEMUKAN', PESAN_STAF_TIDAK_ADA);

      if (id === admin.idPengguna && !statusAktif) {
        throw new GalatAplikasi('AKUN_SENDIRI', 'Anda tidak bisa menonaktifkan akun Anda sendiri.');
      }
      if (adminAktifTerakhir && (peran !== 'admin' || !statusAktif)) {
        throw new GalatAplikasi(
          'ADMIN_TERAKHIR',
          'Akun ini admin aktif terakhir. Tambahkan admin lain dulu sebelum menonaktifkan atau mengubah perannya.',
        );
      }

      // [AI] prompt: "Izinkan admin dan staf dapur masuk dengan Google bila emailnya sudah terdaftar di tabel pengguna, arahkan sesuai perannya, tolak akun Google lain yang mencoba memakai akun yang sudah terhubung, lepaskan hubungan Google saat email staf diganti, lalu ganti email admin dan satu staf dapur di data awal dengan Gmail uji yang saya berikan."
      //   Revisi dosen · Willy
      // Email dari form sudah huruf kecil (skema Zod), sama seperti yang tersimpan.
      const emailBerubah = email !== lama.email;

      // Setara SQL: UPDATE pengguna SET nama = $1, email = $2, peran = $3, status_aktif = $4
      //             [, password_hash = $5] [, google_id = NULL] WHERE id_pengguna = $6;
      await tx
        .update(pengguna)
        .set({
          nama,
          email,
          peran,
          statusAktif,
          ...(passwordHashBaru && { passwordHash: passwordHashBaru }),
          ...(emailBerubah && { googleId: null }),
        })
        .where(eq(pengguna.idPengguna, id));

      // Keuntungan session di server: cukup hapus barisnya, dan akun itu langsung keluar dari semua perangkat.
      // Dengan JWT tanpa tabel, token lama tetap berlaku sampai kedaluwarsa.
      // Setara SQL: DELETE FROM sesi WHERE id_pengguna = $1;
      if (emailBerubah || passwordHashBaru || peran !== lama.peran || statusAktif !== lama.statusAktif) {
        await tx.delete(sesi).where(eq(sesi.idPengguna, id));
      }
    });
  } catch (e) {
    return susunGalatSimpan(e, nilai);
  }

  revalidatePath('/admin/staf');
  redirect('/admin/staf?pesan=diubah');
}

// [AI] prompt: "Tambahkan aksi hapus dan aktifkan/nonaktifkan akun staf yang menolak menghapus atau menonaktifkan akun sendiri dan admin aktif terakhir, serta mengeluarkan akun yang dinonaktifkan dengan menghapus sesinya."
//   Tugas 8 · Willy
// Dipanggil tombol Nonaktifkan/Aktifkan di tabel. Status tujuan dikirim jelas (true/false), bukan "dibalik", agar
// dua admin yang menekan tombol bersamaan tidak saling membatalkan.
export async function ubahStatusStaf(idPengguna: number, statusAktifBaru: boolean): Promise<HasilAksi> {
  const admin = await wajibPeran('admin');

  // Nilai yang diikat dengan bind tetap dikirim lewat browser, jadi diperiksa ulang di sini.
  const id = ubahKeId(idPengguna);
  if (id === null || typeof statusAktifBaru !== 'boolean') {
    return { berhasil: false, pesan: PESAN_STAF_TIDAK_ADA };
  }
  if (id === admin.idPengguna && !statusAktifBaru) {
    return { berhasil: false, pesan: 'Anda tidak bisa menonaktifkan akun Anda sendiri.' };
  }

  try {
    await db.transaction(async (tx) => {
      if ((await cekAdminAktifTerakhir(tx, id)) && !statusAktifBaru) {
        throw new GalatAplikasi('ADMIN_TERAKHIR', 'Admin aktif terakhir tidak bisa dinonaktifkan.');
      }

      // Setara SQL: UPDATE pengguna SET status_aktif = $1
      //             WHERE id_pengguna = $2 AND peran IN ('admin', 'staf_dapur') RETURNING id_pengguna;
      const diubah = await tx
        .update(pengguna)
        .set({ statusAktif: statusAktifBaru })
        .where(and(eq(pengguna.idPengguna, id), inArray(pengguna.peran, [...NILAI_PERAN_STAF])))
        .returning({ idPengguna: pengguna.idPengguna });
      if (diubah.length === 0) throw new GalatAplikasi('STAF_TIDAK_DITEMUKAN', PESAN_STAF_TIDAK_ADA);

      // Keuntungan session di server: hapus barisnya, dan akun itu keluar dari semua perangkat saat itu juga.
      // Setara SQL: DELETE FROM sesi WHERE id_pengguna = $1;
      if (!statusAktifBaru) await tx.delete(sesi).where(eq(sesi.idPengguna, id));
    });
  } catch (e) {
    return { berhasil: false, pesan: terjemahkanGalatDb(e) };
  }

  revalidatePath('/admin/staf');
  return {
    berhasil: true,
    pesan: statusAktifBaru ? 'Akun diaktifkan.' : 'Akun dinonaktifkan dan dikeluarkan dari semua perangkat.',
  };
}

// [AI] prompt: "Tambahkan aksi hapus dan aktifkan/nonaktifkan akun staf yang menolak menghapus atau menonaktifkan akun sendiri dan admin aktif terakhir, serta mengeluarkan akun yang dinonaktifkan dengan menghapus sesinya."
//   Tugas 8 · Willy
// Dipanggil TombolHapus sesudah konfirmasi. Sesi akun ikut terhapus lewat ON DELETE CASCADE (fk_sesi_pengguna).
export async function hapusStaf(idPengguna: number): Promise<HasilAksi> {
  const admin = await wajibPeran('admin');

  const id = ubahKeId(idPengguna);
  if (id === null) return { berhasil: false, pesan: PESAN_STAF_TIDAK_ADA };
  if (id === admin.idPengguna) {
    return { berhasil: false, pesan: 'Anda tidak bisa menghapus akun Anda sendiri.' };
  }

  try {
    await db.transaction(async (tx) => {
      if (await cekAdminAktifTerakhir(tx, id)) {
        throw new GalatAplikasi('ADMIN_TERAKHIR', 'Admin aktif terakhir tidak bisa dihapus.');
      }

      // Setara SQL: DELETE FROM pengguna
      //             WHERE id_pengguna = $1 AND peran IN ('admin', 'staf_dapur') RETURNING id_pengguna;
      const dihapus = await tx
        .delete(pengguna)
        .where(and(eq(pengguna.idPengguna, id), inArray(pengguna.peran, [...NILAI_PERAN_STAF])))
        .returning({ idPengguna: pengguna.idPengguna });
      if (dihapus.length === 0) throw new GalatAplikasi('STAF_TIDAK_DITEMUKAN', PESAN_STAF_TIDAK_ADA);
    });
  } catch (e) {
    // FK dari pengeluaran, pembelian, pembayaran, atau riwayat stok menolak penghapusan, agar catatan lama
    // tetap punya nama pencatat.
    if (ambilGalatPg(e)?.kode === '23503') {
      return {
        berhasil: false,
        pesan: 'Akun ini sudah dipakai sebagai pencatat sehingga tidak bisa dihapus. Gunakan tombol Nonaktifkan.',
      };
    }
    return { berhasil: false, pesan: terjemahkanGalatDb(e) };
  }

  revalidatePath('/admin/staf');
  return { berhasil: true, pesan: 'Akun berhasil dihapus.' };
}
