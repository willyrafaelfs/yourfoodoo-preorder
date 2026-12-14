import 'server-only';
import { and, between, count, desc, eq, sum } from 'drizzle-orm';
import { db } from '@/lib/db';
import { pengeluaranOperasional, pengguna } from '@/lib/db/skema';
import { bulanIniWIB, rentangBulan } from '@/lib/util/waktu-wib';
import { NILAI_KATEGORI_PENGELUARAN, type KategoriPengeluaran } from './validasi';

// [AI] prompt: "Buat query pembaca pengeluaran operasional dengan filter bulan dan kategori beserta ringkasan jumlah dan totalnya, lalu halaman daftar di /admin/pengeluaran sesuai wireframe W-16."
export type FilterPengeluaran = {
  bulan: string; // format YYYY-MM, misalnya "2026-10"
  kategori: KategoriPengeluaran | 'semua';
};

// [AI] prompt: "Buat query pembaca pengeluaran operasional dengan filter bulan dan kategori beserta ringkasan jumlah dan totalnya, lalu halaman daftar di /admin/pengeluaran sesuai wireframe W-16."
// Nilai filter datang dari URL (?bulan=...&kategori=...) yang bisa diketik sembarang orang.
// Nilai yang tidak sah diganti nilai bawaan, bukan dikirim ke basis data.
export function tentukanFilterPengeluaran(
  bulanDariUrl: string | string[] | undefined,
  kategoriDariUrl: string | string[] | undefined,
): FilterPengeluaran {
  const bulan = Array.isArray(bulanDariUrl) ? bulanDariUrl[0] : bulanDariUrl;
  const kategori = Array.isArray(kategoriDariUrl) ? kategoriDariUrl[0] : kategoriDariUrl;

  const sudahFormatBulan = !!bulan && /^\d{4}-(0[1-9]|1[0-2])$/.test(bulan);
  const adaKategoriSah = NILAI_KATEGORI_PENGELUARAN.some((k) => k === kategori);

  return {
    bulan: sudahFormatBulan ? bulan : bulanIniWIB(),
    kategori: adaKategoriSah ? (kategori as KategoriPengeluaran) : 'semua',
  };
}

// [AI] prompt: "Buat query pembaca pengeluaran operasional dengan filter bulan dan kategori beserta ringkasan jumlah dan totalnya, lalu halaman daftar di /admin/pengeluaran sesuai wireframe W-16."
// Kondisi WHERE yang sama untuk daftar dan ringkasan, supaya total selalu cocok dengan isi tabel.
// Bulan diubah menjadi rentang tanggal: '2026-10' → tanggal BETWEEN '2026-10-01' AND '2026-10-31'.
function buatKondisiFilter(filter: FilterPengeluaran) {
  const { awal, akhir } = rentangBulan(filter.bulan);
  return and(
    between(pengeluaranOperasional.tanggal, awal, akhir),
    // undefined diabaikan oleh and(), jadi "semua" berarti tanpa syarat kategori.
    filter.kategori === 'semua' ? undefined : eq(pengeluaranOperasional.kategori, filter.kategori),
  );
}

// [AI] prompt: "Buat query pembaca pengeluaran operasional dengan filter bulan dan kategori beserta ringkasan jumlah dan totalnya, lalu halaman daftar di /admin/pengeluaran sesuai wireframe W-16."
// Setara SQL:
//   SELECT p.id_pengeluaran, p.tanggal, p.kategori, p.deskripsi, p.nominal, u.nama
//   FROM pengeluaran_operasional p
//   INNER JOIN pengguna u ON p.dicatat_oleh = u.id_pengguna
//   WHERE p.tanggal BETWEEN $1 AND $2 [AND p.kategori = $3]
//   ORDER BY p.tanggal DESC, p.id_pengeluaran DESC;
export async function ambilDaftarPengeluaran(filter: FilterPengeluaran) {
  return db
    .select({
      idPengeluaran: pengeluaranOperasional.idPengeluaran,
      tanggal: pengeluaranOperasional.tanggal,
      kategori: pengeluaranOperasional.kategori,
      deskripsi: pengeluaranOperasional.deskripsi,
      nominal: pengeluaranOperasional.nominal,
      namaPencatat: pengguna.nama,
    })
    .from(pengeluaranOperasional)
    .innerJoin(pengguna, eq(pengeluaranOperasional.dicatatOleh, pengguna.idPengguna))
    .where(buatKondisiFilter(filter))
    .orderBy(desc(pengeluaranOperasional.tanggal), desc(pengeluaranOperasional.idPengeluaran));
}

// [AI] prompt: "Buat query pembaca pengeluaran operasional dengan filter bulan dan kategori beserta ringkasan jumlah dan totalnya, lalu halaman daftar di /admin/pengeluaran sesuai wireframe W-16."
// Jumlah dan total dihitung PostgreSQL (COUNT dan SUM), bukan dijumlahkan di JavaScript,
// agar hasilnya tepat untuk NUMERIC dan polanya sama dengan laporan laba bersih (W-18) nanti.
// Setara SQL: SELECT COUNT(*), SUM(nominal) FROM pengeluaran_operasional WHERE <filter yang sama>;
export async function ambilRingkasanPengeluaran(filter: FilterPengeluaran) {
  const [hasil] = await db
    .select({
      jumlahTransaksi: count(),
      totalNominal: sum(pengeluaranOperasional.nominal),
    })
    .from(pengeluaranOperasional)
    .where(buatKondisiFilter(filter));

  // SUM dari nol baris menghasilkan NULL, jadi diganti "0" agar tampil Rp0.
  return { jumlahTransaksi: hasil.jumlahTransaksi, totalNominal: hasil.totalNominal ?? '0' };
}

// [AI] prompt: "Buat halaman /admin/pengeluaran/[id]/ubah yang memuat data pengeluaran dari basis data ke form, serta Server Action ubahPengeluaran."
// Setara SQL:
//   SELECT p.id_pengeluaran, p.tanggal, p.kategori, p.deskripsi, p.nominal, u.nama
//   FROM pengeluaran_operasional p
//   INNER JOIN pengguna u ON p.dicatat_oleh = u.id_pengguna
//   WHERE p.id_pengeluaran = $1;
// Mengembalikan undefined bila id tidak ada, supaya halaman bisa menampilkan 404.
export async function ambilPengeluaranById(idPengeluaran: number) {
  const [baris] = await db
    .select({
      idPengeluaran: pengeluaranOperasional.idPengeluaran,
      tanggal: pengeluaranOperasional.tanggal,
      kategori: pengeluaranOperasional.kategori,
      deskripsi: pengeluaranOperasional.deskripsi,
      nominal: pengeluaranOperasional.nominal,
      namaPencatat: pengguna.nama,
    })
    .from(pengeluaranOperasional)
    .innerJoin(pengguna, eq(pengeluaranOperasional.dicatatOleh, pengguna.idPengguna))
    .where(eq(pengeluaranOperasional.idPengeluaran, idPengeluaran));

  return baris;
}
