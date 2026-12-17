// [AI] prompt: "Hubungkan aplikasi ke basis data PostgreSQL hasil Tugas 6 memakai Drizzle ORM dan driver pg, lalu buat skema Drizzle dengan drizzle-kit pull dan bagi per modul sesuai pemilik tabelnya."
// Satu pintu masuk untuk seluruh 13 tabel. Import tabel dari sini: `import { kue } from '@/lib/db/skema'`.
export * from './akun-laporan';
export * from './inventori-pembelian';
export * from './katalog-pesanan';
export * from './pembayaran-produksi';
