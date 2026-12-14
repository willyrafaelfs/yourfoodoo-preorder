import { config } from 'dotenv';
import { defineConfig } from 'drizzle-kit';

// [AI] prompt: "Hubungkan aplikasi ke basis data PostgreSQL hasil Tugas 6 memakai Drizzle ORM dan driver pg, lalu buat skema Drizzle dengan drizzle-kit pull dan bagi per modul sesuai pemilik tabelnya."
// drizzle-kit tidak membaca .env.local sendiri (berbeda dengan Next.js), jadi dimuat manual.
config({ path: '.env.local' });

// Basis data hasil Tugas 6 adalah sumber kebenaran: hanya `drizzle-kit pull` yang boleh dipakai.
// Jangan menjalankan `push`, `generate`, atau `migrate`.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/lib/db/skema/index.ts',
  out: './db/migrasi',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
