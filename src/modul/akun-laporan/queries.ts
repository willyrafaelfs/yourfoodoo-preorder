import 'server-only';
import { and, asc, between, count, desc, eq, inArray, sum } from 'drizzle-orm';
import { db } from '@/lib/db';
import { pengeluaranOperasional, pengguna } from '@/lib/db/skema';
import { bulanIniWIB, rentangBulan } from '@/lib/util/waktu-wib';
import { NILAI_KATEGORI_PENGELUARAN, NILAI_PERAN_STAF, type KategoriPengeluaran, type PeranStafDikelola } from './validasi';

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

  // [AI] prompt: "Iya dan buatkan aku skenario uji punyaku untuk tugas 8 biar aku uji dan push uji punya ku" (memperbaiki: ?bulan=0000-01 menghasilkan galat 500)
  //   Tugas 8 · Willy
  // Tahun tidak boleh diawali 0, karena PostgreSQL menolak tanggal dengan tahun 0.
  const sudahFormatBulan = !!bulan && /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(bulan);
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

// [AI] prompt: "Buat query dan halaman daftar akun staf di /admin/staf sesuai wireframe W-19 yang hanya menampilkan akun admin dan staf dapur dan hanya bisa dibuka admin."
//   Tugas 8 · Willy
// Setara SQL:
//   SELECT id_pengguna, nama, email, peran, status_aktif, created_at
//   FROM pengguna WHERE peran IN ('admin', 'staf_dapur') ORDER BY peran, nama;
// Kolom dipilih satu per satu, bukan SELECT *, supaya password_hash tidak pernah keluar dari basis data.
export async function ambilDaftarStaf() {
  const daftar = await db
    .select({
      idPengguna: pengguna.idPengguna,
      nama: pengguna.nama,
      email: pengguna.email,
      peran: pengguna.peran,
      statusAktif: pengguna.statusAktif,
      createdAt: pengguna.createdAt,
    })
    .from(pengguna)
    .where(inArray(pengguna.peran, [...NILAI_PERAN_STAF]))
    .orderBy(asc(pengguna.peran), asc(pengguna.nama)); // 'admin' mendahului 'staf_dapur' menurut abjad

  // Kolom peran bertipe VARCHAR; isinya dijamin salah satu NILAI_PERAN_STAF oleh syarat WHERE di atas.
  return daftar.map((akun) => ({ ...akun, peran: akun.peran as PeranStafDikelola }));
}

// [AI] prompt: "Buat form tambah dan ubah akun staf dengan validasi server lengkap dan pesan galat spesifik, password di-hash bcrypt, dan sesi akun dihapus saat password, peran, atau status aktifnya berubah."
//   Tugas 8 · Willy
// Setara SQL: SELECT id_pengguna, nama, email, peran, status_aktif FROM pengguna
//             WHERE id_pengguna = $1 AND peran IN ('admin', 'staf_dapur');
// Id milik pelanggan menghasilkan undefined, jadi halaman ubah menampilkan 404. password_hash tidak dibaca.
export async function ambilStafById(idPengguna: number) {
  const [akun] = await db
    .select({
      idPengguna: pengguna.idPengguna,
      nama: pengguna.nama,
      email: pengguna.email,
      peran: pengguna.peran,
      statusAktif: pengguna.statusAktif,
    })
    .from(pengguna)
    .where(and(eq(pengguna.idPengguna, idPengguna), inArray(pengguna.peran, [...NILAI_PERAN_STAF])));

  return akun;
}

// [AI] prompt: "Buat halaman /profil untuk melengkapi nama, nomor WhatsApp, alamat, dan patokan pelanggan dengan validasi server, fungsi wajibPelangganLengkap sesuai kontrak, serta perluas proxy dan layout toko untuk halaman pelanggan."
//   Tugas 9 · Willy
// Data untuk form /profil. idPengguna selalu dari sesi (wajibPeran), jadi pelanggan hanya bisa membaca profilnya sendiri.
export async function ambilProfilPelanggan(idPengguna: number) {
  // Setara SQL: SELECT nama, email, no_hp, alamat, patokan_alamat FROM pengguna WHERE id_pengguna = $1;
  const [profil] = await db
    .select({
      nama: pengguna.nama,
      email: pengguna.email,
      noHp: pengguna.noHp,
      alamat: pengguna.alamat,
      patokanAlamat: pengguna.patokanAlamat,
    })
    .from(pengguna)
    .where(eq(pengguna.idPengguna, idPengguna))
    .limit(1);
  return profil ?? null;
}
