// Modul Pembayaran & Produksi · pemilik tabel: Adelio Raihan Aryasatya (NIM 23083000152)
// Dihasilkan drizzle-kit pull dari basis data Tugas 6, diperiksa ulang oleh pemilik tabel.
// Isi tabel dibuat oleh drizzle-kit pull (bukan AI); jangan ubah nama tabel, kolom, atau constraint.

// [AI] prompt: "Hubungkan aplikasi ke basis data PostgreSQL hasil Tugas 6 memakai Drizzle ORM dan driver pg, lalu buat skema Drizzle dengan drizzle-kit pull dan bagi per modul sesuai pemilik tabelnya."
// Baris import ditulis ulang saat hasil pull dibagi per modul (referensi foreign key lintas file).
import { pgTable, foreignKey, check, integer, numeric, varchar, timestamp, bigint } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { pengguna } from './akun-laporan';
import { bahanBaku, pembelianBahan } from './inventori-pembelian';
import { pesanan } from './katalog-pesanan';

// [AI] prompt: "Hubungkan aplikasi ke basis data PostgreSQL hasil Tugas 6 memakai Drizzle ORM dan driver pg, lalu buat skema Drizzle dengan drizzle-kit pull dan bagi per modul sesuai pemilik tabelnya."
// Diubah dari hasil pull: `mode: 'string'` dibuang dari kolom timestamp agar TIMESTAMPTZ dibaca sebagai Date.
export const pembayaran = pgTable("pembayaran", {
	idPembayaran: integer("id_pembayaran").primaryKey().generatedAlwaysAsIdentity({ name: "pembayaran_id_pembayaran_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	idPesanan: integer("id_pesanan").notNull(),
	jenis: varchar({ length: 10 }).notNull(),
	nominal: numeric({ precision: 12, scale:  2 }).notNull(),
	waktuLapor: timestamp("waktu_lapor", { withTimezone: true }).defaultNow().notNull(),
	statusVerifikasi: varchar("status_verifikasi", { length: 15 }).default('menunggu').notNull(),
	diverifikasiOleh: integer("diverifikasi_oleh"),
	waktuVerifikasi: timestamp("waktu_verifikasi", { withTimezone: true }),
	catatan: varchar({ length: 255 }),
	// [AI] prompt: "Tambahkan kolom bukti di tabel pembayaran lewat skrip db/sql/09_bukti_transfer.sql yang aman dijalankan ulang, lalu buat bukti.ts untuk menyimpan, membaca, dan menghapus berkas bukti serta Route Handler /api/bukti/[kunci] yang hanya bisa dibuka admin dan pelanggan pemilik pesanan."
	//   Revisi dosen · Willy
	// Ditulis tangan mengikuti db/sql/09_bukti_transfer.sql.
	bukti: varchar({ length: 255 }),
}, (table) => [
	foreignKey({
			columns: [table.idPesanan],
			foreignColumns: [pesanan.idPesanan],
			name: "fk_bayar_pesanan"
		}).onDelete("restrict"),
	foreignKey({
			columns: [table.diverifikasiOleh],
			foreignColumns: [pengguna.idPengguna],
			name: "fk_bayar_diverifikasi"
		}).onDelete("restrict"),
	check("ck_bayar_jenis", sql`(jenis)::text = ANY ((ARRAY['dp'::character varying, 'pelunasan'::character varying, 'lunas'::character varying])::text[])`),
	check("ck_bayar_nominal", sql`nominal > (0)::numeric`),
	check("ck_bayar_status", sql`(status_verifikasi)::text = ANY ((ARRAY['menunggu'::character varying, 'diterima'::character varying, 'ditolak'::character varying, 'dikembalikan'::character varying])::text[])`),
	check("ck_bayar_verifikasi", sql`((status_verifikasi)::text = 'menunggu'::text) OR ((diverifikasi_oleh IS NOT NULL) AND (waktu_verifikasi IS NOT NULL))`),
]);

// [AI] prompt: "Hubungkan aplikasi ke basis data PostgreSQL hasil Tugas 6 memakai Drizzle ORM dan driver pg, lalu buat skema Drizzle dengan drizzle-kit pull dan bagi per modul sesuai pemilik tabelnya."
// Diubah dari hasil pull: `mode: 'string'` dibuang dari kolom timestamp agar TIMESTAMPTZ dibaca sebagai Date.
export const riwayatStok = pgTable("riwayat_stok", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	idRiwayat: bigint("id_riwayat", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "riwayat_stok_id_riwayat_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	idBahan: integer("id_bahan").notNull(),
	jenis: varchar({ length: 20 }).notNull(),
	jumlah: numeric({ precision: 12, scale:  3 }).notNull(),
	stokSesudah: numeric("stok_sesudah", { precision: 12, scale:  3 }).notNull(),
	idPesanan: integer("id_pesanan"),
	idPembelian: integer("id_pembelian"),
	dicatatOleh: integer("dicatat_oleh").notNull(),
	keterangan: varchar({ length: 255 }),
	waktu: timestamp({ withTimezone: true }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.idBahan],
			foreignColumns: [bahanBaku.idBahan],
			name: "fk_riwayat_bahan"
		}).onDelete("restrict"),
	foreignKey({
			columns: [table.idPesanan],
			foreignColumns: [pesanan.idPesanan],
			name: "fk_riwayat_pesanan"
		}).onDelete("restrict"),
	foreignKey({
			columns: [table.idPembelian],
			foreignColumns: [pembelianBahan.idPembelian],
			name: "fk_riwayat_pembelian"
		}).onDelete("restrict"),
	foreignKey({
			columns: [table.dicatatOleh],
			foreignColumns: [pengguna.idPengguna],
			name: "fk_riwayat_dicatat_oleh"
		}).onDelete("restrict"),
	check("ck_riwayat_jenis", sql`(jenis)::text = ANY ((ARRAY['masuk_pembelian'::character varying, 'keluar_produksi'::character varying, 'penyesuaian'::character varying])::text[])`),
	check("ck_riwayat_jumlah", sql`jumlah <> (0)::numeric`),
	check("ck_riwayat_sumber", sql`(((jenis)::text = 'keluar_produksi'::text) AND (id_pesanan IS NOT NULL)) OR (((jenis)::text = 'masuk_pembelian'::text) AND (id_pembelian IS NOT NULL)) OR (((jenis)::text = 'penyesuaian'::text) AND (keterangan IS NOT NULL))`),
]);
