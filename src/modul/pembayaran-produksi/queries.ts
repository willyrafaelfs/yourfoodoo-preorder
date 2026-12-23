import 'server-only';
import { and, asc, desc, eq, gt, inArray, ne, or, sql, sum, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db, type Transaksi } from '@/lib/db';
import { bahanBaku, detailPesanan, kue, kuotaHarian, pembayaran, pengguna, pesanan, resepKue, riwayatStok } from '@/lib/db/skema';
import { tambahHari } from '@/modul/katalog-pesanan/validasi';
import { hariIniWIB } from '@/lib/util/waktu-wib';
import {
  NILAI_STATUS_PESANAN,
  NILAI_STATUS_VERIFIKASI,
  tanggalFilterValid,
  type FilterStatusPesanan,
  type JenisPembayaran,
  type StatusVerifikasi,
} from './validasi';

// [AI] prompt: "Lanjutkan ke LANGKAH 2 sesuai panduan AGENTS.md dan docs/POLA-CRUD.md: buat query pembaca stok bahan dan riwayat penyesuaian stok di src/modul/pembayaran-produksi/queries.ts serta halaman daftar W-21 di /dapur/stok."
//   Tugas 7 · Adelio
// Mengambil bahan aktif untuk daftar stok dapur (W-21), diurutkan abjad agar mudah dicari di HP.
export async function ambilDaftarStokBahan() {
  return db
    .select({
      idBahan: bahanBaku.idBahan,
      namaBahan: bahanBaku.namaBahan,
      jenis: bahanBaku.jenis,
      satuan: bahanBaku.satuan,
      stokSaatIni: bahanBaku.stokSaatIni,
      stokMinimum: bahanBaku.stokMinimum,
    })
    .from(bahanBaku)
    .where(eq(bahanBaku.statusAktif, true))
    .orderBy(asc(bahanBaku.namaBahan));
}

// [AI] prompt: "Lanjutkan ke LANGKAH 2 sesuai panduan AGENTS.md dan docs/POLA-CRUD.md: buat query pembaca stok bahan dan riwayat penyesuaian stok di src/modul/pembayaran-produksi/queries.ts serta halaman daftar W-21 di /dapur/stok."
//   Tugas 7 · Adelio
// Mengambil pilihan bahan aktif untuk form penyesuaian stok (disiapkan untuk langkah form).
export async function ambilBahanAktifUntukPilihan() {
  return db
    .select({
      idBahan: bahanBaku.idBahan,
      namaBahan: bahanBaku.namaBahan,
      satuan: bahanBaku.satuan,
      stokSaatIni: bahanBaku.stokSaatIni,
    })
    .from(bahanBaku)
    .where(eq(bahanBaku.statusAktif, true))
    .orderBy(asc(bahanBaku.namaBahan));
}

// [AI] prompt: "Batasi ubah dan hapus hanya untuk penyesuaian terakhir tiap bahan, baik di daftar riwayat maupun di server."
// SELECT DISTINCT ON (id_bahan) id_riwayat FROM riwayat_stok ORDER BY id_bahan, waktu DESC, id_riwayat DESC;
// Semua jenis mutasi ikut dihitung: penyesuaian yang sudah disusul produksi atau pembelian bukan lagi yang terakhir.
export async function ambilIdRiwayatTerakhirPerBahan(): Promise<Set<number>> {
  const baris = await db
    .selectDistinctOn([riwayatStok.idBahan], { idRiwayat: riwayatStok.idRiwayat })
    .from(riwayatStok)
    .orderBy(asc(riwayatStok.idBahan), desc(riwayatStok.waktu), desc(riwayatStok.idRiwayat));
  return new Set(baris.map((item) => item.idRiwayat));
}

// [AI] prompt: "Tambahkan filter bahan lewat ?bahan=<id> dan batasi riwayat penyesuaian menjadi 30 baris terbaru di halaman /dapur/stok."
// Riwayat terus bertambah, jadi halaman HP cukup memuat yang terbaru.
export const BATAS_RIWAYAT_TAMPIL = 30;

