'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { wajibPeran } from '@/lib/auth';
import { db } from '@/lib/db';
import { GalatAplikasi, terjemahkanGalatDb } from '@/lib/db/galat';
import { pengeluaranOperasional } from '@/lib/db/skema';
import type { HasilAksi } from '@/lib/util/hasil-aksi';
import { skemaPengeluaran, ubahKeIdPengeluaran } from './validasi';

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
// [AI] prompt: "Buat wajibPeran dan wajibPeranApi sesuai kontrak, proxy.ts yang menyaring /admin dan /dapur tanpa cookie sesi, halaman /tidak-berhak, tombol keluar dan nama pengguna di layout, lalu pasang wajibPeran di setiap halaman dan aksi modul Pengeluaran."
//   Tugas 8 · Willy
// Alur: cek peran → validasi ulang di server → INSERT → kembali ke daftar pada bulan data baru.
export async function tambahPengeluaran(_stateSebelum: HasilAksi, formData: FormData): Promise<HasilAksi> {
  // Server Action bisa dipanggil langsung tanpa membuka halamannya, jadi peran dicek lagi di sini.
  const admin = await wajibPeran('admin');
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
    // Setara SQL: INSERT INTO pengeluaran_operasional (tanggal, kategori, deskripsi, nominal, dicatat_oleh)
    //             VALUES ($1, $2, $3, $4, $5);   -- id_pengeluaran dan created_at diisi basis data
    await db.insert(pengeluaranOperasional).values({
      tanggal: hasil.data.tanggal,
      kategori: hasil.data.kategori,
      deskripsi: hasil.data.deskripsi,
      nominal: String(hasil.data.nominal), // kolom NUMERIC dikirim sebagai string
      dicatatOleh: admin.idPengguna, // dari sesi di server, bukan dari form, jadi tidak bisa dipalsukan
    });
  } catch (e) {
    return { berhasil: false, pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT), nilai };
  }

  // Di luar try/catch karena redirect() bekerja dengan melempar error khusus.
  // ?bulan= diisi bulan dari tanggal pengeluaran, agar data baru langsung terlihat di daftar.
  revalidatePath('/admin/pengeluaran');
  redirect(`/admin/pengeluaran?pesan=ditambah&bulan=${hasil.data.tanggal.slice(0, 7)}`);
}

// [AI] prompt: "Buat halaman /admin/pengeluaran/[id]/ubah yang memuat data pengeluaran dari basis data ke form, serta Server Action ubahPengeluaran."
// [AI] prompt: "Buat wajibPeran dan wajibPeranApi sesuai kontrak, proxy.ts yang menyaring /admin dan /dapur tanpa cookie sesi, halaman /tidak-berhak, tombol keluar dan nama pengguna di layout, lalu pasang wajibPeran di setiap halaman dan aksi modul Pengeluaran."
//   Tugas 8 · Willy
// Id diikat lewat ubahPengeluaran.bind(null, id) di halaman ubah, sehingga parameter pertama adalah id
// dan dua parameter berikutnya diisi useActionState seperti biasa.
export async function ubahPengeluaran(
  idPengeluaran: number,
  _stateSebelum: HasilAksi,
  formData: FormData,
): Promise<HasilAksi> {
  await wajibPeran('admin');
  const nilai = ambilIsianForm(formData);

  // Nilai yang diikat dengan bind tetap dikirim lewat browser, jadi diperiksa ulang di sini.
  const id = ubahKeIdPengeluaran(idPengeluaran);
  if (id === null) {
    return { berhasil: false, pesan: 'Data pengeluaran tidak ditemukan.', nilai };
  }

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
    // Setara SQL: UPDATE pengeluaran_operasional
    //             SET tanggal = $1, kategori = $2, deskripsi = $3, nominal = $4
    //             WHERE id_pengeluaran = $5 RETURNING id_pengeluaran;
    // dicatat_oleh sengaja tidak diubah: kolom itu mencatat siapa yang pertama kali mencatat.
    const diubah = await db
      .update(pengeluaranOperasional)
      .set({
        tanggal: hasil.data.tanggal,
        kategori: hasil.data.kategori,
        deskripsi: hasil.data.deskripsi,
        nominal: String(hasil.data.nominal),
      })
      .where(eq(pengeluaranOperasional.idPengeluaran, id))
      .returning({ idPengeluaran: pengeluaranOperasional.idPengeluaran });

    // Nol baris berubah berarti data sudah dihapus orang lain sejak form dibuka.
    if (diubah.length === 0) {
      throw new GalatAplikasi('PENGELUARAN_TIDAK_DITEMUKAN', 'Data pengeluaran tidak ditemukan.');
    }
  } catch (e) {
    return { berhasil: false, pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT), nilai };
  }

  revalidatePath('/admin/pengeluaran');
  redirect(`/admin/pengeluaran?pesan=diubah&bulan=${hasil.data.tanggal.slice(0, 7)}`);
}

// [AI] prompt: "Tambahkan aksi hapus pengeluaran operasional dengan dialog konfirmasi yang memperbarui daftar dan total setelah berhasil."
// [AI] prompt: "Buat wajibPeran dan wajibPeranApi sesuai kontrak, proxy.ts yang menyaring /admin dan /dapur tanpa cookie sesi, halaman /tidak-berhak, tombol keluar dan nama pengguna di layout, lalu pasang wajibPeran di setiap halaman dan aksi modul Pengeluaran."
//   Tugas 8 · Willy
// Dipanggil TombolHapus sesudah admin menekan "Hapus" di dialog konfirmasi. Tidak redirect:
// hasilnya ditampilkan sebagai toast, sedangkan revalidatePath membuat daftar dan total dimuat ulang.
// Tidak ada tabel lain yang merujuk pengeluaran_operasional, jadi baris bisa langsung dihapus.
export async function hapusPengeluaran(idPengeluaran: number): Promise<HasilAksi> {
  await wajibPeran('admin');

  // Id terikat lewat bind dan bisa diubah di browser, jadi diperiksa ulang.
  const id = ubahKeIdPengeluaran(idPengeluaran);
  if (id === null) {
    return { berhasil: false, pesan: 'Data pengeluaran tidak ditemukan.' };
  }

  try {
    // Setara SQL: DELETE FROM pengeluaran_operasional WHERE id_pengeluaran = $1 RETURNING id_pengeluaran;
    const dihapus = await db
      .delete(pengeluaranOperasional)
      .where(eq(pengeluaranOperasional.idPengeluaran, id))
      .returning({ idPengeluaran: pengeluaranOperasional.idPengeluaran });

    // Nol baris berarti data sudah dihapus lebih dulu (misalnya dari tab lain).
    // Daftar tetap dimuat ulang supaya baris yang sudah tidak ada itu hilang dari tabel.
    if (dihapus.length === 0) {
      revalidatePath('/admin/pengeluaran');
      return { berhasil: false, pesan: 'Data pengeluaran tidak ditemukan. Mungkin sudah dihapus.' };
    }
  } catch (e) {
    return { berhasil: false, pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT) };
  }

  revalidatePath('/admin/pengeluaran');
  return { berhasil: true, pesan: 'Pengeluaran berhasil dihapus.' };
}
