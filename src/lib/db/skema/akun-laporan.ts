// Modul Akun, Keuangan & Laporan · pemilik tabel: Willy Rafael F. Silalahi (NIM 23083000168)
// Dihasilkan drizzle-kit pull dari basis data Tugas 6, diperiksa ulang oleh pemilik tabel.
// Isi tabel dibuat oleh drizzle-kit pull (bukan AI); jangan ubah nama tabel, kolom, atau constraint.

// [AI] prompt: "Hubungkan aplikasi ke basis data PostgreSQL hasil Tugas 6 memakai Drizzle ORM dan driver pg, lalu buat skema Drizzle dengan drizzle-kit pull dan bagi per modul sesuai pemilik tabelnya."
// [AI] prompt: "Buat skrip db/sql/06_sesi.sql untuk tabel sesi yang menyimpan hash token, tambahkan sesi ke 00_reset.sql dan definisi Drizzle-nya, lalu pasang bcryptjs."
//   Tugas 8 · Willy
// `index` dan `char` ditambahkan untuk tabel sesi.
// Baris import ditulis ulang saat hasil pull dibagi per modul (referensi foreign key lintas file).
import { pgTable, foreignKey, unique, check, index, integer, char, numeric, varchar, text, boolean, timestamp, date } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// [AI] prompt: "Hubungkan aplikasi ke basis data PostgreSQL hasil Tugas 6 memakai Drizzle ORM dan driver pg, lalu buat skema Drizzle dengan drizzle-kit pull dan bagi per modul sesuai pemilik tabelnya."
// Diubah dari hasil pull: `mode: 'string'` dibuang dari kolom timestamp agar TIMESTAMPTZ dibaca sebagai Date.
// [AI] prompt: "Periksa skema Drizzle tabel pengeluaran_operasional dan pengguna terhadap db/sql/01_akun_laporan.sql, lalu buat skema validasi Zod untuk form pengeluaran operasional di src/modul/akun-laporan/validasi.ts."
// Tabel 1 `pengguna`: semua akun (pelanggan, admin, staf_dapur). Sudah dicocokkan dengan db/sql/01_akun_laporan.sql.
// - ck_pengguna_peran : peran hanya 'pelanggan', 'admin', atau 'staf_dapur'.
// - ck_pengguna_login : pelanggan wajib punya google_id (login Google); admin dan staf wajib punya
//   password_hash (login email + password). Jadi menambah akun staf tanpa password akan ditolak basis data.
// - no_hp boleh NULL di tabel, tetapi wajib diisi pelanggan sebelum memesan (dicek aplikasi, Tugas 8).
export const pengguna = pgTable("pengguna", {
	idPengguna: integer("id_pengguna").primaryKey().generatedAlwaysAsIdentity({ name: "pengguna_id_pengguna_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	nama: varchar({ length: 100 }).notNull(),
	email: varchar({ length: 100 }).notNull(),
	noHp: varchar("no_hp", { length: 15 }),
	alamat: text(),
	patokanAlamat: varchar("patokan_alamat", { length: 150 }),
	peran: varchar({ length: 20 }).notNull(),
	googleId: varchar("google_id", { length: 50 }),
	passwordHash: varchar("password_hash", { length: 255 }),
	statusAktif: boolean("status_aktif").default(true).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
	unique("uq_pengguna_email").on(table.email),
	unique("uq_pengguna_google_id").on(table.googleId),
	check("ck_pengguna_peran", sql`(peran)::text = ANY ((ARRAY['pelanggan'::character varying, 'admin'::character varying, 'staf_dapur'::character varying])::text[])`),
	check("ck_pengguna_login", sql`(((peran)::text = 'pelanggan'::text) AND (google_id IS NOT NULL)) OR (((peran)::text <> 'pelanggan'::text) AND (password_hash IS NOT NULL))`),
]);

// [AI] prompt: "Hubungkan aplikasi ke basis data PostgreSQL hasil Tugas 6 memakai Drizzle ORM dan driver pg, lalu buat skema Drizzle dengan drizzle-kit pull dan bagi per modul sesuai pemilik tabelnya."
// Diubah dari hasil pull: `mode: 'string'` dibuang dari kolom timestamp agar TIMESTAMPTZ dibaca sebagai Date.
// [AI] prompt: "Periksa skema Drizzle tabel pengeluaran_operasional dan pengguna terhadap db/sql/01_akun_laporan.sql, lalu buat skema validasi Zod untuk form pengeluaran operasional di src/modul/akun-laporan/validasi.ts."
// Tabel 13 `pengeluaran_operasional`: biaya non-bahan, mengurangi laba bersih bulanan (AB-12, W-18).
// - ck_pengeluaran_kategori : hanya 'utilitas' (gas, listrik, air) atau 'transportasi' (keputusan klien L.3 no. 5).
// - ck_pengeluaran_nominal  : nominal > 0. NUMERIC(12,2) dibaca Drizzle sebagai string, misalnya "205000.00".
// - fk_pengeluaran_dicatat_oleh : merujuk pengguna, ON DELETE RESTRICT (akun pencatat tidak bisa dihapus).
// Tidak ada tabel lain yang merujuk tabel ini, jadi baris pengeluaran selalu bisa dihapus.
export const pengeluaranOperasional = pgTable("pengeluaran_operasional", {
	idPengeluaran: integer("id_pengeluaran").primaryKey().generatedAlwaysAsIdentity({ name: "pengeluaran_operasional_id_pengeluaran_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	tanggal: date().notNull(),
	kategori: varchar({ length: 20 }).notNull(),
	deskripsi: varchar({ length: 255 }).notNull(),
	nominal: numeric({ precision: 12, scale:  2 }).notNull(),
	dicatatOleh: integer("dicatat_oleh").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.dicatatOleh],
			foreignColumns: [pengguna.idPengguna],
			name: "fk_pengeluaran_dicatat_oleh"
		}).onDelete("restrict"),
	check("ck_pengeluaran_kategori", sql`(kategori)::text = ANY ((ARRAY['utilitas'::character varying, 'transportasi'::character varying])::text[])`),
	check("ck_pengeluaran_nominal", sql`nominal > (0)::numeric`),
]);

// [AI] prompt: "Buat skrip db/sql/06_sesi.sql untuk tabel sesi yang menyimpan hash token, tambahkan sesi ke 00_reset.sql dan definisi Drizzle-nya, lalu pasang bcryptjs."
//   Tugas 8 · Willy
// Tabel 14 `sesi`: satu baris per login yang masih berlaku. Ditulis tangan agar cocok dengan db/sql/06_sesi.sql
// (bukan hasil drizzle-kit pull).
// - id_sesi             : hash SHA-256 dari token di cookie, bukan token mentahnya.
// - fk_sesi_pengguna    : ON DELETE CASCADE, sesi ikut terhapus saat akunnya dihapus.
// - ck_sesi_kedaluwarsa : waktu kedaluwarsa harus sesudah waktu dibuat.
export const sesi = pgTable("sesi", {
	idSesi: char("id_sesi", { length: 64 }).primaryKey(),
	idPengguna: integer("id_pengguna").notNull(),
	dibuatPada: timestamp("dibuat_pada", { withTimezone: true }).defaultNow().notNull(),
	kedaluwarsaPada: timestamp("kedaluwarsa_pada", { withTimezone: true }).notNull(),
}, (table) => [
	index("idx_sesi_id_pengguna").on(table.idPengguna),
	foreignKey({
			columns: [table.idPengguna],
			foreignColumns: [pengguna.idPengguna],
			name: "fk_sesi_pengguna"
		}).onDelete("cascade"),
	check("ck_sesi_kedaluwarsa", sql`kedaluwarsa_pada > dibuat_pada`),
]);