// [AI] prompt: "Lanjutkan ke LANGKAH 2 sesuai panduan AGENTS.md dan docs/POLA-CRUD.md: buat query pembaca stok bahan dan riwayat penyesuaian stok di src/modul/pembayaran-produksi/queries.ts serta halaman daftar W-21 di /dapur/stok."
//   Tugas 7 · Adelio
// Mengambil riwayat mutasi bertipe 'penyesuaian' beserta nama bahan dan pencatatnya (urutan terbaru dulu).
// [AI] prompt: "Tambahkan filter bahan lewat ?bahan=<id> dan batasi riwayat penyesuaian menjadi 30 baris terbaru di halaman /dapur/stok."
// idBahan kosong = semua bahan.
export async function ambilDaftarPenyesuaian(idBahan?: number) {
  const daftar = await db
    .select({
      idRiwayat: riwayatStok.idRiwayat,
      idBahan: riwayatStok.idBahan,
      namaBahan: bahanBaku.namaBahan,
      satuan: bahanBaku.satuan,
      jumlah: riwayatStok.jumlah,
      stokSesudah: riwayatStok.stokSesudah,
      keterangan: riwayatStok.keterangan,
      waktu: riwayatStok.waktu,
      namaPencatat: pengguna.nama,
    })
    .from(riwayatStok)
    .innerJoin(bahanBaku, eq(riwayatStok.idBahan, bahanBaku.idBahan))
    .innerJoin(pengguna, eq(riwayatStok.dicatatOleh, pengguna.idPengguna))
    .where(
      and(
        eq(riwayatStok.jenis, 'penyesuaian'),
        idBahan === undefined ? undefined : eq(riwayatStok.idBahan, idBahan),
      ),
    )
    .orderBy(desc(riwayatStok.waktu), desc(riwayatStok.idRiwayat))
    .limit(BATAS_RIWAYAT_TAMPIL);

  // [AI] prompt: "Batasi ubah dan hapus hanya untuk penyesuaian terakhir tiap bahan, baik di daftar riwayat maupun di server."
  // Dihitung dari seluruh riwayat_stok, bukan dari baris yang tampil, agar filter dan batas tidak membuka kunci.
  const idTerakhir = await ambilIdRiwayatTerakhirPerBahan();
  return daftar.map((baris) => ({ ...baris, bisaDiubah: idTerakhir.has(baris.idRiwayat) }));
}

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
// Membaca satu baris riwayat penyesuaian beserta info bahan dan penanda apakah masih bisa diubah.
export async function ambilPenyesuaianById(idRiwayat: number) {
  const [baris] = await db
    .select({
      idRiwayat: riwayatStok.idRiwayat,
      idBahan: riwayatStok.idBahan,
      namaBahan: bahanBaku.namaBahan,
      satuan: bahanBaku.satuan,
      stokSaatIni: bahanBaku.stokSaatIni,
      statusAktifBahan: bahanBaku.statusAktif,
      jumlah: riwayatStok.jumlah,
      stokSesudah: riwayatStok.stokSesudah,
      keterangan: riwayatStok.keterangan,
      waktu: riwayatStok.waktu,
      namaPencatat: pengguna.nama,
    })
    .from(riwayatStok)
    .innerJoin(bahanBaku, eq(riwayatStok.idBahan, bahanBaku.idBahan))
    .innerJoin(pengguna, eq(riwayatStok.dicatatOleh, pengguna.idPengguna))
    .where(and(eq(riwayatStok.idRiwayat, idRiwayat), eq(riwayatStok.jenis, 'penyesuaian')))
    .limit(1);

  if (!baris) return null;

  // [AI] prompt: "Batasi ubah dan hapus hanya untuk penyesuaian terakhir tiap bahan, baik di daftar riwayat maupun di server."
  const idTerakhir = await ambilIdRiwayatTerakhirPerBahan();
  return { ...baris, bisaDiubah: idTerakhir.has(baris.idRiwayat) };
}

// [AI] prompt: "Periksa skema Drizzle tabel pembayaran terhadap db/sql/04_pembayaran_produksi.sql, buat skema validasi server untuk form catat pembayaran dan verifikasi, serta fungsi ambilTagihanPesanan yang menghitung jenis dan nominal tagihan berikutnya sesuai aturan DP, lunas, dan pelunasan."
//   Tugas 8 · Adelio
export type Tagihan = { jenis: JenisPembayaran; nominal: number };

// [AI] prompt: "Periksa skema Drizzle tabel pembayaran terhadap db/sql/04_pembayaran_produksi.sql, buat skema validasi server untuk form catat pembayaran dan verifikasi, serta fungsi ambilTagihanPesanan yang menghitung jenis dan nominal tagihan berikutnya sesuai aturan DP, lunas, dan pelunasan."
//   Tugas 8 · Adelio
// Tepat satu yang terisi: ada tagihan, atau ada alasan mengapa tidak ada tagihan.
type HasilTagihan = { tagihan: Tagihan; alasan: null } | { tagihan: null; alasan: string };

// [AI] prompt: "Periksa skema Drizzle tabel pembayaran terhadap db/sql/04_pembayaran_produksi.sql, buat skema validasi server untuk form catat pembayaran dan verifikasi, serta fungsi ambilTagihanPesanan yang menghitung jenis dan nominal tagihan berikutnya sesuai aturan DP, lunas, dan pelunasan."
//   Tugas 8 · Adelio
// Aturan tagihan berikutnya (AB-03, AB-04, AB-11). Semua angka sudah rupiah bulat.
function tentukanTagihan(data: {
  statusPesanan: string;
  statusPembayaran: string;
  skemaBayar: string;
  metodeTerima: string;
  subtotal: number;
  ongkir: number | null;
  total: number;
  sudahDibayar: number;
  adaLaporanMenunggu: boolean;
  sudahLewatBatasBayar: boolean;
}): HasilTagihan {
  const tanpaTagihan = (alasan: string): HasilTagihan => ({ tagihan: null, alasan });

  if (data.statusPesanan === 'dibatalkan') return tanpaTagihan('Pesanan sudah dibatalkan.');
  if (data.statusPesanan === 'selesai') return tanpaTagihan('Pesanan sudah selesai.');
  if (data.statusPembayaran === 'lunas') return tanpaTagihan('Pesanan sudah lunas.');
  // Diperiksa sebelum batas bayar: yang sudah melapor tinggal menunggu admin, bukan kedaluwarsa.
  if (data.adaLaporanMenunggu) {
    return tanpaTagihan('Masih ada laporan bayar yang menunggu verifikasi.');
  }

  let tagihan: Tagihan;
  if (data.statusPesanan === 'menunggu_pembayaran') {
    if (data.sudahLewatBatasBayar) {
      return tanpaTagihan('Pesanan kedaluwarsa, slot sudah dilepas.');
    }
    // DP dihitung dari harga kue saja, karena ongkir baru diisi admin belakangan.
    tagihan =
      data.skemaBayar === 'dp'
        ? { jenis: 'dp', nominal: Math.round(data.subtotal / 2) }
        : { jenis: 'lunas', nominal: data.total };
  } else if (
    ['terkonfirmasi', 'diproduksi', 'siap'].includes(data.statusPesanan) &&
    data.statusPembayaran === 'dp'
  ) {
    if (data.metodeTerima === 'kirim' && data.ongkir === null) {
      return tanpaTagihan('Ongkir belum diisi, tagihan pelunasan belum bisa dibuat.');
    }
    tagihan = { jenis: 'pelunasan', nominal: data.total - data.sudahDibayar };
  } else {
    return tanpaTagihan('Pesanan ini belum memiliki tagihan.');
  }

  // ck_bayar_nominal menolak nominal 0, jadi lebih baik dijelaskan di sini.
  if (tagihan.nominal <= 0) return tanpaTagihan('Tidak ada sisa yang harus dibayar.');
  return { tagihan, alasan: null };
}

