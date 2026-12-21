import 'server-only';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './skema';

// [AI] prompt: "Hubungkan aplikasi ke basis data PostgreSQL hasil Tugas 6 memakai Drizzle ORM dan driver pg, lalu buat skema Drizzle dengan drizzle-kit pull dan bagi per modul sesuai pemilik tabelnya."
// Pool disimpan di globalThis karena hot reload `next dev` menjalankan ulang file ini;
// tanpa itu setiap simpan file akan membuka pool koneksi baru ke PostgreSQL.
const globalUntukDb = globalThis as unknown as { poolYourfoodoo?: Pool };

// [AI] prompt: "Hubungkan aplikasi ke basis data PostgreSQL hasil Tugas 6 memakai Drizzle ORM dan driver pg, lalu buat skema Drizzle dengan drizzle-kit pull dan bagi per modul sesuai pemilik tabelnya."
function buatPool(): Pool {
  const urlDatabase = process.env.DATABASE_URL;
  if (!urlDatabase) {
    throw new Error(
      'DATABASE_URL belum diisi. Salin .env.example menjadi .env.local lalu isi DATABASE_URL.',
    );
  }
  return new Pool({ connectionString: urlDatabase });
}

const pool = globalUntukDb.poolYourfoodoo ?? buatPool();
if (process.env.NODE_ENV !== 'production') {
  globalUntukDb.poolYourfoodoo = pool;
}

export const db = drizzle(pool, { schema });

// Tipe objek transaksi (`tx`) untuk fungsi integrasi antarmodul, misalnya ubahStokBahan(tx, ...).
export type Transaksi = Parameters<Parameters<typeof db.transaction>[0]>[0];
