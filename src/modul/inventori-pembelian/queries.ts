import 'server-only';
import { asc, count, eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { bahanBaku, supplier } from '@/lib/db/skema';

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
// Hanya supplier aktif yang muncul sebagai pilihan supplier langganan di form bahan baku.
export async function ambilSupplierAktifUntukPilihan() {
  return db
    .select({
      idSupplier: supplier.idSupplier,
      namaToko: supplier.namaToko,
    })
    .from(supplier)
    .where(eq(supplier.statusAktif, true))
    .orderBy(asc(supplier.namaToko));
}
