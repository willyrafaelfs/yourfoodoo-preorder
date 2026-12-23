import 'server-only';

import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { GalatAplikasi } from '@/lib/db/galat';
import { ambilEkstensi, MIME_PER_EKSTENSI, periksaBerkasFoto } from './validasi';

// [AI] prompt: "Tambahkan unggah foto pada form kue dengan whitelist ekstensi, pengecekan MIME dari isi berkas, batas 2 MB, dan nama acak, simpan path serta metadata di tabel kue, lalu buat Route Handler /api/foto/[kunci] untuk menampilkannya dengan aman."
//   Tugas 8 · Jiyad
const FOLDER_FOTO_KUE = path.join(process.cwd(), 'storage', 'unggahan', 'kue');

// [AI] prompt: "Tambahkan unggah foto pada form kue dengan whitelist ekstensi, pengecekan MIME dari isi berkas, batas 2 MB, dan nama acak, simpan path serta metadata di tabel kue, lalu buat Route Handler /api/foto/[kunci] untuk menampilkannya dengan aman."
//   Tugas 8 · Jiyad
// Hanya menerima nama UUID huruf kecil + ekstensi yang diizinkan untuk mencegah path traversal.
export const POLA_KUNCI_FOTO =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

// [AI] prompt: "Tambahkan unggah foto pada form kue dengan whitelist ekstensi, pengecekan MIME dari isi berkas, batas 2 MB, dan nama acak, simpan path serta metadata di tabel kue, lalu buat Route Handler /api/foto/[kunci] untuk menampilkannya dengan aman."
//   Tugas 8 · Jiyad
export type MetadataFotoKue = {
  foto: string;
  fotoTipe: string;
  fotoUkuran: number;
  fotoDiunggahPada: Date;
};

// [AI] prompt: "Tambahkan unggah foto pada form kue dengan whitelist ekstensi, pengecekan MIME dari isi berkas, batas 2 MB, dan nama acak, simpan path serta metadata di tabel kue, lalu buat Route Handler /api/foto/[kunci] untuk menampilkannya dengan aman."
//   Tugas 8 · Jiyad
// Memeriksa magic bytes dari isi berkas agar berkas bukan gambar yang diganti ekstensinya tetap ditolak.
// [AI] prompt: "Tambahkan kolom bukti di tabel pembayaran lewat skrip db/sql/09_bukti_transfer.sql yang aman dijalankan ulang, lalu buat bukti.ts untuk menyimpan, membaca, dan menghapus berkas bukti serta Route Handler /api/bukti/[kunci] yang hanya bisa dibuka admin dan pelanggan pemilik pesanan."
//   Revisi dosen · Willy
// Diekspor agar unggah bukti transfer memakai pemeriksaan isi berkas yang sama.
export function deteksiTipeGambar(
  buffer: Buffer,
): { mime: string; ekstensi: '.jpg' | '.png' | '.webp' } | null {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { mime: 'image/jpeg', ekstensi: '.jpg' };
  }

  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: 'image/png', ekstensi: '.png' };
  }

  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mime: 'image/webp', ekstensi: '.webp' };
  }

  return null;
}

// [AI] prompt: "Tambahkan unggah foto pada form kue dengan whitelist ekstensi, pengecekan MIME dari isi berkas, batas 2 MB, dan nama acak, simpan path serta metadata di tabel kue, lalu buat Route Handler /api/foto/[kunci] untuk menampilkannya dengan aman."
//   Tugas 8 · Jiyad
function ambilPathAman(kunci: string): string | null {
  if (!POLA_KUNCI_FOTO.test(kunci)) return null;
  const folderUtama = path.resolve(FOLDER_FOTO_KUE);
  const pathTujuan = path.resolve(folderUtama, kunci);
  if (!pathTujuan.startsWith(`${folderUtama}${path.sep}`)) return null;
  return pathTujuan;
}

// [AI] prompt: "Tambahkan unggah foto pada form kue dengan whitelist ekstensi, pengecekan MIME dari isi berkas, batas 2 MB, dan nama acak, simpan path serta metadata di tabel kue, lalu buat Route Handler /api/foto/[kunci] untuk menampilkannya dengan aman."
//   Tugas 8 · Jiyad
export function ambilUrlFotoKue(kunci: string | null): string | null {
  if (!kunci || !POLA_KUNCI_FOTO.test(kunci)) return null;
  return `/api/foto/${kunci}`;
}

// [AI] prompt: "Tambahkan unggah foto pada form kue dengan whitelist ekstensi, pengecekan MIME dari isi berkas, batas 2 MB, dan nama acak, simpan path serta metadata di tabel kue, lalu buat Route Handler /api/foto/[kunci] untuk menampilkannya dengan aman."
//   Tugas 8 · Jiyad
export async function simpanFotoKue(file: File): Promise<MetadataFotoKue> {
  const galatBerkas = periksaBerkasFoto(file);
  if (galatBerkas) throw new GalatAplikasi('BERKAS_FOTO', galatBerkas);

  const buffer = Buffer.from(await file.arrayBuffer());
  const tipeTerdeteksi = deteksiTipeGambar(buffer);
  if (!tipeTerdeteksi || tipeTerdeteksi.mime !== MIME_PER_EKSTENSI[ambilEkstensi(file.name)]) {
    throw new GalatAplikasi(
      'TIPE_FOTO',
      'Berkas bukan gambar JPG, PNG, atau WEBP.',
    );
  }

  const namaBerkas = `${randomUUID()}${tipeTerdeteksi.ekstensi}`;
  const pathTujuan = ambilPathAman(namaBerkas);
  if (!pathTujuan) {
    throw new GalatAplikasi('KUNCI_FOTO', 'Nama berkas foto tidak valid.');
  }

  await mkdir(FOLDER_FOTO_KUE, { recursive: true });
  await writeFile(pathTujuan, buffer);

  return {
    foto: namaBerkas,
    fotoTipe: tipeTerdeteksi.mime,
    fotoUkuran: buffer.length,
    fotoDiunggahPada: new Date(),
  };
}

// [AI] prompt: "Tambahkan unggah foto pada form kue dengan whitelist ekstensi, pengecekan MIME dari isi berkas, batas 2 MB, dan nama acak, simpan path serta metadata di tabel kue, lalu buat Route Handler /api/foto/[kunci] untuk menampilkannya dengan aman."
//   Tugas 8 · Jiyad
export async function hapusBerkasFotoKue(kunci: string | null): Promise<void> {
  if (!kunci) return;
  const pathTujuan = ambilPathAman(kunci);
  if (!pathTujuan) return;

  try {
    await unlink(pathTujuan);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.error('[hapus foto kue]', e);
    }
  }
}

// [AI] prompt: "Tambahkan unggah foto pada form kue dengan whitelist ekstensi, pengecekan MIME dari isi berkas, batas 2 MB, dan nama acak, simpan path serta metadata di tabel kue, lalu buat Route Handler /api/foto/[kunci] untuk menampilkannya dengan aman."
//   Tugas 8 · Jiyad
export async function bacaBerkasFotoKue(kunci: string): Promise<Buffer | null> {
  const pathTujuan = ambilPathAman(kunci);
  if (!pathTujuan) return null;

  try {
    return await readFile(pathTujuan);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') {
      return null;
    }
    throw e;
  }
}
