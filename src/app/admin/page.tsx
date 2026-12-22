import Link from 'next/link';
import { count } from 'drizzle-orm';
import type { PgTable } from 'drizzle-orm/pg-core';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { wajibPeran } from '@/lib/auth';
import { db } from '@/lib/db';
import {
  bahanBaku,
  detailPembelian,
  detailPesanan,
  kue,
  kuotaHarian,
  pembayaran,
  pembelianBahan,
  pengeluaranOperasional,
  pengguna,
  pesanan,
  resepKue,
  riwayatStok,
  supplier,
} from '@/lib/db/skema';
import { formatAngka } from '@/lib/util/format-angka';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { formatTanggal, formatWaktu, hariIniWIB } from '@/lib/util/waktu-wib';
import {
  ambilBahanStokKritis,
  ambilKuotaTersisa,
  ambilPesananPerStatus,
  ambilRingkasanVerifikasi,
  tambahHari,
} from '@/modul/akun-laporan/queries-dashboard';

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
export const metadata = { title: 'Dashboard' };

// [AI] prompt: "Ganti placeholder dashboard /admin dengan ringkasan dari basis data: pembayaran menunggu verifikasi, pesanan per status untuk 7 hari ke depan, kuota tersisa hari ini dan besok, serta bahan di bawah stok minimum, masing-masing bertautan ke halamannya."
//   Tugas 9 · Willy
// Banyak bahan kritis yang dirinci di dashboard; daftar lengkapnya ada di /admin/bahan.
const BATAS_DAFTAR_BAHAN = 5;

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// 13 tabel Tugas 6, diurutkan per modul pemiliknya.
const DAFTAR_TABEL: { nama: string; modul: string; tabel: PgTable }[] = [
  { nama: 'pengguna', modul: 'Akun & Laporan', tabel: pengguna },
  { nama: 'pengeluaran_operasional', modul: 'Akun & Laporan', tabel: pengeluaranOperasional },
  { nama: 'supplier', modul: 'Inventori', tabel: supplier },
  { nama: 'bahan_baku', modul: 'Inventori', tabel: bahanBaku },
  { nama: 'pembelian_bahan', modul: 'Inventori', tabel: pembelianBahan },
  { nama: 'detail_pembelian', modul: 'Inventori', tabel: detailPembelian },
  { nama: 'kue', modul: 'Katalog & Pesanan', tabel: kue },
  { nama: 'resep_kue', modul: 'Katalog & Pesanan', tabel: resepKue },
  { nama: 'kuota_harian', modul: 'Katalog & Pesanan', tabel: kuotaHarian },
  { nama: 'pesanan', modul: 'Katalog & Pesanan', tabel: pesanan },
  { nama: 'detail_pesanan', modul: 'Katalog & Pesanan', tabel: detailPesanan },
  { nama: 'pembayaran', modul: 'Pembayaran & Produksi', tabel: pembayaran },
  { nama: 'riwayat_stok', modul: 'Pembayaran & Produksi', tabel: riwayatStok },
];

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// Setara SQL: SELECT COUNT(*) FROM <tabel>; untuk ke-13 tabel, dijalankan bersamaan.
async function ambilJumlahBarisTabel() {
  return Promise.all(
    DAFTAR_TABEL.map(async (t) => {
      const [hasil] = await db.select({ jumlah: count() }).from(t.tabel);
      return { nama: t.nama, modul: t.modul, jumlah: hasil.jumlah };
    }),
  );
}