// [AI] prompt: "Periksa skema Drizzle tabel pembayaran terhadap db/sql/04_pembayaran_produksi.sql, buat skema validasi server untuk form catat pembayaran dan verifikasi, serta fungsi ambilTagihanPesanan yang menghitung jenis dan nominal tagihan berikutnya sesuai aturan DP, lunas, dan pelunasan."
//   Tugas 8 · Adelio
// Satu sumber aturan untuk Server Action dan endpoint JSON. Hasil null berarti pesanan tidak ditemukan.
// `koneksi` diisi `tx` bila tagihan harus dihitung ulang di dalam transaksi.
export async function ambilTagihanPesanan(kodePesanan: string, koneksi: typeof db | Transaksi = db) {
  // Setara SQL:
  //   SELECT ps.*, u.nama, k.tanggal, ps.batas_bayar < now()
  //   FROM pesanan ps
  //   JOIN pengguna u ON ps.id_pelanggan = u.id_pengguna
  //   JOIN kuota_harian k ON ps.id_kuota = k.id_kuota
  //   WHERE ps.kode_pesanan = $1;
  // Batas bayar dibandingkan dengan jam basis data agar tidak bergantung pada jam server aplikasi.
  const [baris] = await koneksi
    .select({
      idPesanan: pesanan.idPesanan,
      kodePesanan: pesanan.kodePesanan,
      namaPelanggan: pengguna.nama,
      tanggal: kuotaHarian.tanggal,
      metodeTerima: pesanan.metodeTerima,
      skemaBayar: pesanan.skemaBayar,
      statusPesanan: pesanan.statusPesanan,
      statusPembayaran: pesanan.statusPembayaran,
      subtotal: pesanan.subtotal,
      ongkir: pesanan.ongkir,
      total: pesanan.total,
      sudahLewatBatasBayar: sql<boolean>`${pesanan.batasBayar} < now()`,
    })
    .from(pesanan)
    .innerJoin(pengguna, eq(pesanan.idPelanggan, pengguna.idPengguna))
    .innerJoin(kuotaHarian, eq(pesanan.idKuota, kuotaHarian.idKuota))
    .where(eq(pesanan.kodePesanan, kodePesanan))
    .limit(1);

  if (!baris) return null;

  // Hanya 'diterima' yang dihitung sebagai uang masuk; 'ditolak' dan 'dikembalikan' tidak.
  // Setara SQL: SELECT nominal, status_verifikasi FROM pembayaran WHERE id_pesanan = $1;
  const daftarBayar = await koneksi
    .select({ nominal: pembayaran.nominal, statusVerifikasi: pembayaran.statusVerifikasi })
    .from(pembayaran)
    .where(eq(pembayaran.idPesanan, baris.idPesanan));
  const sudahDibayar = daftarBayar
    .filter((bayar) => bayar.statusVerifikasi === 'diterima')
    .reduce((jumlah, bayar) => jumlah + Math.round(Number(bayar.nominal)), 0);

  // NUMERIC dibaca sebagai string ("156000.00"), jadi diubah ke rupiah bulat sebelum dihitung.
  const { sudahLewatBatasBayar, ...dataPesanan } = baris;
  const rincian = {
    ...dataPesanan,
    subtotal: Math.round(Number(baris.subtotal)),
    ongkir: baris.ongkir === null ? null : Math.round(Number(baris.ongkir)),
    total: Math.round(Number(baris.total)),
    sudahDibayar,
  };

  return {
    ...rincian,
    ...tentukanTagihan({
      ...rincian,
      sudahLewatBatasBayar,
      adaLaporanMenunggu: daftarBayar.some((bayar) => bayar.statusVerifikasi === 'menunggu'),
    }),
  };
}

