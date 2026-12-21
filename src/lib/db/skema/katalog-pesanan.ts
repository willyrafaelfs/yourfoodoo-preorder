// Modul Katalog & Pemesanan · pemilik tabel: Muhammad Jiyad Al Islamy Putra Liony (NIM 23083000162)
// Dihasilkan drizzle-kit pull dari basis data Tugas 6, diperiksa ulang oleh pemilik tabel.
// Isi tabel dibuat oleh drizzle-kit pull (bukan AI); jangan ubah nama tabel, kolom, atau constraint.

// [AI] prompt: "Hubungkan aplikasi ke basis data PostgreSQL hasil Tugas 6 memakai Drizzle ORM dan driver pg, lalu buat skema Drizzle dengan drizzle-kit pull dan bagi per modul sesuai pemilik tabelnya."
// Baris import ditulis ulang saat hasil pull dibagi per modul (referensi foreign key lintas file).
import { pgTable, foreignKey, unique, check, integer, numeric, varchar, text, boolean, timestamp, date, smallint, index } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { pengguna } from './akun-laporan';
import { bahanBaku } from './inventori-pembelian';

// [AI] prompt: "Hubungkan aplikasi ke basis data PostgreSQL hasil Tugas 6 memakai Drizzle ORM dan driver pg, lalu buat skema Drizzle dengan drizzle-kit pull dan bagi per modul sesuai pemilik tabelnya."
// Diubah dari hasil pull: `mode: 'string'` dibuang dari kolom timestamp agar TIMESTAMPTZ dibaca sebagai Date.
// [AI] prompt: "Periksa skema Drizzle tabel kue dan resep_kue terhadap db/sql/03_katalog_pesanan.sql, lalu buat skema validasi Zod untuk form kue beserta resepnya di src/modul/katalog-pesanan/validasi.ts."
//   Tugas 7 · Jiyad
// [AI] prompt: "Buat skrip db/sql/07_foto_kue.sql yang menambah kolom tipe, ukuran, dan waktu unggah foto pada tabel kue, perbarui skema Drizzle kue, dan siapkan folder storage/unggahan/kue yang diabaikan git."
//   Tugas 8 · Jiyad
// Tabel kue menyimpan katalog rasa, harga, berat, status tampil di katalog, dan metadata foto lokal.
export const kue = pgTable("kue", {
	idKue: integer("id_kue").primaryKey().generatedAlwaysAsIdentity({ name: "kue_id_kue_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	namaKue: varchar("nama_kue", { length: 100 }).notNull(),
	deskripsi: text(),
	beratGram: smallint("berat_gram").default(45).notNull(),
	harga: numeric({ precision: 10, scale:  2 }).notNull(),
	foto: varchar({ length: 255 }),
	fotoTipe: varchar("foto_tipe", { length: 50 }),
	fotoUkuran: integer("foto_ukuran"),
	fotoDiunggahPada: timestamp("foto_diunggah_pada", { withTimezone: true }),
	statusAktif: boolean("status_aktif").default(true).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
	unique("uq_kue_nama").on(table.namaKue),
	check("ck_kue_berat", sql`berat_gram > 0`),
	check("ck_kue_harga", sql`harga > (0)::numeric`),
	check("ck_kue_foto_ukuran", sql`(foto_ukuran IS NULL) OR ((foto_ukuran >= 1) AND (foto_ukuran <= 2097152))`),
	check("ck_kue_foto_lengkap", sql`((foto IS NULL) AND (foto_tipe IS NULL) AND (foto_ukuran IS NULL) AND (foto_diunggah_pada IS NULL)) OR ((foto IS NOT NULL) AND (foto_tipe IS NOT NULL) AND (foto_ukuran IS NOT NULL) AND (foto_diunggah_pada IS NOT NULL))`),
]);

// [AI] prompt: "Periksa skema Drizzle tabel kue dan resep_kue terhadap db/sql/03_katalog_pesanan.sql, lalu buat skema validasi Zod untuk form kue beserta resepnya di src/modul/katalog-pesanan/validasi.ts."
//   Tugas 7 · Jiyad
// Tabel resep_kue menyimpan takaran setiap bahan untuk memproduksi satu kue.
export const resepKue = pgTable("resep_kue", {
	idResep: integer("id_resep").primaryKey().generatedAlwaysAsIdentity({ name: "resep_kue_id_resep_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	idKue: integer("id_kue").notNull(),
	idBahan: integer("id_bahan").notNull(),
	takaran: numeric({ precision: 10, scale:  4 }).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.idKue],
			foreignColumns: [kue.idKue],
			name: "fk_resep_kue"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.idBahan],
			foreignColumns: [bahanBaku.idBahan],
			name: "fk_resep_bahan"
		}).onDelete("restrict"),
	unique("uq_resep").on(table.idBahan, table.idKue),
	check("ck_resep_takaran", sql`takaran > (0)::numeric`),
]);

