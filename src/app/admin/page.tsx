import { count } from 'drizzle-orm';
import type { PgTable } from 'drizzle-orm/pg-core';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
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

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
export const metadata = { title: 'Dashboard' };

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

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// [AI] prompt: "Buat wajibPeran dan wajibPeranApi sesuai kontrak, proxy.ts yang menyaring /admin dan /dapur tanpa cookie sesi, halaman /tidak-berhak, tombol keluar dan nama pengguna di layout, lalu pasang wajibPeran di setiap halaman dan aksi modul Pengeluaran."
//   Tugas 8 · Willy
// Placeholder W-07. Kartu "Cek koneksi basis data" adalah bukti fondasi tersambung ke basis data Tugas 6.
export default async function HalamanDashboard() {
  await wajibPeran('admin');

  let daftarJumlah: Awaited<ReturnType<typeof ambilJumlahBarisTabel>> = [];
  let adaGalat = false;
  try {
    daftarJumlah = await ambilJumlahBarisTabel();
  } catch (e) {
    console.error('[cek koneksi basis data]', e);
    adaGalat = true;
  }

  return (
    <>
      <JudulHalaman
        judul="Dashboard"
        deskripsi="Dashboard (W-07) dibangun oleh modul Akun, Keuangan & Laporan."
      />

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Cek koneksi basis data</CardTitle>
          <CardDescription>Jumlah baris di 13 tabel hasil Tugas 6.</CardDescription>
        </CardHeader>
        <CardContent>
          {adaGalat ? (
            <Alert variant="destructive">
              <AlertTitle>Basis data tidak dapat dihubungi</AlertTitle>
              <AlertDescription>
                Pastikan PostgreSQL menyala dan DATABASE_URL di .env.local sudah benar, lalu muat ulang halaman.
              </AlertDescription>
            </Alert>
          ) : (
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
          )}
        </CardContent>
      </Card>
    </>
  );
}