// [AI] prompt: "Buat Route Handler GET /api/pesanan/[kode]/tagihan yang memakai wajibPeranApi dan ambilTagihanPesanan serta mengembalikan JSON dengan status 200, 400, 401, 403, 404, 422, atau 500, lalu sambungkan tombol Cek tagihan di form catat pembayaran agar mengisi data tanpa memuat ulang halaman."
//   Tugas 8 · Adelio
// Isi JSON endpoint tagihan saat berhasil (200), dipakai endpoint dan form supaya keduanya selalu cocok.
export type DataTagihan = Omit<
  NonNullable<Awaited<ReturnType<typeof ambilTagihanPesanan>>>,
  'idPesanan' | 'tagihan' | 'alasan'
> & { tagihan: Tagihan };

// [AI] prompt: "Buat query daftar pembayaran dengan pesanan, pelanggan, dan pemverifikasi, lalu halaman /admin/verifikasi sesuai wireframe W-09 dengan filter status verifikasi."
//   Tugas 8 · Adelio
export type FilterStatusVerifikasi = StatusVerifikasi | 'semua';

// [AI] prompt: "Buat query daftar pembayaran dengan pesanan, pelanggan, dan pemverifikasi, lalu halaman /admin/verifikasi sesuai wireframe W-09 dengan filter status verifikasi."
//   Tugas 8 · Adelio
// Nilai dari URL bisa diketik siapa saja. Yang tidak dikenal kembali ke "menunggu", yaitu antrean kerja admin.
export function tentukanFilterVerifikasi(statusDariUrl: string | string[] | undefined): FilterStatusVerifikasi {
  const status = Array.isArray(statusDariUrl) ? statusDariUrl[0] : statusDariUrl;
  if (status === 'semua') return 'semua';
  return NILAI_STATUS_VERIFIKASI.find((nilai) => nilai === status) ?? 'menunggu';
}

// [AI] prompt: "Buat query daftar pembayaran dengan pesanan, pelanggan, dan pemverifikasi, lalu halaman /admin/verifikasi sesuai wireframe W-09 dengan filter status verifikasi."
//   Tugas 8 · Adelio
// Setara SQL:
//   SELECT b.id_pembayaran, b.waktu_lapor, ps.kode_pesanan, pelanggan.nama, k.tanggal, ps.metode_terima,
//          b.jenis, b.nominal, b.status_verifikasi, pemverifikasi.nama
//   FROM pembayaran b
//   JOIN pesanan ps ON b.id_pesanan = ps.id_pesanan
//   JOIN kuota_harian k ON ps.id_kuota = k.id_kuota
//   JOIN pengguna pelanggan ON ps.id_pelanggan = pelanggan.id_pengguna
//   LEFT JOIN pengguna pemverifikasi ON b.diverifikasi_oleh = pemverifikasi.id_pengguna
//   [WHERE b.status_verifikasi = $1] ORDER BY b.waktu_lapor DESC, b.id_pembayaran DESC;
// [AI] prompt: "Ubah urutan daftar verifikasi pembayaran dan daftar pesanan admin agar yang terbaru selalu paling atas, tampilkan waktu yang menjadi dasar urutannya, dan jangan mengubah urutan jadwal produksi dapur."
//   Revisi dosen · Willy
// Semua filter, termasuk "Menunggu", menampilkan laporan terbaru paling atas.
export async function ambilDaftarPembayaran(status: FilterStatusVerifikasi) {
  // Tabel pengguna dipakai dua kali dengan arti berbeda, jadi masing-masing diberi nama sendiri.
  const pelanggan = alias(pengguna, 'pelanggan');
  const pemverifikasi = alias(pengguna, 'pemverifikasi');

  return db
    .select({
      idPembayaran: pembayaran.idPembayaran,
      waktuLapor: pembayaran.waktuLapor,
      kodePesanan: pesanan.kodePesanan,
      namaPelanggan: pelanggan.nama,
      tanggal: kuotaHarian.tanggal,
      metodeTerima: pesanan.metodeTerima,
      jenis: pembayaran.jenis,
      nominal: pembayaran.nominal,
      statusVerifikasi: pembayaran.statusVerifikasi,
      namaPemverifikasi: pemverifikasi.nama,
    })
    .from(pembayaran)
    .innerJoin(pesanan, eq(pembayaran.idPesanan, pesanan.idPesanan))
    .innerJoin(kuotaHarian, eq(pesanan.idKuota, kuotaHarian.idKuota))
    .innerJoin(pelanggan, eq(pesanan.idPelanggan, pelanggan.idPengguna))
    // LEFT JOIN: laporan yang masih menunggu belum punya pemverifikasi, tetapi tetap harus tampil.
    .leftJoin(pemverifikasi, eq(pembayaran.diverifikasiOleh, pemverifikasi.idPengguna))
    .where(status === 'semua' ? undefined : eq(pembayaran.statusVerifikasi, status))
    .orderBy(desc(pembayaran.waktuLapor), desc(pembayaran.idPembayaran));
}

