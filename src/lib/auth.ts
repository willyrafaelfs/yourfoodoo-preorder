// SEMENTARA untuk Tugas 7. Diganti Auth.js (auth(), wajibPeran()) oleh pemilik modul Akun pada Tugas 8.
import { and, asc, eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { GalatAplikasi } from '@/lib/db/galat';
import { pengguna } from '@/lib/db/skema';

// [AI] prompt: "Buat utilitas bersama untuk format rupiah, format angka, tanggal WIB, hasil Server Action, penerjemah galat PostgreSQL, dan pengguna sementara sebelum fitur login dibuat di Tugas 8."
export type PeranStaf = 'admin' | 'staf_dapur';

// [AI] prompt: "Buat utilitas bersama untuk format rupiah, format angka, tanggal WIB, hasil Server Action, penerjemah galat PostgreSQL, dan pengguna sementara sebelum fitur login dibuat di Tugas 8."
export type PenggunaSementara = {
  idPengguna: number;
  nama: string;
  peran: PeranStaf;
};

// [AI] prompt: "Buat utilitas bersama untuk format rupiah, format angka, tanggal WIB, hasil Server Action, penerjemah galat PostgreSQL, dan pengguna sementara sebelum fitur login dibuat di Tugas 8."
// SEMENTARA untuk Tugas 7. Diganti Auth.js (auth(), wajibPeran()) oleh pemilik modul Akun pada Tugas 8.
// Selama login belum ada, kolom seperti `dicatat_oleh` diisi dengan pengguna aktif pertama
// (urut id_pengguna) yang berperan sesuai.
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
