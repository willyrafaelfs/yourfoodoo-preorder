import 'server-only';
import { and, asc, count, desc, eq, inArray, or } from 'drizzle-orm';
import { db } from '@/lib/db';
import {
  bahanBaku,
  detailPembelian,
  pembelianBahan,
  pengguna,
  supplier,
} from '@/lib/db/skema';

// [AI] prompt: "Buat query pembaca supplier dan halaman daftar supplier di /admin/supplier sesuai wireframe W-13 yang menampilkan data langsung dari basis data."
// Tugas 7 · Gerry
// Mengambil seluruh supplier (aktif dan nonaktif) beserta jumlah bahan baku langganannya.
export async function ambilDaftarSupplier() {
  return db
    .select({
      idSupplier: supplier.idSupplier,
      namaToko: supplier.namaToko,
      namaKontak: supplier.namaKontak,
      noHp: supplier.noHp,
      alamat: supplier.alamat,
      barangDipasok: supplier.barangDipasok,
      statusAktif: supplier.statusAktif,
      jumlahBahanLangganan: count(bahanBaku.idBahan),
    })
    .from(supplier)
    .leftJoin(bahanBaku, eq(supplier.idSupplier, bahanBaku.idSupplier))
    .groupBy(supplier.idSupplier)
    .orderBy(asc(supplier.namaToko));
}

// [AI] prompt: "Buat query pembaca supplier dan halaman daftar supplier di /admin/supplier sesuai wireframe W-13 yang menampilkan data langsung dari basis data."
// Tugas 7 · Gerry
export async function ambilSupplierById(idSupplier: number) {
  const [baris] = await db
    .select()
    .from(supplier)
    .where(eq(supplier.idSupplier, idSupplier))
    .limit(1);
  return baris ?? null;
}

// [AI] prompt: "Buat query pembaca bahan baku beserta supplier langganannya dan halaman daftar bahan di /admin/bahan sesuai wireframe W-12, dengan penanda bahan yang stoknya di bawah minimum."
// Tugas 7 · Gerry
// Mengambil daftar bahan baku dengan nama supplier langganannya (NULL = hanya dibeli eceran).
export async function ambilDaftarBahan() {
  return db
    .select({
      idBahan: bahanBaku.idBahan,
      namaBahan: bahanBaku.namaBahan,
      jenis: bahanBaku.jenis,
      satuan: bahanBaku.satuan,
      stokSaatIni: bahanBaku.stokSaatIni,
      stokMinimum: bahanBaku.stokMinimum,
      kelipatanBeli: bahanBaku.kelipatanBeli,
      hargaSatuanTerakhir: bahanBaku.hargaSatuanTerakhir,
      idSupplier: bahanBaku.idSupplier,
      namaSupplier: supplier.namaToko,
      statusAktif: bahanBaku.statusAktif,
    })
    .from(bahanBaku)
    .leftJoin(supplier, eq(bahanBaku.idSupplier, supplier.idSupplier))
    .orderBy(asc(bahanBaku.namaBahan));
}

// [AI] prompt: "Buat query pembaca bahan baku beserta supplier langganannya dan halaman daftar bahan di /admin/bahan sesuai wireframe W-12, dengan penanda bahan yang stoknya di bawah minimum."
// Tugas 7 · Gerry
export async function ambilBahanById(idBahan: number) {
  const [baris] = await db
    .select()
    .from(bahanBaku)
    .where(eq(bahanBaku.idBahan, idBahan))
    .limit(1);
  return baris ?? null;
}

// [AI] prompt: "Buat query pembaca bahan baku beserta supplier langganannya dan halaman daftar bahan di /admin/bahan sesuai wireframe W-12, dengan penanda bahan yang stoknya di bawah minimum."
// Tugas 7 · Gerry
// Hanya supplier aktif yang muncul sebagai pilihan supplier langganan di form bahan baku dan PO.
// [AI] prompt: "tutup PR nya, kemudian punya gerry yang sudah benar kita approve lalu perbaikannya aku yang buat" (memperbaiki: PO dengan supplier nonaktif tidak bisa diubah)
//   Tugas 8 · Willy
// idSupplierTerpasang: supplier yang sudah dipakai data yang sedang diubah tetap ditampilkan walaupun nonaktif.
// Tanpa itu, pilihannya kosong dan data tidak bisa disimpan apa adanya.
export async function ambilSupplierAktifUntukPilihan(idSupplierTerpasang: number | null = null) {
  return db
    .select({
      idSupplier: supplier.idSupplier,
      namaToko: supplier.namaToko,
      statusAktif: supplier.statusAktif,
    })
    .from(supplier)
    .where(
      idSupplierTerpasang === null
        ? eq(supplier.statusAktif, true)
        : or(eq(supplier.statusAktif, true), eq(supplier.idSupplier, idSupplierTerpasang)),
    )
    .orderBy(asc(supplier.namaToko));
}

// [AI] prompt: "Buat query daftar pembelian bahan dengan supplier, jumlah item, dan total, lalu halaman /admin/pembelian sesuai wireframe W-14 dengan filter jenis dan status."
//   Tugas 8 · Gerry
// Pilihan bahan aktif untuk form PO beserta satuan dan harga satuan terakhir sebagai isian awal.
export async function ambilBahanAktifUntukPilihan(idBahanPoLama: number[] = []) {
  return db
    .select({
      idBahan: bahanBaku.idBahan,
      namaBahan: bahanBaku.namaBahan,
      satuan: bahanBaku.satuan,
      hargaSatuanTerakhir: bahanBaku.hargaSatuanTerakhir,
      statusAktif: bahanBaku.statusAktif,
    })
    .from(bahanBaku)
    .where(
      idBahanPoLama.length > 0
        ? or(eq(bahanBaku.statusAktif, true), inArray(bahanBaku.idBahan, idBahanPoLama))
        : eq(bahanBaku.statusAktif, true),
    )
    .orderBy(asc(bahanBaku.namaBahan));
}

