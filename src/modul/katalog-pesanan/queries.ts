import { and, asc, between, count, desc, eq, gt, ne, or, sql } from 'drizzle-orm';
import { db, type Transaksi } from '@/lib/db';
import { bahanBaku, detailPesanan, kue, kuotaHarian, pesanan, resepKue } from '@/lib/db/skema';
import { bulanIniWIB, rentangBulan } from '@/lib/util/waktu-wib';
import { JUMLAH_HARI_PILIHAN, KAPASITAS_BAWAAN, tambahHari, tanggalPalingCepat } from './validasi';

// [AI] prompt: "Buat query pembaca data kue dan halaman daftar kue di /admin/kue sesuai wireframe W-11 yang menampilkan data langsung dari basis data."
//   Tugas 7 · Jiyad
// [AI] prompt: "Tambahkan unggah foto pada form kue dengan whitelist ekstensi, pengecekan MIME dari isi berkas, batas 2 MB, dan nama acak, simpan path serta metadata di tabel kue, lalu buat Route Handler /api/foto/[kunci] untuk menampilkannya dengan aman."
//   Tugas 8 · Jiyad
// Jumlah bahan dihitung dari resep agar daftar selalu mengikuti data basis data.
export async function ambilDaftarKue() {
  return db
    .select({
      idKue: kue.idKue,
      namaKue: kue.namaKue,
      beratGram: kue.beratGram,
      harga: kue.harga,
      foto: kue.foto,
      statusAktif: kue.statusAktif,
      jumlahBahan: count(resepKue.idResep),
    })
    .from(kue)
    .leftJoin(resepKue, eq(kue.idKue, resepKue.idKue))
    .groupBy(kue.idKue)
    .orderBy(asc(kue.namaKue));
}

// [AI] prompt: "Buat query pembaca data kue dan halaman daftar kue di /admin/kue sesuai wireframe W-11 yang menampilkan data langsung dari basis data."
//   Tugas 7 · Jiyad
// LEFT JOIN mempertahankan kue yang belum memiliki resep agar form tetap bisa dibuka.
export async function ambilKueBesertaResep(idKue: number) {
  const baris = await db
    .select({
      kue: {
        idKue: kue.idKue,
        namaKue: kue.namaKue,
        deskripsi: kue.deskripsi,
        beratGram: kue.beratGram,
        harga: kue.harga,
        statusAktif: kue.statusAktif,
        foto: kue.foto,
        fotoTipe: kue.fotoTipe,
        fotoUkuran: kue.fotoUkuran,
        fotoDiunggahPada: kue.fotoDiunggahPada,
      },
      resep: {
        idResep: resepKue.idResep,
        idBahan: resepKue.idBahan,
        takaran: resepKue.takaran,
      },
      bahan: {
        namaBahan: bahanBaku.namaBahan,
        satuan: bahanBaku.satuan,
      },
    })
    .from(kue)
    .leftJoin(resepKue, eq(kue.idKue, resepKue.idKue))
    .leftJoin(bahanBaku, eq(resepKue.idBahan, bahanBaku.idBahan))
    .where(eq(kue.idKue, idKue));

  if (baris.length === 0) return null;

  return {
    ...baris[0].kue,
    resep: baris.flatMap((item) =>
      item.resep && item.bahan
        ? [
            {
              idResep: item.resep.idResep,
              idBahan: item.resep.idBahan,
              takaran: item.resep.takaran,
              namaBahan: item.bahan.namaBahan,
              satuan: item.bahan.satuan,
            },
          ]
        : [],
    ),
  };
}

// [AI] prompt: "Buat query pembaca data kue dan halaman daftar kue di /admin/kue sesuai wireframe W-11 yang menampilkan data langsung dari basis data."
//   Tugas 7 · Jiyad
// Pilihan dibatasi ke bahan aktif supaya resep baru tidak memakai bahan yang dihentikan.
export async function ambilBahanAktifUntukResep() {
  return db
    .select({
      idBahan: bahanBaku.idBahan,
      namaBahan: bahanBaku.namaBahan,
      satuan: bahanBaku.satuan,
    })
    .from(bahanBaku)
    .where(eq(bahanBaku.statusAktif, true))
    .orderBy(asc(bahanBaku.namaBahan));
}

// [AI] prompt: "Buat query daftar kuota harian dengan jumlah terisi dan sisa yang dihitung dari pesanan aktif, lalu halaman /admin/kuota sesuai wireframe W-10 dengan filter bulan."
//   Tugas 8 · Jiyad
// [AI] prompt: "belum aku merge sekarang yang jiyad masih kurang yang mana saja biar kita kerjakan saja" (memperbaiki: tahun 0000 di URL menghasilkan galat 500)
//   Tugas 8 · Willy
// Tahun tidak boleh diawali 0, karena PostgreSQL menolak tanggal dengan tahun 0.
const POLA_BULAN = /^[1-9]\d{3}-(0[1-9]|1[0-2])$/;

