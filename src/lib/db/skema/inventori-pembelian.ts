// Modul Inventori & Pembelian · pemilik tabel: Gerry Robbie AG (NIM 23083000147)
// Dihasilkan drizzle-kit pull dari basis data Tugas 6, diperiksa ulang oleh pemilik tabel.
// Isi tabel dibuat oleh drizzle-kit pull (bukan AI); jangan ubah nama tabel, kolom, atau constraint.

// [AI] prompt: "Hubungkan aplikasi ke basis data PostgreSQL hasil Tugas 6 memakai Drizzle ORM dan driver pg, lalu buat skema Drizzle dengan drizzle-kit pull dan bagi per modul sesuai pemilik tabelnya."
// Baris import ditulis ulang saat hasil pull dibagi per modul (referensi foreign key lintas file).
import { pgTable, foreignKey, unique, check, integer, numeric, varchar, text, boolean, timestamp, date } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { pengguna } from './akun-laporan';

// [AI] prompt: "Hubungkan aplikasi ke basis data PostgreSQL hasil Tugas 6 memakai Drizzle ORM dan driver pg, lalu buat skema Drizzle dengan drizzle-kit pull dan bagi per modul sesuai pemilik tabelnya."
// Diubah dari hasil pull: `mode: 'string'` dibuang dari kolom timestamp agar TIMESTAMPTZ dibaca sebagai Date.
export const supplier = pgTable("supplier", {
	idSupplier: integer("id_supplier").primaryKey().generatedAlwaysAsIdentity({ name: "supplier_id_supplier_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	namaToko: varchar("nama_toko", { length: 100 }).notNull(),
	namaKontak: varchar("nama_kontak", { length: 100 }),
	noHp: varchar("no_hp", { length: 15 }),
	alamat: text(),
	barangDipasok: varchar("barang_dipasok", { length: 255 }),
	statusAktif: boolean("status_aktif").default(true).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
	unique("uq_supplier_nama_toko").on(table.namaToko),
]);

// [AI] prompt: "Hubungkan aplikasi ke basis data PostgreSQL hasil Tugas 6 memakai Drizzle ORM dan driver pg, lalu buat skema Drizzle dengan drizzle-kit pull dan bagi per modul sesuai pemilik tabelnya."
// Diubah dari hasil pull: `mode: 'string'` dibuang dari kolom timestamp agar TIMESTAMPTZ dibaca sebagai Date.
export const bahanBaku = pgTable("bahan_baku", {
	idBahan: integer("id_bahan").primaryKey().generatedAlwaysAsIdentity({ name: "bahan_baku_id_bahan_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	namaBahan: varchar("nama_bahan", { length: 100 }).notNull(),
	jenis: varchar({ length: 10 }).default('bahan').notNull(),
	satuan: varchar({ length: 20 }).notNull(),
	stokSaatIni: numeric("stok_saat_ini", { precision: 12, scale:  3 }).default('0').notNull(),
	stokMinimum: numeric("stok_minimum", { precision: 12, scale:  3 }).default('0').notNull(),
	kelipatanBeli: numeric("kelipatan_beli", { precision: 12, scale:  3 }).default('1').notNull(),
	hargaSatuanTerakhir: numeric("harga_satuan_terakhir", { precision: 12, scale:  2 }),
	idSupplier: integer("id_supplier"),
	statusAktif: boolean("status_aktif").default(true).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.idSupplier],
			foreignColumns: [supplier.idSupplier],
			name: "fk_bahan_baku_supplier"
		}).onDelete("restrict"),
	unique("uq_bahan_baku_nama").on(table.namaBahan),
	check("ck_bahan_kelipatan", sql`kelipatan_beli > (0)::numeric`),
	check("ck_bahan_jenis", sql`(jenis)::text = ANY ((ARRAY['bahan'::character varying, 'kemasan'::character varying])::text[])`),
	check("ck_bahan_stok", sql`stok_saat_ini >= (0)::numeric`),
	check("ck_bahan_stok_minimum", sql`stok_minimum >= (0)::numeric`),
	check("ck_bahan_harga", sql`harga_satuan_terakhir >= (0)::numeric`),
]);

export const pembelianBahan = pgTable("pembelian_bahan", {
	idPembelian: integer("id_pembelian").primaryKey().generatedAlwaysAsIdentity({ name: "pembelian_bahan_id_pembelian_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	nomor: varchar({ length: 20 }).notNull(),
	jenis: varchar({ length: 10 }).notNull(),
	idSupplier: integer("id_supplier").notNull(),
	dicatatOleh: integer("dicatat_oleh").notNull(),
	tanggal: date().notNull(),
	caraTerima: varchar("cara_terima", { length: 10 }),
	status: varchar({ length: 12 }).default('dipesan').notNull(),
	tanggalDiterima: date("tanggal_diterima"),
	ongkirSupplier: numeric("ongkir_supplier", { precision: 12, scale:  2 }).default('0').notNull(),
	totalBiaya: numeric("total_biaya", { precision: 12, scale:  2 }).default('0').notNull(),
	catatan: varchar({ length: 255 }),
}, (table) => [
	foreignKey({
			columns: [table.idSupplier],
			foreignColumns: [supplier.idSupplier],
			name: "fk_pembelian_supplier"
		}).onDelete("restrict"),
	foreignKey({
			columns: [table.dicatatOleh],
			foreignColumns: [pengguna.idPengguna],
			name: "fk_pembelian_dicatat_oleh"
		}).onDelete("restrict"),
	unique("uq_pembelian_nomor").on(table.nomor),
	check("ck_pembelian_jenis", sql`(jenis)::text = ANY ((ARRAY['po'::character varying, 'eceran'::character varying])::text[])`),
	check("ck_pembelian_cara_terima", sql`(cara_terima)::text = ANY ((ARRAY['ambil'::character varying, 'kirim'::character varying])::text[])`),
	check("ck_pembelian_status", sql`(status)::text = ANY ((ARRAY['dipesan'::character varying, 'diterima'::character varying, 'dibatalkan'::character varying])::text[])`),
	check("ck_pembelian_ongkir", sql`ongkir_supplier >= (0)::numeric`),
	check("ck_pembelian_total", sql`total_biaya >= (0)::numeric`),
	check("ck_pembelian_diterima", sql`((status)::text <> 'diterima'::text) OR (tanggal_diterima IS NOT NULL)`),
	check("ck_eceran_langsung", sql`((jenis)::text = 'po'::text) OR ((status)::text = 'diterima'::text)`),
]);

export const detailPembelian = pgTable("detail_pembelian", {
	idDetailPembelian: integer("id_detail_pembelian").primaryKey().generatedAlwaysAsIdentity({ name: "detail_pembelian_id_detail_pembelian_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 2147483647, cache: 1 }),
	idPembelian: integer("id_pembelian").notNull(),
	idBahan: integer("id_bahan").notNull(),
	qtyDipesan: numeric("qty_dipesan", { precision: 12, scale:  3 }).notNull(),
	qtyDiterima: numeric("qty_diterima", { precision: 12, scale:  3 }),
	hargaSatuan: numeric("harga_satuan", { precision: 12, scale:  2 }).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.idPembelian],
			foreignColumns: [pembelianBahan.idPembelian],
			name: "fk_detail_beli_pembelian"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.idBahan],
			foreignColumns: [bahanBaku.idBahan],
			name: "fk_detail_beli_bahan"
		}).onDelete("restrict"),
	unique("uq_detail_pembelian").on(table.idBahan, table.idPembelian),
	check("ck_detail_beli_dipesan", sql`qty_dipesan > (0)::numeric`),
	check("ck_detail_beli_diterima", sql`qty_diterima >= (0)::numeric`),
	check("ck_detail_beli_harga", sql`harga_satuan >= (0)::numeric`),
]);