// [AI] prompt: "Buat query daftar pembelian bahan dengan supplier, jumlah item, dan total, lalu halaman /admin/pembelian sesuai wireframe W-14 dengan filter jenis dan status."
//   Tugas 8 · Gerry
export type FilterPembelian = {
  jenis?: 'po' | 'eceran';
  status?: 'dipesan' | 'diterima' | 'dibatalkan';
};

// [AI] prompt: "Buat query daftar pembelian bahan dengan supplier, jumlah item, dan total, lalu halaman /admin/pembelian sesuai wireframe W-14 dengan filter jenis dan status."
//   Tugas 8 · Gerry
export function tentukanFilterPembelian(
  jenis?: string | string[],
  status?: string | string[],
): FilterPembelian {
  const j = Array.isArray(jenis) ? jenis[0] : jenis;
  const s = Array.isArray(status) ? status[0] : status;
  return {
    jenis: j === 'po' || j === 'eceran' ? j : undefined,
    status:
      s === 'dipesan' || s === 'diterima' || s === 'dibatalkan' ? s : undefined,
  };
}

// [AI] prompt: "Buat query daftar pembelian bahan dengan supplier, jumlah item, dan total, lalu halaman /admin/pembelian sesuai wireframe W-14 dengan filter jenis dan status."
//   Tugas 8 · Gerry
export async function ambilDaftarPembelian(filter: FilterPembelian = {}) {
  const kondisi = [];
  if (filter.jenis) kondisi.push(eq(pembelianBahan.jenis, filter.jenis));
  if (filter.status) kondisi.push(eq(pembelianBahan.status, filter.status));

  return db
    .select({
      idPembelian: pembelianBahan.idPembelian,
      nomor: pembelianBahan.nomor,
      jenis: pembelianBahan.jenis,
      idSupplier: pembelianBahan.idSupplier,
      namaSupplier: supplier.namaToko,
      tanggal: pembelianBahan.tanggal,
      caraTerima: pembelianBahan.caraTerima,
      status: pembelianBahan.status,
      tanggalDiterima: pembelianBahan.tanggalDiterima,
      totalBiaya: pembelianBahan.totalBiaya,
      jumlahItem: count(detailPembelian.idDetailPembelian),
    })
    .from(pembelianBahan)
    .innerJoin(supplier, eq(pembelianBahan.idSupplier, supplier.idSupplier))
    .leftJoin(
      detailPembelian,
      eq(detailPembelian.idPembelian, pembelianBahan.idPembelian),
    )
    .where(kondisi.length > 0 ? and(...kondisi) : undefined)
    .groupBy(pembelianBahan.idPembelian, supplier.namaToko)
    .orderBy(desc(pembelianBahan.tanggal), desc(pembelianBahan.idPembelian));
}

// [AI] prompt: "Buat halaman detail PO /admin/pembelian/[nomor], form ubah PO, dan aksi hapus PO yang hanya berlaku untuk status dipesan, masing-masing dalam transaksi dengan penguncian baris."
//   Tugas 8 · Gerry
export async function ambilDetailPembelianByNomor(nomor: string) {
  const [header] = await db
    .select({
      idPembelian: pembelianBahan.idPembelian,
      nomor: pembelianBahan.nomor,
      jenis: pembelianBahan.jenis,
      idSupplier: pembelianBahan.idSupplier,
      namaToko: supplier.namaToko,
      namaKontak: supplier.namaKontak,
      noHpSupplier: supplier.noHp,
      namaPencatat: pengguna.nama,
      tanggal: pembelianBahan.tanggal,
      caraTerima: pembelianBahan.caraTerima,
      status: pembelianBahan.status,
      tanggalDiterima: pembelianBahan.tanggalDiterima,
      ongkirSupplier: pembelianBahan.ongkirSupplier,
      totalBiaya: pembelianBahan.totalBiaya,
      catatan: pembelianBahan.catatan,
    })
    .from(pembelianBahan)
    .innerJoin(supplier, eq(pembelianBahan.idSupplier, supplier.idSupplier))
    .innerJoin(pengguna, eq(pembelianBahan.dicatatOleh, pengguna.idPengguna))
    .where(eq(pembelianBahan.nomor, nomor))
    .limit(1);

  if (!header) return null;

  const items = await db
    .select({
      idDetailPembelian: detailPembelian.idDetailPembelian,
      idBahan: detailPembelian.idBahan,
      namaBahan: bahanBaku.namaBahan,
      satuan: bahanBaku.satuan,
      qtyDipesan: detailPembelian.qtyDipesan,
      qtyDiterima: detailPembelian.qtyDiterima,
      hargaSatuan: detailPembelian.hargaSatuan,
    })
    .from(detailPembelian)
    .innerJoin(bahanBaku, eq(detailPembelian.idBahan, bahanBaku.idBahan))
    .where(eq(detailPembelian.idPembelian, header.idPembelian))
    .orderBy(asc(bahanBaku.namaBahan));

  return { ...header, items };
}
