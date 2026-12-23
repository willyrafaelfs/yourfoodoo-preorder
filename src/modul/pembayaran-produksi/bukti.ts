// [AI] prompt: "Tambahkan kolom bukti di tabel pembayaran lewat skrip db/sql/09_bukti_transfer.sql yang aman dijalankan ulang, lalu buat bukti.ts untuk menyimpan, membaca, dan menghapus berkas bukti serta Route Handler /api/bukti/[kunci] yang hanya bisa dibuka admin dan pelanggan pemilik pesanan."
//   Revisi dosen · Willy
// Berkas bukti transfer: simpan, baca, dan hapus. Disimpan di luar folder public/, jadi hanya bisa dibuka lewat
// /api/bukti/[kunci] yang memeriksa siapa peminta.
import 'server-only';

import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { GalatAplikasi } from '@/lib/db/galat';
import { catatGalat } from '@/lib/log';
import { deteksiTipeGambar } from '@/modul/katalog-pesanan/foto';

// [AI] prompt: "Tambahkan kolom bukti di tabel pembayaran lewat skrip db/sql/09_bukti_transfer.sql yang aman dijalankan ulang, lalu buat bukti.ts untuk menyimpan, membaca, dan menghapus berkas bukti serta Route Handler /api/bukti/[kunci] yang hanya bisa dibuka admin dan pelanggan pemilik pesanan."
//   Revisi dosen · Willy
const FOLDER_BUKTI = path.join(process.cwd(), 'storage', 'unggahan', 'bukti');
const BATAS_UKURAN_BUKTI = 3 * 1024 * 1024; // 3 MB

// [AI] prompt: "Tambahkan kolom bukti di tabel pembayaran lewat skrip db/sql/09_bukti_transfer.sql yang aman dijalankan ulang, lalu buat bukti.ts untuk menyimpan, membaca, dan menghapus berkas bukti serta Route Handler /api/bukti/[kunci] yang hanya bisa dibuka admin dan pelanggan pemilik pesanan."
//   Revisi dosen · Willy
// Hanya nama UUID + ekstensi gambar. Nama seperti "../.env.local" ditolak (path traversal).
export const POLA_KUNCI_BUKTI = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

// [AI] prompt: "Tambahkan kolom bukti di tabel pembayaran lewat skrip db/sql/09_bukti_transfer.sql yang aman dijalankan ulang, lalu buat bukti.ts untuk menyimpan, membaca, dan menghapus berkas bukti serta Route Handler /api/bukti/[kunci] yang hanya bisa dibuka admin dan pelanggan pemilik pesanan."
//   Revisi dosen · Willy
// Mengembalikan nama berkas untuk disimpan di kolom pembayaran.bukti.
// Nama dan ekstensi dari pengunggah tidak dipakai: jenisnya ditentukan dari isi berkas.
export async function simpanBukti(berkas: File): Promise<string> {
  if (berkas.size === 0) throw new GalatAplikasi('BERKAS_BUKTI', 'Pilih gambar bukti transfer.');
  if (berkas.size > BATAS_UKURAN_BUKTI) {
    throw new GalatAplikasi('BERKAS_BUKTI', 'Ukuran gambar paling besar 3 MB.');
  }

  const isi = Buffer.from(await berkas.arrayBuffer());
  const tipe = deteksiTipeGambar(isi);
  if (!tipe) throw new GalatAplikasi('BERKAS_BUKTI', 'Berkas bukan gambar JPG, PNG, atau WEBP.');

  const kunci = `${randomUUID()}${tipe.ekstensi}`;
  await mkdir(FOLDER_BUKTI, { recursive: true });
  await writeFile(path.join(FOLDER_BUKTI, kunci), isi);
  return kunci;
}

// [AI] prompt: "Tambahkan kolom bukti di tabel pembayaran lewat skrip db/sql/09_bukti_transfer.sql yang aman dijalankan ulang, lalu buat bukti.ts untuk menyimpan, membaca, dan menghapus berkas bukti serta Route Handler /api/bukti/[kunci] yang hanya bisa dibuka admin dan pelanggan pemilik pesanan."
//   Revisi dosen · Willy
// null bila namanya tidak sah, berkasnya tidak ada, atau isinya bukan gambar.
export async function bacaBukti(kunci: string): Promise<{ isi: Buffer; mime: string } | null> {
  if (!POLA_KUNCI_BUKTI.test(kunci)) return null;
  try {
    const isi = await readFile(path.join(FOLDER_BUKTI, kunci));
    const tipe = deteksiTipeGambar(isi);
    return tipe ? { isi, mime: tipe.mime } : null;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw e;
  }
}

// [AI] prompt: "Tambahkan kolom bukti di tabel pembayaran lewat skrip db/sql/09_bukti_transfer.sql yang aman dijalankan ulang, lalu buat bukti.ts untuk menyimpan, membaca, dan menghapus berkas bukti serta Route Handler /api/bukti/[kunci] yang hanya bisa dibuka admin dan pelanggan pemilik pesanan."
//   Revisi dosen · Willy
// Gagal menghapus tidak membatalkan aksi pemanggil; cukup dicatat di log server.
export async function hapusBukti(kunci: string | null): Promise<void> {
  if (!kunci || !POLA_KUNCI_BUKTI.test(kunci)) return;
  try {
    await unlink(path.join(FOLDER_BUKTI, kunci));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') catatGalat('hapus bukti', e);
  }
}