// [AI] prompt: "Hubungkan aplikasi ke basis data PostgreSQL hasil Tugas 6 memakai Drizzle ORM dan driver pg, lalu buat skema Drizzle dengan drizzle-kit pull dan bagi per modul sesuai pemilik tabelnya."
// Diubah dari hasil pull: `mode: 'string'` dibuang dari kolom timestamp agar TIMESTAMPTZ dibaca sebagai Date.
export const kuotaHarian = pgTable("kuota_harian", {
	idKuota: integer("id_kuota").primaryKey().generatedAlwaysAsIdentity({ name: "kuota_harian_id_kuota_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	tanggal: date().notNull(),
	kapasitas: smallint().default(15).notNull(),
	keterangan: varchar({ length: 150 }),
	createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
	unique("uq_kuota_tanggal").on(table.tanggal),
	check("ck_kuota_kapasitas", sql`kapasitas >= 0`),
]);

// [AI] prompt: "Hubungkan aplikasi ke basis data PostgreSQL hasil Tugas 6 memakai Drizzle ORM dan driver pg, lalu buat skema Drizzle dengan drizzle-kit pull dan bagi per modul sesuai pemilik tabelnya."
// Diubah dari hasil pull: `mode: 'string'` dibuang dari kolom timestamp agar TIMESTAMPTZ dibaca sebagai Date.
export const pesanan = pgTable("pesanan", {
	idPesanan: integer("id_pesanan").primaryKey().generatedAlwaysAsIdentity({ name: "pesanan_id_pesanan_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	kodePesanan: varchar("kode_pesanan", { length: 20 }).notNull(),
	idPelanggan: integer("id_pelanggan").notNull(),
	idKuota: integer("id_kuota").notNull(),
	waktuPesan: timestamp("waktu_pesan", { withTimezone: true }).defaultNow().notNull(),
	metodeTerima: varchar("metode_terima", { length: 10 }).notNull(),
	alamatKirim: text("alamat_kirim"),
	patokanAlamat: varchar("patokan_alamat", { length: 150 }),
	catatan: varchar({ length: 255 }),
	skemaBayar: varchar("skema_bayar", { length: 10 }).notNull(),
	subtotal: numeric({ precision: 12, scale:  2 }).notNull(),
	ongkir: numeric({ precision: 12, scale:  2 }),
	total: numeric({ precision: 12, scale:  2 }).notNull(),
	batasBayar: timestamp("batas_bayar", { withTimezone: true }).notNull(),
	statusPesanan: varchar("status_pesanan", { length: 25 }).default('menunggu_pembayaran').notNull(),
	statusPembayaran: varchar("status_pembayaran", { length: 15 }).default('belum_bayar').notNull(),
	alasanBatal: varchar("alasan_batal", { length: 255 }),
}, (table) => [
	index("idx_pesanan_id_kuota").using("btree", table.idKuota.asc().nullsLast().op("int4_ops")),
	index("idx_pesanan_id_pelanggan").using("btree", table.idPelanggan.asc().nullsLast().op("int4_ops")),
	foreignKey({
			columns: [table.idPelanggan],
			foreignColumns: [pengguna.idPengguna],
			name: "fk_pesanan_pelanggan"
		}).onDelete("restrict"),
	foreignKey({
			columns: [table.idKuota],
			foreignColumns: [kuotaHarian.idKuota],
			name: "fk_pesanan_kuota"
		}).onDelete("restrict"),
	unique("uq_pesanan_kode").on(table.kodePesanan),
	check("ck_pesanan_metode", sql`(metode_terima)::text = ANY ((ARRAY['ambil'::character varying, 'kirim'::character varying])::text[])`),
	check("ck_pesanan_skema", sql`(skema_bayar)::text = ANY ((ARRAY['dp'::character varying, 'lunas'::character varying])::text[])`),
	check("ck_pesanan_subtotal", sql`subtotal >= (0)::numeric`),
	check("ck_pesanan_ongkir", sql`ongkir >= (0)::numeric`),
	check("ck_pesanan_status", sql`(status_pesanan)::text = ANY ((ARRAY['menunggu_pembayaran'::character varying, 'menunggu_verifikasi'::character varying, 'terkonfirmasi'::character varying, 'diproduksi'::character varying, 'siap'::character varying, 'selesai'::character varying, 'dibatalkan'::character varying])::text[])`),
	check("ck_pesanan_status_bayar", sql`(status_pembayaran)::text = ANY ((ARRAY['belum_bayar'::character varying, 'dp'::character varying, 'lunas'::character varying])::text[])`),
	check("ck_pesanan_kirim", sql`((metode_terima)::text = 'ambil'::text) OR ((alamat_kirim IS NOT NULL) AND ((skema_bayar)::text = 'dp'::text))`),
	check("ck_pesanan_selesai", sql`((status_pesanan)::text <> 'selesai'::text) OR ((status_pembayaran)::text = 'lunas'::text)`),
	check("ck_pesanan_batal", sql`((status_pesanan)::text <> 'dibatalkan'::text) OR (alasan_batal IS NOT NULL)`),
]);

export const detailPesanan = pgTable("detail_pesanan", {
	idDetail: integer("id_detail").primaryKey().generatedAlwaysAsIdentity({ name: "detail_pesanan_id_detail_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	idPesanan: integer("id_pesanan").notNull(),
	idKue: integer("id_kue").notNull(),
	qty: smallint().notNull(),
	hargaSatuan: numeric("harga_satuan", { precision: 10, scale:  2 }).notNull(),
	subtotal: numeric({ precision: 12, scale:  2 }).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.idPesanan],
			foreignColumns: [pesanan.idPesanan],
			name: "fk_detail_pesanan_pesanan"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.idKue],
			foreignColumns: [kue.idKue],
			name: "fk_detail_pesanan_kue"
		}).onDelete("restrict"),
	unique("uq_detail_pesanan").on(table.idKue, table.idPesanan),
	check("ck_detail_pesanan_qty", sql`qty > 0`),
	check("ck_detail_pesanan_harga", sql`harga_satuan > (0)::numeric`),
]);