// [AI] prompt: "Buat halaman /admin/verifikasi/[id] dengan pilihan terima atau tolak beserta catatan, Server Action verifikasiPembayaran yang mengubah status pembayaran dan pesanan dalam satu transaksi, serta aksi hapus untuk laporan yang masih menunggu."
//   Tugas 8 · Adelio
// Satu pembayaran untuk halaman verifikasi. Rincian pesanannya diambil terpisah lewat ambilTagihanPesanan.
// Setara SQL: SELECT b.*, ps.kode_pesanan, u.nama FROM pembayaran b JOIN pesanan ps ...
//             LEFT JOIN pengguna u ON b.diverifikasi_oleh = u.id_pengguna WHERE b.id_pembayaran = $1;
export async function ambilPembayaranById(idPembayaran: number) {
  const [baris] = await db
    .select({
      idPembayaran: pembayaran.idPembayaran,
      kodePesanan: pesanan.kodePesanan,
      jenis: pembayaran.jenis,
      nominal: pembayaran.nominal,
      waktuLapor: pembayaran.waktuLapor,
      statusVerifikasi: pembayaran.statusVerifikasi,
      waktuVerifikasi: pembayaran.waktuVerifikasi,
      catatan: pembayaran.catatan,
      // [AI] prompt: "Tampilkan gambar bukti transfer di komponen RincianPembayaran dengan tautan ukuran penuh, hapus berkasnya saat laporan dihapus admin, dan sesuaikan teks halaman verifikasi yang masih menyebut bukti dikirim lewat WhatsApp."
      //   Revisi dosen · Willy
      bukti: pembayaran.bukti,
      namaPemverifikasi: pengguna.nama,
    })
    .from(pembayaran)
    .innerJoin(pesanan, eq(pembayaran.idPesanan, pesanan.idPesanan))
    .leftJoin(pengguna, eq(pembayaran.diverifikasiOleh, pengguna.idPengguna))
    .where(eq(pembayaran.idPembayaran, idPembayaran))
    .limit(1);
  return baris ?? null;
}

// [AI] prompt: "Buat halaman /pesanan/[kode] untuk pelanggan pemiliknya yang menampilkan rincian, status, tagihan, dan rekening toko, beserta tombol Kirim bukti via WA yang mencatat pembayaran menunggu verifikasi lalu membuka wa.me berisi kode pesanan dan nominal, serta tombol batalkan untuk pesanan yang belum dibayar."
//   Tugas 9 · Adelio
// Detail satu pesanan untuk pelanggan pemiliknya. Filter id_pelanggan ada di query ini: pesanan milik orang lain
// tidak ditemukan sama sekali (null), sehingga halaman menjawab 404 dan keberadaan pesanan itu tidak bocor.
export async function ambilDetailPesananPelanggan(kodePesanan: string, idPelanggan: number) {
  // Setara SQL: SELECT ps.*, k.tanggal, ps.batas_bayar < now() FROM pesanan ps
  //             JOIN kuota_harian k ON ps.id_kuota = k.id_kuota WHERE ps.kode_pesanan = $1 AND ps.id_pelanggan = $2;
  const [dasar] = await db
    .select({
      idPesanan: pesanan.idPesanan,
      kodePesanan: pesanan.kodePesanan,
      tanggal: kuotaHarian.tanggal,
      waktuPesan: pesanan.waktuPesan,
      batasBayar: pesanan.batasBayar,
      metodeTerima: pesanan.metodeTerima,
      alamatKirim: pesanan.alamatKirim,
      catatan: pesanan.catatan,
      skemaBayar: pesanan.skemaBayar,
      subtotal: pesanan.subtotal,
      ongkir: pesanan.ongkir,
      total: pesanan.total,
      statusPesanan: pesanan.statusPesanan,
      statusPembayaran: pesanan.statusPembayaran,
      alasanBatal: pesanan.alasanBatal,
      sudahLewatBatasBayar: sql<boolean>`${pesanan.batasBayar} < now()`,
    })
    .from(pesanan)
    .innerJoin(kuotaHarian, eq(pesanan.idKuota, kuotaHarian.idKuota))
    .where(and(eq(pesanan.kodePesanan, kodePesanan), eq(pesanan.idPelanggan, idPelanggan)))
    .limit(1);

  if (!dasar) return null;

  const isi = await db
    .select({
      namaKue: kue.namaKue,
      qty: detailPesanan.qty,
      hargaSatuan: detailPesanan.hargaSatuan,
      subtotal: detailPesanan.subtotal,
    })
    .from(detailPesanan)
    .innerJoin(kue, eq(detailPesanan.idKue, kue.idKue))
    .where(eq(detailPesanan.idPesanan, dasar.idPesanan))
    .orderBy(asc(kue.namaKue));

  const riwayatBayar = await db
    .select({
      jenis: pembayaran.jenis,
      nominal: pembayaran.nominal,
      waktuLapor: pembayaran.waktuLapor,
      statusVerifikasi: pembayaran.statusVerifikasi,
      catatan: pembayaran.catatan,
    })
    .from(pembayaran)
    .where(eq(pembayaran.idPesanan, dasar.idPesanan))
    .orderBy(desc(pembayaran.waktuLapor), desc(pembayaran.idPembayaran));

  // Tagihan berikutnya dihitung oleh fungsi yang sama dengan form catat pembayaran admin, jadi angkanya selalu cocok.
  const tagihan = await ambilTagihanPesanan(kodePesanan);

  return { ...dasar, isi, riwayatBayar, tagihan };
}