// [AI] prompt: "Buat query daftar kuota harian dengan jumlah terisi dan sisa yang dihitung dari pesanan aktif, lalu halaman /admin/kuota sesuai wireframe W-10 dengan filter bulan."
//   Tugas 8 · Jiyad
// Fallback ke bulan ini WIB bila query ?bulan= kosong atau tidak berformat YYYY-MM.
export function tentukanBulanKuota(bulanParam?: string | string[]): string {
  const teks = Array.isArray(bulanParam) ? bulanParam[0] : bulanParam;
  if (teks && POLA_BULAN.test(teks)) return teks;
  return bulanIniWIB();
}

// [AI] prompt: "Buat halaman /checkout dan Server Action buatPesanan yang memvalidasi keranjang, tanggal H-2, kuota, metode terima, dan skema bayar di server, lalu dalam satu transaksi mengunci baris kuota dengan SELECT FOR UPDATE, menghitung pesanan aktif, dan menyimpan pesanan beserta detailnya hanya bila masih ada slot."
//   Tugas 9 · Jiyad
// AB-02: satu-satunya definisi "pesanan yang memakai slot kuota": bukan dibatalkan, dan bukan menunggu pembayaran
// yang sudah lewat batas bayar. Dipakai daftar kuota admin, pilihan tanggal checkout, dan pengecekan di transaksi,
// sehingga angka "terisi" di ketiganya selalu sama.
function kondisiPesananAktif() {
  return and(
    ne(pesanan.statusPesanan, 'dibatalkan'),
    or(ne(pesanan.statusPesanan, 'menunggu_pembayaran'), gt(pesanan.batasBayar, sql`now()`)),
  );
}

// [AI] prompt: "Buat query daftar kuota harian dengan jumlah terisi dan sisa yang dihitung dari pesanan aktif, lalu halaman /admin/kuota sesuai wireframe W-10 dengan filter bulan."
//   Tugas 8 · Jiyad
// Syarat pesanan aktif diletakkan di kondisi ON milik LEFT JOIN agar tanggal kuota tanpa pesanan
// aktif tetap muncul dengan nilai terisi = 0.
export async function ambilDaftarKuota(bulan: string) {
  const { awal, akhir } = rentangBulan(bulan);

  const baris = await db
    .select({
      idKuota: kuotaHarian.idKuota,
      tanggal: kuotaHarian.tanggal,
      kapasitas: kuotaHarian.kapasitas,
      keterangan: kuotaHarian.keterangan,
      terisi: count(pesanan.idPesanan),
    })
    .from(kuotaHarian)
    .leftJoin(
      pesanan,
      and(eq(pesanan.idKuota, kuotaHarian.idKuota), kondisiPesananAktif()),
    )
    .where(between(kuotaHarian.tanggal, awal, akhir))
    .groupBy(kuotaHarian.idKuota)
    .orderBy(asc(kuotaHarian.tanggal));

  return baris.map((item) => {
    const terisi = Number(item.terisi);
    return {
      ...item,
      terisi,
      sisa: Math.max(0, item.kapasitas - terisi),
    };
  });
}

// [AI] prompt: "Buat form tambah dan ubah kuota harian dengan validasi server lengkap, pengecekan tanggal ganda, dan larangan kapasitas di bawah jumlah pesanan yang sudah terisi."
//   Tugas 8 · Jiyad
// Mengembalikan jumlah semua pesanan (untuk mengunci tanggal) dan pesanan aktif (untuk batas minimum kapasitas).
export async function ambilKuotaById(idKuota: number) {
  const [baris] = await db
    .select({
      idKuota: kuotaHarian.idKuota,
      tanggal: kuotaHarian.tanggal,
      kapasitas: kuotaHarian.kapasitas,
      keterangan: kuotaHarian.keterangan,
      jumlahPesanan: count(pesanan.idPesanan),
      terisi: sql<number>`count(*) filter (where ${pesanan.idPesanan} is not null and ${pesanan.statusPesanan} <> 'dibatalkan' and (${pesanan.statusPesanan} <> 'menunggu_pembayaran' or ${pesanan.batasBayar} > now()))::int`,
    })
    .from(kuotaHarian)
    .leftJoin(pesanan, eq(pesanan.idKuota, kuotaHarian.idKuota))
    .where(eq(kuotaHarian.idKuota, idKuota))
    .groupBy(kuotaHarian.idKuota)
    .limit(1);

  if (!baris) return null;

  return {
    ...baris,
    jumlahPesanan: Number(baris.jumlahPesanan),
    terisi: Number(baris.terisi),
  };
}

// [AI] prompt: "Ganti placeholder halaman utama dengan katalog kue aktif dari basis data beserta foto, harga, dan berat sesuai wireframe W-01, serta keranjang di browser yang menyimpan id kue dan jumlah."
//   Tugas 9 · Jiyad
// Katalog publik: hanya kue aktif, dan hanya kolom yang aman ditampilkan ke pengunjung.
export async function ambilKatalogKue() {
  return db
    .select({
      idKue: kue.idKue,
      namaKue: kue.namaKue,
      deskripsi: kue.deskripsi,
      beratGram: kue.beratGram,
      harga: kue.harga,
      foto: kue.foto,
    })
    .from(kue)
    .where(eq(kue.statusAktif, true))
    .orderBy(asc(kue.namaKue));
}

