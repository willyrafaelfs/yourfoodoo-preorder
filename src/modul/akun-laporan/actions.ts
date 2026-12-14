'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { ambilPenggunaSementara } from '@/lib/auth';
import { db } from '@/lib/db';
import { terjemahkanGalatDb } from '@/lib/db/galat';
import { pengeluaranOperasional } from '@/lib/db/skema';
import type { HasilAksi } from '@/lib/util/hasil-aksi';
import { skemaPengeluaran } from './validasi';

// [AI] prompt: "Buat halaman /admin/pengeluaran/baru berisi form catat pengeluaran dengan validasi di browser, serta Server Action tambahPengeluaran yang menyimpan data ke basis data."
// Pesan khusus bila basis data menolak data (nama constraint dari db/sql/01_akun_laporan.sql).
// Seharusnya sudah tertahan Zod, tetapi basis data tetap menjadi pengaman terakhir.
const PESAN_CONSTRAINT = {
  ck_pengeluaran_kategori: 'Kategori hanya boleh utilitas atau transportasi.',
  ck_pengeluaran_nominal: 'Nominal harus lebih dari Rp0.',
  fk_pengeluaran_dicatat_oleh: 'Akun pencatat tidak ditemukan di basis data.',
};

// [AI] prompt: "Buat halaman /admin/pengeluaran/baru berisi form catat pengeluaran dengan validasi di browser, serta Server Action tambahPengeluaran yang menyimpan data ke basis data."
// Isian mentah dari form. Dikembalikan ke form bila gagal, agar admin tidak perlu mengetik ulang.
function ambilIsianForm(formData: FormData): Record<string, string> {
  return {
    tanggal: String(formData.get('tanggal') ?? ''),
    kategori: String(formData.get('kategori') ?? ''),
    deskripsi: String(formData.get('deskripsi') ?? ''),
    nominal: String(formData.get('nominal') ?? ''),
  };
}

// [AI] prompt: "Buat halaman /admin/pengeluaran/baru berisi form catat pengeluaran dengan validasi di browser, serta Server Action tambahPengeluaran yang menyimpan data ke basis data."
// Alur: validasi ulang di server → INSERT → kembali ke daftar pada bulan data baru.
export async function tambahPengeluaran(_stateSebelum: HasilAksi, formData: FormData): Promise<HasilAksi> {
  const nilai = ambilIsianForm(formData);

  // Validasi browser bisa dilewati (misalnya lewat DevTools), jadi server memeriksa ulang dengan skema yang sama.
  const hasil = skemaPengeluaran.safeParse(nilai);
  if (!hasil.success) {
    return {
      berhasil: false,
      pesan: 'Periksa kembali isian yang ditandai.',
      galat: z.flattenError(hasil.error).fieldErrors,
      nilai,
    };
  }

  try {
    // SEMENTARA sampai login Tugas 8: pencatat = admin aktif pertama.
    const admin = await ambilPenggunaSementara('admin');

    // Setara SQL: INSERT INTO pengeluaran_operasional (tanggal, kategori, deskripsi, nominal, dicatat_oleh)
    //             VALUES ($1, $2, $3, $4, $5);   -- id_pengeluaran dan created_at diisi basis data
    await db.insert(pengeluaranOperasional).values({
      tanggal: hasil.data.tanggal,
      kategori: hasil.data.kategori,
      deskripsi: hasil.data.deskripsi,
      nominal: String(hasil.data.nominal), // kolom NUMERIC dikirim sebagai string
      dicatatOleh: admin.idPengguna,
    });
  } catch (e) {
    return { berhasil: false, pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT), nilai };
  }

  // Di luar try/catch karena redirect() bekerja dengan melempar error khusus.
  // ?bulan= diisi bulan dari tanggal pengeluaran, agar data baru langsung terlihat di daftar.
  revalidatePath('/admin/pengeluaran');
  redirect(`/admin/pengeluaran?pesan=ditambah&bulan=${hasil.data.tanggal.slice(0, 7)}`);
}