// [AI] prompt: "Buat halaman /admin/pesanan dengan filter tanggal ambil atau kirim dan status yang tidak menampilkan pesanan belum bayar yang sudah kedaluwarsa, serta halaman detail /admin/pesanan/[kode] berisi rincian kue, pelanggan, alamat, dan riwayat pembayaran."
//   Tugas 9 · Adelio
// Filter daftar pesanan admin dibaca dari URL. Tanggal kosong berarti 7 hari ke depan (hari ini sampai hari ini + 6),
// sama dengan ringkasan di dashboard, sehingga angka di dashboard cocok dengan isi daftar ini.
export function tentukanFilterPesanan(tanggalDariUrl?: string | string[], statusDariUrl?: string | string[]) {
  const teksTanggal = Array.isArray(tanggalDariUrl) ? tanggalDariUrl[0] : tanggalDariUrl;
  const teksStatus = Array.isArray(statusDariUrl) ? statusDariUrl[0] : statusDariUrl;

  const tanggal = teksTanggal && tanggalFilterValid(teksTanggal) ? teksTanggal : null;
  const status: FilterStatusPesanan = NILAI_STATUS_PESANAN.find((nilai) => nilai === teksStatus) ?? 'semua';
  const hariIni = hariIniWIB();

  return {
    tanggal, // null = rentang bawaan
    status,
    awal: tanggal ?? hariIni,
    akhir: tanggal ?? tambahHari(hariIni, 6),
  };
}

// [AI] prompt: "Buat halaman /admin/pesanan dengan filter tanggal ambil atau kirim dan status yang tidak menampilkan pesanan belum bayar yang sudah kedaluwarsa, serta halaman detail /admin/pesanan/[kode] berisi rincian kue, pelanggan, alamat, dan riwayat pembayaran."
//   Tugas 9 · Adelio
// Daftar pesanan untuk admin. Pesanan yang belum dibayar dan sudah lewat batas
// bayar tidak ditampilkan, karena slot kuotanya sudah dilepas (AB-02, AB-04).
export async function ambilDaftarPesananAdmin(filter: ReturnType<typeof tentukanFilterPesanan>) {
  // Setara SQL: SELECT ps.*, u.nama, k.tanggal, string_agg(...) FROM pesanan ps
  //   JOIN pengguna u ... JOIN kuota_harian k ... JOIN detail_pesanan d ... JOIN kue ...
  //   WHERE k.tanggal BETWEEN $1 AND $2 AND (ps.status_pesanan <> 'menunggu_pembayaran' OR ps.batas_bayar > now())
  //   [AND ps.status_pesanan = $3] GROUP BY ps.id_pesanan, u.nama, k.tanggal
  //   ORDER BY ps.waktu_pesan DESC, ps.id_pesanan DESC;
  // [AI] prompt: "Ubah urutan daftar verifikasi pembayaran dan daftar pesanan admin agar yang terbaru selalu paling atas, tampilkan waktu yang menjadi dasar urutannya, dan jangan mengubah urutan jadwal produksi dapur."
  //   Revisi dosen · Willy
  // Urutannya menurut waktu pesan (terbaru di atas); rentang tanggal ambil/kirim tetap menentukan isi daftar.
  const syarat: SQL[] = [
    sql`${kuotaHarian.tanggal} BETWEEN ${filter.awal} AND ${filter.akhir}`,
    or(ne(pesanan.statusPesanan, 'menunggu_pembayaran'), gt(pesanan.batasBayar, sql`now()`)) as SQL,
  ];
  if (filter.status !== 'semua') syarat.push(eq(pesanan.statusPesanan, filter.status));

  return db
    .select({
      kodePesanan: pesanan.kodePesanan,
      tanggal: kuotaHarian.tanggal,
      // [AI] prompt: "Ubah urutan daftar verifikasi pembayaran dan daftar pesanan admin agar yang terbaru selalu paling atas, tampilkan waktu yang menjadi dasar urutannya, dan jangan mengubah urutan jadwal produksi dapur."
      //   Revisi dosen · Willy
      waktuPesan: pesanan.waktuPesan,
      namaPelanggan: pengguna.nama,
      metodeTerima: pesanan.metodeTerima,
      total: pesanan.total,
      statusPesanan: pesanan.statusPesanan,
      statusPembayaran: pesanan.statusPembayaran,
      isi: sql<string>`string_agg(${kue.namaKue} || ' ×' || ${detailPesanan.qty}, ', ' order by ${kue.namaKue})`,
    })
    .from(pesanan)
    .innerJoin(pengguna, eq(pesanan.idPelanggan, pengguna.idPengguna))
    .innerJoin(kuotaHarian, eq(pesanan.idKuota, kuotaHarian.idKuota))
    .innerJoin(detailPesanan, eq(detailPesanan.idPesanan, pesanan.idPesanan))
    .innerJoin(kue, eq(detailPesanan.idKue, kue.idKue))
    .where(and(...syarat))
    .groupBy(pesanan.idPesanan, pengguna.nama, kuotaHarian.tanggal)
    .orderBy(desc(pesanan.waktuPesan), desc(pesanan.idPesanan));
}