// [AI] prompt: "Buat halaman /checkout dan Server Action buatPesanan yang memvalidasi keranjang, tanggal H-2, kuota, metode terima, dan skema bayar di server, lalu dalam satu transaksi mengunci baris kuota dengan SELECT FOR UPDATE, menghitung pesanan aktif, dan menyimpan pesanan beserta detailnya hanya bila masih ada slot."
//   Tugas 9 · Jiyad
// Menghitung slot terpakai satu tanggal. Dipanggil di dalam transaksi checkout SETELAH baris kuota dikunci.
export async function hitungTerisiKuota(klien: Pick<Transaksi, 'select'>, idKuota: number): Promise<number> {
  const [baris] = await klien
    .select({ terisi: count(pesanan.idPesanan) })
    .from(pesanan)
    .where(and(eq(pesanan.idKuota, idKuota), kondisiPesananAktif()));
  return Number(baris?.terisi ?? 0);
}

// [AI] prompt: "Buat halaman /checkout dan Server Action buatPesanan yang memvalidasi keranjang, tanggal H-2, kuota, metode terima, dan skema bayar di server, lalu dalam satu transaksi mengunci baris kuota dengan SELECT FOR UPDATE, menghitung pesanan aktif, dan menyimpan pesanan beserta detailnya hanya bila masih ada slot."
//   Tugas 9 · Jiyad
const NAMA_HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

// [AI] prompt: "Buat halaman /checkout dan Server Action buatPesanan yang memvalidasi keranjang, tanggal H-2, kuota, metode terima, dan skema bayar di server, lalu dalam satu transaksi mengunci baris kuota dengan SELECT FOR UPDATE, menghitung pesanan aktif, dan menyimpan pesanan beserta detailnya hanya bila masih ada slot."
//   Tugas 9 · Jiyad
// Pilihan tanggal checkout: 21 hari mulai H-2. Tanggal tanpa baris kuota memakai kapasitas bawaan, sama seperti
// yang dibuat saat pesanan pertama masuk. Memakai ulang ambilDaftarKuota agar rumus "terisi" tidak ganda.
export async function ambilPilihanTanggal() {
  const awal = tanggalPalingCepat();
  const akhir = tambahHari(awal, JUMLAH_HARI_PILIHAN - 1);
  const bulanDiperlukan = [...new Set([awal.slice(0, 7), akhir.slice(0, 7)])];
  const daftarKuota = (await Promise.all(bulanDiperlukan.map((bulan) => ambilDaftarKuota(bulan)))).flat();
  const petaKuota = new Map(daftarKuota.map((kuota) => [kuota.tanggal, kuota]));

  return Array.from({ length: JUMLAH_HARI_PILIHAN }, (_, urutan) => {
    const tanggal = tambahHari(awal, urutan);
    const kuota = petaKuota.get(tanggal);
    const kapasitas = kuota?.kapasitas ?? KAPASITAS_BAWAAN;
    const terisi = kuota?.terisi ?? 0;
    return {
      tanggal,
      namaHari: NAMA_HARI[new Date(`${tanggal}T00:00:00.000Z`).getUTCDay()],
      kapasitas,
      sisa: Math.max(0, kapasitas - terisi),
    };
  });
}

// [AI] prompt: "Buat halaman /pesanan yang menampilkan pesanan milik pelanggan yang sedang masuk saja, dengan kode, tanggal, isi, total, status pesanan, status pembayaran, dan sisa waktu bayar untuk pesanan yang belum dibayar."
//   Tugas 9 · Jiyad
// Daftar pesanan satu pelanggan. Filter id_pelanggan WAJIB ada di query ini, bukan di halaman, supaya tidak ada
// jalur yang bisa menampilkan pesanan orang lain. Isi pesanan digabung jadi satu teks per pesanan oleh PostgreSQL.
export async function ambilPesananSaya(idPelanggan: number) {
  return db
    .select({
      kodePesanan: pesanan.kodePesanan,
      tanggal: kuotaHarian.tanggal,
      metodeTerima: pesanan.metodeTerima,
      total: pesanan.total,
      statusPesanan: pesanan.statusPesanan,
      statusPembayaran: pesanan.statusPembayaran,
      batasBayar: pesanan.batasBayar,
      isi: sql<string>`string_agg(${kue.namaKue} || ' ×' || ${detailPesanan.qty}, ', ' order by ${kue.namaKue})`,
    })
    .from(pesanan)
    .innerJoin(kuotaHarian, eq(pesanan.idKuota, kuotaHarian.idKuota))
    .innerJoin(detailPesanan, eq(detailPesanan.idPesanan, pesanan.idPesanan))
    .innerJoin(kue, eq(detailPesanan.idKue, kue.idKue))
    .where(eq(pesanan.idPelanggan, idPelanggan))
    .groupBy(pesanan.idPesanan, kuotaHarian.tanggal)
    .orderBy(desc(pesanan.waktuPesan), desc(pesanan.idPesanan));
}
