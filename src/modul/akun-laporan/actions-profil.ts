'use server';

import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { ambilLanjutAman, wajibPeran } from '@/lib/auth';
import { db } from '@/lib/db';
import { terjemahkanGalatDb } from '@/lib/db/galat';
import { pengguna } from '@/lib/db/skema';
import type { HasilAksi } from '@/lib/util/hasil-aksi';
import { skemaProfil } from './validasi';

// [AI] prompt: "Buat halaman /profil untuk melengkapi nama, nomor WhatsApp, alamat, dan patokan pelanggan dengan validasi server, fungsi wajibPelangganLengkap sesuai kontrak, serta perluas proxy dan layout toko untuk halaman pelanggan."
//   Tugas 9 · Willy
// Alur: cek pelanggan → validasi → UPDATE profil milik sendiri → kembali ke halaman tujuan (misalnya /checkout).
export async function simpanProfil(_stateSebelum: HasilAksi, formData: FormData): Promise<HasilAksi> {
  // Paling atas dan di luar try/catch. Id pengguna diambil dari sesi, bukan dari form, sehingga
  // pelanggan tidak bisa mengubah profil orang lain dengan mengganti isi form.
  const penggunaMasuk = await wajibPeran('pelanggan');

  const isian = {
    nama: String(formData.get('nama') ?? ''),
    noHp: String(formData.get('noHp') ?? ''),
    alamat: String(formData.get('alamat') ?? ''),
    patokanAlamat: String(formData.get('patokanAlamat') ?? ''),
  };
  const lanjut = formData.get('lanjut');

  const hasil = skemaProfil.safeParse(isian);
  if (!hasil.success) {
    return {
      berhasil: false,
      pesan: 'Periksa kembali isian yang ditandai.',
      galat: z.flattenError(hasil.error).fieldErrors,
      nilai: isian,
    };
  }

  try {
    // Setara SQL: UPDATE pengguna SET nama = $1, no_hp = $2, alamat = $3, patokan_alamat = $4
    //             WHERE id_pengguna = $5;
    await db
      .update(pengguna)
      .set({
        nama: hasil.data.nama,
        noHp: hasil.data.noHp,
        alamat: hasil.data.alamat,
        patokanAlamat: hasil.data.patokanAlamat || null, // patokan kosong disimpan NULL, bukan ''
      })
      .where(eq(pengguna.idPengguna, penggunaMasuk.idPengguna));
  } catch (e) {
    return { berhasil: false, pesan: terjemahkanGalatDb(e), nilai: isian };
  }

  // Di luar try/catch karena redirect() melempar error khusus.
  // Datang dari halaman lain (?lanjut=/checkout) → kembali ke sana; dibuka dari menu → tetap di /profil.
  if (typeof lanjut === 'string' && lanjut !== '') redirect(ambilLanjutAman(lanjut));
  redirect('/profil?pesan=diubah');
}