// [AI] prompt: "Buat halaman /admin/pesanan dengan filter tanggal ambil atau kirim dan status yang tidak menampilkan pesanan belum bayar yang sudah kedaluwarsa, serta halaman detail /admin/pesanan/[kode] berisi rincian kue, pelanggan, alamat, dan riwayat pembayaran."
//   Tugas 9 · Adelio
// Detail satu pesanan untuk admin: pelanggan, alamat, rincian kue, dan seluruh riwayat pembayaran (termasuk siapa
// yang memverifikasi). Berbeda dengan ambilDetailPesananPelanggan, tidak ada filter pemilik karena ini halaman admin.
export async function ambilDetailPesananAdmin(kodePesanan: string) {
  const [dasar] = await db
    .select({
      idPesanan: pesanan.idPesanan,
      kodePesanan: pesanan.kodePesanan,
      tanggal: kuotaHarian.tanggal,
      waktuPesan: pesanan.waktuPesan,
      batasBayar: pesanan.batasBayar,
      metodeTerima: pesanan.metodeTerima,
      alamatKirim: pesanan.alamatKirim,
      patokanAlamat: pesanan.patokanAlamat,
      catatan: pesanan.catatan,
      skemaBayar: pesanan.skemaBayar,
      subtotal: pesanan.subtotal,
      ongkir: pesanan.ongkir,
      total: pesanan.total,
      statusPesanan: pesanan.statusPesanan,
      statusPembayaran: pesanan.statusPembayaran,
      alasanBatal: pesanan.alasanBatal,
      namaPelanggan: pengguna.nama,
      noHpPelanggan: pengguna.noHp,
      sudahLewatBatasBayar: sql<boolean>`${pesanan.batasBayar} < now()`,
    })
    .from(pesanan)
    .innerJoin(pengguna, eq(pesanan.idPelanggan, pengguna.idPengguna))
    .innerJoin(kuotaHarian, eq(pesanan.idKuota, kuotaHarian.idKuota))
    .where(eq(pesanan.kodePesanan, kodePesanan))
    .limit(1);

  if (!dasar) return null;

  const isi = await db
    .select({
      namaKue: kue.namaKue,
      qty: detailPesanan.qty,
      hargaSatuan: detailPesanan.hargaSatuan,
      subtotal: detailPesanan.subtotal,
    })
    .from(detailPesanan)
    .innerJoin(kue, eq(detailPesanan.idKue, kue.idKue))
    .where(eq(detailPesanan.idPesanan, dasar.idPesanan))
    .orderBy(asc(kue.namaKue));

  // Alias karena tabel pengguna dipakai dua kali pada query yang sama bila pemverifikasi diikutkan.
  const pemverifikasi = alias(pengguna, 'pemverifikasi');
  const riwayatBayar = await db
    .select({
      idPembayaran: pembayaran.idPembayaran,
      jenis: pembayaran.jenis,
      nominal: pembayaran.nominal,
      waktuLapor: pembayaran.waktuLapor,
      statusVerifikasi: pembayaran.statusVerifikasi,
      waktuVerifikasi: pembayaran.waktuVerifikasi,
      catatan: pembayaran.catatan,
      namaPemverifikasi: pemverifikasi.nama,
    })
    .from(pembayaran)
    .leftJoin(pemverifikasi, eq(pembayaran.diverifikasiOleh, pemverifikasi.idPengguna))
    .where(eq(pembayaran.idPesanan, dasar.idPesanan))
    .orderBy(desc(pembayaran.waktuLapor), desc(pembayaran.idPembayaran));

  const tagihan = await ambilTagihanPesanan(kodePesanan);

  return { ...dasar, isi, riwayatBayar, tagihan };
}

// [AI] prompt: "Ganti placeholder /dapur dengan jadwal produksi per tanggal ambil atau kirim yang menampilkan rekap jumlah per rasa serta daftar pesanan terkonfirmasi, diproduksi, dan siap beserta isinya, mobile-first sesuai wireframe W-20."
//   Tugas 9 · Adelio
// Tanggal jadwal dari ?tanggal=. Kosong atau tidak valid berarti hari ini (WIB), supaya dapur tidak pernah melihat halaman galat.
export function tentukanTanggalJadwal(tanggalDariUrl?: string | string[]): string {
  const teks = Array.isArray(tanggalDariUrl) ? tanggalDariUrl[0] : tanggalDariUrl;
  return teks && tanggalFilterValid(teks) ? teks : hariIniWIB();
}

// [AI] prompt: "Ganti placeholder /dapur dengan jadwal produksi per tanggal ambil atau kirim yang menampilkan rekap jumlah per rasa serta daftar pesanan terkonfirmasi, diproduksi, dan siap beserta isinya, mobile-first sesuai wireframe W-20."
//   Tugas 9 · Adelio
// Status yang masuk jadwal dapur: sudah dibayar dan belum diserahkan. Urutannya juga urutan tampil: yang perlu
// dimulai produksinya ada di atas. Pesanan belum dibayar, selesai, dan dibatalkan tidak muncul.
const URUTAN_STATUS_JADWAL = ['terkonfirmasi', 'diproduksi', 'siap'] as const;