// [AI] prompt: "Ganti placeholder dashboard /admin dengan ringkasan dari basis data: pembayaran menunggu verifikasi, pesanan per status untuk 7 hari ke depan, kuota tersisa hari ini dan besok, serta bahan di bawah stok minimum, masing-masing bertautan ke halamannya."
//   Tugas 9 · Willy
// Satu kartu angka yang seluruhnya bisa diklik menuju halaman kerjanya.
// perluTindakan = true memberi garis merah, supaya hal yang menunggu admin langsung terlihat.
function KartuAngka({
  href,
  judul,
  angka,
  keterangan,
  perluTindakan,
}: {
  href: string;
  judul: string;
  angka: string;
  keterangan: string;
  perluTindakan: boolean;
}) {
  return (
    <Link
      href={href}
      className="block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Card
        className={`h-full transition-colors hover:bg-muted/50 ${perluTindakan ? 'ring-destructive/60' : ''}`}
      >
        <CardHeader>
          <CardDescription>{judul}</CardDescription>
          <CardTitle className={`text-2xl tabular-nums ${perluTindakan ? 'text-destructive' : ''}`}>
            {angka}
          </CardTitle>
          <p className="text-xs text-muted-foreground">{keterangan}</p>
        </CardHeader>
      </Card>
    </Link>
  );
}

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// [AI] prompt: "Buat wajibPeran dan wajibPeranApi sesuai kontrak, proxy.ts yang menyaring /admin dan /dapur tanpa cookie sesi, halaman /tidak-berhak, tombol keluar dan nama pengguna di layout, lalu pasang wajibPeran di setiap halaman dan aksi modul Pengeluaran."
//   Tugas 8 · Willy
// [AI] prompt: "Ganti placeholder dashboard /admin dengan ringkasan dari basis data: pembayaran menunggu verifikasi, pesanan per status untuk 7 hari ke depan, kuota tersisa hari ini dan besok, serta bahan di bawah stok minimum, masing-masing bertautan ke halamannya."
//   Tugas 9 · Willy
// Dashboard W-07: pekerjaan yang menunggu tindakan admin. Bila basis data gagal, galatnya ditangkap
// admin/error.tsx (pesan ramah + kode referensi), jadi tidak perlu try/catch di sini. Kartu "Cek koneksi
// basis data" dipertahankan karena README memakainya untuk memeriksa hasil persiapan basis data.
export default async function HalamanDashboard() {
  await wajibPeran('admin');

  // Semua tanggal memakai kalender WIB, bukan jam server (Neon/Netlify berjalan di UTC).
  const hariIni = hariIniWIB();
  const besok = tambahHari(hariIni, 1);
  const akhirPekan = tambahHari(hariIni, 6); // hari ini + 6 hari = 7 tanggal

  // Ringkasan tidak saling bergantung, jadi dijalankan bersamaan.
  const [verifikasi, perStatus, kuotaDuaHari, stokKritis, daftarJumlah] = await Promise.all([
    ambilRingkasanVerifikasi(),
    ambilPesananPerStatus(hariIni, akhirPekan),
    ambilKuotaTersisa([hariIni, besok]),
    ambilBahanStokKritis(BATAS_DAFTAR_BAHAN),
    ambilJumlahBarisTabel(),
  ]);

  const totalPesanan = perStatus.reduce((jumlah, baris) => jumlah + baris.jumlah, 0);

  return (
    <>
      <JudulHalaman
        judul="Dashboard"
        deskripsi={`Pekerjaan yang menunggu tindakan, per ${formatWaktu(new Date())}. Klik kartu untuk membuka halamannya.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KartuAngka
          href="/admin/verifikasi?status=menunggu"
          judul="Menunggu verifikasi"
          angka={`${formatAngka(verifikasi.jumlah)} pembayaran`}
          keterangan={
            verifikasi.laporTerlama
              ? `${formatRupiah(verifikasi.totalNominal)} · terlama ${formatWaktu(verifikasi.laporTerlama)}`
              : 'Tidak ada bukti bayar yang menunggu.'
          }
          perluTindakan={verifikasi.jumlah > 0}
        />

        {kuotaDuaHari.map(({ tanggal, kuota }) => {
          const judul = `Kuota ${tanggal === hariIni ? 'hari ini' : 'besok'} · ${formatTanggal(tanggal)}`;
          // Tanggal yang belum punya baris kuota berarti belum dibuka untuk pesanan.
          if (!kuota) {
            return (
              <KartuAngka
                key={tanggal}
                href="/admin/kuota/baru"
                judul={judul}
                angka="Belum dibuka"
                keterangan="Belum ada kuota untuk tanggal ini. Klik untuk menambahkan."
                perluTindakan={false}
              />
            );
          }
          // Istilah "Tutup" dan "Penuh" sama dengan halaman /admin/kuota.
          let angka = `Sisa ${formatAngka(kuota.sisa)} / ${formatAngka(kuota.kapasitas)}`;
          if (kuota.kapasitas === 0) angka = 'Tutup';
          else if (kuota.sisa === 0) angka = 'Penuh';
          return (
            <KartuAngka
              key={tanggal}
              href={`/admin/kuota?bulan=${tanggal.slice(0, 7)}`}
              judul={judul}
              angka={angka}
              keterangan={`${formatAngka(kuota.terisi)} dari ${formatAngka(kuota.kapasitas)} slot terisi`}
              perluTindakan={false}
            />
          );
        })}

        {/* [AI] prompt: "Perbaiki BUG-31 agar daftar stok kritis di dashboard memakai stok tersedia dengan aturan yang sama seperti halaman bahan baku, dengan perubahan sekecil mungkin, lalu jalankan tsc, lint, dan build." */}
        {/*   Tugas 10 · Willy · BUG-31 */}
        <KartuAngka
          href="/admin/bahan"
          judul="Stok kritis"
          angka={`${formatAngka(stokKritis.jumlah)} bahan`}
          keterangan="Stok tersedia (stok dikurangi kebutuhan pesanan terkonfirmasi) sama dengan atau di bawah minimum."
          perluTindakan={stokKritis.jumlah > 0}
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Pesanan 7 hari ke depan</CardTitle>
            <CardDescription>
              Tanggal ambil/kirim {formatTanggal(hariIni)} sampai {formatTanggal(akhirPekan)}. Pesanan belum bayar
              yang sudah lewat batas bayar tidak dihitung karena slotnya sudah dilepas.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Pesanan</TableHead>
                  <TableHead className="text-right">Nilai</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {perStatus.map((baris) => (
                  <TableRow key={baris.status} className={baris.jumlah === 0 ? 'text-muted-foreground' : ''}>
                    <TableCell className="whitespace-normal">
                      <Link href={`/admin/pesanan?status=${baris.status}`} className="hover:underline">
                        {baris.label}
                      </Link>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatAngka(baris.jumlah)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatRupiah(baris.nilai)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell>
                    <Link href="/admin/pesanan" className="hover:underline">
                      Semua pesanan
                    </Link>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatAngka(totalPesanan)}</TableCell>
                  <TableCell />
                </TableRow>
              </TableFooter>
            </Table>
          </CardContent>
        </Card>

        {/* [AI] prompt: "Perbaiki BUG-31 agar daftar stok kritis di dashboard memakai stok tersedia dengan aturan yang sama seperti halaman bahan baku, dengan perubahan sekecil mungkin, lalu jalankan tsc, lint, dan build." */}
        {/*   Tugas 10 · Willy · BUG-31 */}
        <Card>
          <CardHeader>
            <CardTitle>Bahan stok kritis</CardTitle>
            <CardDescription>
              {stokKritis.jumlah > BATAS_DAFTAR_BAHAN
                ? `${BATAS_DAFTAR_BAHAN} bahan paling kritis dari ${formatAngka(stokKritis.jumlah)}. `
                : ''}
              Bahan aktif yang stok tersedianya (stok dikurangi kebutuhan pesanan terkonfirmasi) sama dengan atau di
              bawah minimum.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {stokKritis.daftar.length === 0 ? (
              <p className="text-sm text-muted-foreground">Semua stok tersedia bahan aktif di atas minimum.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Bahan</TableHead>
                    <TableHead className="text-right">Tersedia</TableHead>
                    <TableHead className="text-right">Minimum</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stokKritis.daftar.map((bahan) => (
                    <TableRow key={bahan.idBahan}>
                      <TableCell className="whitespace-normal font-medium">{bahan.namaBahan}</TableCell>
                      <TableCell className="text-right tabular-nums text-destructive">
                        {formatAngka(bahan.tersedia)} {bahan.satuan}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatAngka(bahan.stokMinimum)} {bahan.satuan}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            <Link href="/admin/bahan" className="mt-3 inline-block text-sm text-primary hover:underline">
              Buka daftar bahan baku
            </Link>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6 max-w-xl">
        <CardHeader>
          <CardTitle>Cek koneksi basis data</CardTitle>
          <CardDescription>Jumlah baris di 13 tabel hasil Tugas 6.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tabel</TableHead>
                <TableHead className="hidden sm:table-cell">Modul</TableHead>
                <TableHead className="text-right">Jumlah baris</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {daftarJumlah.map((baris) => (
                <TableRow key={baris.nama}>
                  <TableCell className="font-medium">{baris.nama}</TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">{baris.modul}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatAngka(baris.jumlah)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
