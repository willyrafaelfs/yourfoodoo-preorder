import 'server-only';
import { and, asc, desc, eq, like } from 'drizzle-orm';
import { db } from '@/lib/db';
import { bahanBaku, pengguna, riwayatStok } from '@/lib/db/skema';
import { AWALAN_BATAL } from './validasi';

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

// [AI] prompt: "Lanjutkan ke LANGKAH 2 sesuai panduan AGENTS.md dan docs/POLA-CRUD.md: buat query pembaca stok bahan dan riwayat penyesuaian stok di src/modul/pembayaran-produksi/queries.ts serta halaman daftar W-21 di /dapur/stok."
//   Tugas 7 · Adelio
// Mengambil riwayat mutasi bertipe 'penyesuaian' beserta nama bahan dan pencatatnya (urutan terbaru dulu).
export async function ambilDaftarPenyesuaian() {
  return db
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
    .where(eq(riwayatStok.jenis, 'penyesuaian'))
    .orderBy(desc(riwayatStok.waktu), desc(riwayatStok.idRiwayat));
}

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
// Membaca satu baris riwayat penyesuaian beserta info bahan dan status apakah sudah pernah dibatalkan.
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

  const [pembatal] = await db
    .select({ idRiwayat: riwayatStok.idRiwayat })
    .from(riwayatStok)
    .where(
      and(
        eq(riwayatStok.idBahan, baris.idBahan),
        eq(riwayatStok.jenis, 'penyesuaian'),
        like(riwayatStok.keterangan, `${AWALAN_BATAL}${idRiwayat}] %`),
      ),
    )
    .limit(1);

  return {
    ...baris,
    sudahDibatalkan: !!pembatal,
  };
}