// [AI] prompt: "Ganti placeholder /dapur dengan jadwal produksi per tanggal ambil atau kirim yang menampilkan rekap jumlah per rasa serta daftar pesanan terkonfirmasi, diproduksi, dan siap beserta isinya, mobile-first sesuai wireframe W-20."
//   Tugas 9 · Adelio
// Jadwal produksi satu tanggal ambil/kirim: daftar pesanan beserta isinya, dan rekap jumlah per rasa.
export async function ambilJadwalProduksi(tanggal: string) {
  // Satu syarat dipakai daftar dan rekap, supaya jumlah di rekap selalu sama dengan jumlah di daftar.
  const syarat = and(eq(kuotaHarian.tanggal, tanggal), inArray(pesanan.statusPesanan, [...URUTAN_STATUS_JADWAL]));

  const daftarPesanan = await db
    .select({
      idPesanan: pesanan.idPesanan,
      kodePesanan: pesanan.kodePesanan,
      metodeTerima: pesanan.metodeTerima,
      statusPesanan: pesanan.statusPesanan,
      catatan: pesanan.catatan,
    })
    .from(pesanan)
    .innerJoin(kuotaHarian, eq(pesanan.idKuota, kuotaHarian.idKuota))
    .where(syarat)
    .orderBy(asc(pesanan.waktuPesan), asc(pesanan.idPesanan));

  // Setara SQL: SELECT k.nama_kue, SUM(d.qty) FROM detail_pesanan d JOIN pesanan p ... JOIN kuota_harian q ...
  //             JOIN kue k ... WHERE q.tanggal = $1 AND p.status_pesanan IN (...) GROUP BY k.id_kue, k.nama_kue;
  const rekap = await db
    .select({ idKue: kue.idKue, namaKue: kue.namaKue, jumlah: sum(detailPesanan.qty) })
    .from(detailPesanan)
    .innerJoin(pesanan, eq(detailPesanan.idPesanan, pesanan.idPesanan))
    .innerJoin(kuotaHarian, eq(pesanan.idKuota, kuotaHarian.idKuota))
    .innerJoin(kue, eq(detailPesanan.idKue, kue.idKue))
    .where(syarat)
    .groupBy(kue.idKue, kue.namaKue)
    .orderBy(asc(kue.namaKue));

  const isi =
    daftarPesanan.length === 0
      ? []
      : await db
          .select({ idPesanan: detailPesanan.idPesanan, namaKue: kue.namaKue, qty: detailPesanan.qty })
          .from(detailPesanan)
          .innerJoin(kue, eq(detailPesanan.idKue, kue.idKue))
          .where(inArray(detailPesanan.idPesanan, daftarPesanan.map((p) => p.idPesanan)))
          .orderBy(asc(kue.namaKue));

  const urutan = (status: string) => URUTAN_STATUS_JADWAL.findIndex((nilai) => nilai === status);
  return {
    pesanan: daftarPesanan
      .map((p) => ({ ...p, isi: isi.filter((item) => item.idPesanan === p.idPesanan) }))
      .sort((a, b) => urutan(a.statusPesanan) - urutan(b.statusPesanan)), // sort stabil: urutan waktu pesan tetap di dalam status
    // SUM() dari kolom SMALLINT dibaca pg sebagai string, jadi diubah ke angka.
    rekap: rekap.map((baris) => ({ ...baris, jumlah: Number(baris.jumlah) })),
  };
}

// [AI] prompt: "Tambahkan aksi mulaiProduksi untuk staf dapur yang dalam satu transaksi mengubah status pesanan menjadi diproduksi lalu memotong stok setiap bahan sebesar jumlah kue dikali takaran resep lewat catatMutasiStok, sehingga bila satu bahan kurang seluruh langkah dibatalkan, beserta aksi tandaiSiap."
//   Tugas 9 · Adelio
// Kebutuhan bahan satu pesanan = SUM(jumlah kue × takaran resep) per bahan. Dibulatkan KE ATAS ke 3 desimal karena
// catatMutasiStok hanya menerima 3 desimal (takaran resep punya 4); lebih baik terpotong sedikit berlebih daripada kurang.
// Kolom stokSaatIni ikut dibaca hanya untuk menyusun pesan setelah rollback, bukan untuk memeriksa stok sebelum produksi.
export async function ambilKebutuhanBahan(klien: typeof db | Transaksi, idPesanan: number) {
  // Setara SQL: SELECT r.id_bahan, b.nama_bahan, b.satuan, b.stok_saat_ini,
  //                    ROUND(CEIL(SUM(d.qty * r.takaran) * 1000) / 1000, 3) AS butuh
  //             FROM detail_pesanan d JOIN resep_kue r ON r.id_kue = d.id_kue JOIN bahan_baku b ON b.id_bahan = r.id_bahan
  //             WHERE d.id_pesanan = $1 GROUP BY r.id_bahan, b.nama_bahan, b.satuan, b.stok_saat_ini ORDER BY r.id_bahan;
  return klien
    .select({
      idBahan: resepKue.idBahan,
      namaBahan: bahanBaku.namaBahan,
      satuan: bahanBaku.satuan,
      stokSaatIni: bahanBaku.stokSaatIni,
      butuh: sql<string>`round(ceil(sum(${detailPesanan.qty} * ${resepKue.takaran}) * 1000) / 1000, 3)`,
    })
    .from(detailPesanan)
    .innerJoin(resepKue, eq(detailPesanan.idKue, resepKue.idKue))
    .innerJoin(bahanBaku, eq(resepKue.idBahan, bahanBaku.idBahan))
    .where(eq(detailPesanan.idPesanan, idPesanan))
    .groupBy(resepKue.idBahan, bahanBaku.namaBahan, bahanBaku.satuan, bahanBaku.stokSaatIni)
    .orderBy(asc(resepKue.idBahan));
}
