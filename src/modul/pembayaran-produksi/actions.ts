'use server';

import { and, desc, eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { ambilPenggunaSementara } from '@/lib/auth';
import { db, type Transaksi } from '@/lib/db';
import { GalatAplikasi, terjemahkanGalatDb } from '@/lib/db/galat';
import { bahanBaku, riwayatStok } from '@/lib/db/skema';
import { formatAngka } from '@/lib/util/format-angka';
import type { HasilAksi } from '@/lib/util/hasil-aksi';
import { ubahStokBahan } from '@/modul/inventori-pembelian/stok';
import { catatMutasiStok } from './stok';
import {
  buatKeteranganBatal,
  formatSelisihDariMili,
  hitungSelisihMili,
  jumlahBertanda,
  PESAN_PENYESUAIAN_TERKUNCI,
  skemaPenyesuaian,
  skemaUbahPenyesuaian,
  sudahBarisPembatalan,
  ubahKeIdRiwayat,
} from './validasi';

// [AI] prompt: "Lanjutkan ke LANGKAH 3 sesuai panduan project: implementasikan catatMutasiStok, buat Server Action pada actions.ts, form penyesuaian stok, dan halaman /dapur/stok/penyesuaian/baru secara transaksional serta cegah stok negatif."
//   Tugas 7 · Adelio
// Pesan ramah bila constraint PostgreSQL menolak data penyesuaian stok.
const PESAN_CONSTRAINT = {
  ck_bahan_stok: 'Stok bahan tidak mencukupi untuk pengurangan ini.',
  ck_riwayat_jumlah: 'Jumlah penyesuaian tidak boleh nol.',
  ck_riwayat_sumber: 'Keterangan wajib diisi untuk penyesuaian stok.',
  fk_riwayat_bahan: 'Bahan baku tidak ditemukan.',
  fk_riwayat_dicatat_oleh: 'Akun staf dapur tidak ditemukan.',
};

// [AI] prompt: "Lanjutkan ke LANGKAH 3 sesuai panduan project: implementasikan catatMutasiStok, buat Server Action pada actions.ts, form penyesuaian stok, dan halaman /dapur/stok/penyesuaian/baru secara transaksional serta cegah stok negatif."
//   Tugas 7 · Adelio
// Isian mentah form dikembalikan ke browser saat validasi gagal agar pengguna tidak mengetik ulang.
function ambilIsianForm(formData: FormData): Record<string, string> {
  return {
    idBahan: String(formData.get('idBahan') ?? ''),
    arah: String(formData.get('arah') ?? ''),
    jumlah: String(formData.get('jumlah') ?? ''),
    keterangan: String(formData.get('keterangan') ?? ''),
  };
}

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
// Helper transaksi bersama: mengambil baris penyesuaian, mengunci baris bahan_baku dengan FOR UPDATE,
// lalu memastikan baris itu masih mutasi stok terakhir untuk bahannya.
async function kunciBahanDanCekRiwayat(tx: Transaksi, idRiwayat: number) {
  // Di sini hanya dicari bahannya; jumlah dibaca setelah bahan dikunci.
  const [sasaran] = await tx
    .select({ idBahan: riwayatStok.idBahan })
    .from(riwayatStok)
    .where(
      and(
        eq(riwayatStok.idRiwayat, idRiwayat),
        eq(riwayatStok.jenis, 'penyesuaian'),
      ),
    )
    .limit(1);

  if (!sasaran) {
    throw new GalatAplikasi(
      'RIWAYAT_TIDAK_ADA',
      'Data penyesuaian stok tidak ditemukan.',
    );
  }

  // Kunci baris bahan_baku lebih dulu agar dua permintaan bersamaan (misal batal ganda)
  // berjalan berurutan sebelum memeriksa baris terakhir atau stok.
  const [bahan] = await tx
    .select({
      idBahan: bahanBaku.idBahan,
      namaBahan: bahanBaku.namaBahan,
      satuan: bahanBaku.satuan,
      stokSaatIni: bahanBaku.stokSaatIni,
      statusAktif: bahanBaku.statusAktif,
    })
    .from(bahanBaku)
    .where(eq(bahanBaku.idBahan, sasaran.idBahan))
    .for('update')
    .limit(1);

  if (!bahan) {
    throw new GalatAplikasi('BAHAN_TIDAK_ADA', 'Bahan baku tidak ditemukan.');
  }

  // [AI] prompt: "Batasi ubah dan hapus hanya untuk penyesuaian terakhir tiap bahan, baik di daftar riwayat maupun di server."
  // stok_sesudah membentuk rantai per bahan, jadi mengubah baris lama membuat baris sesudahnya salah.
  // Diperiksa SETELAH bahan dikunci agar tidak ada mutasi lain yang menyusul di antaranya.
  // [AI] prompt: "Perbaiki ubahPenyesuaian agar mengubah baris penyesuaian terakhir secara langsung dan menyesuaikan stok dengan selisihnya dalam satu transaksi."
  // Jumlah lama ikut dibaca di sini, sebab staf lain bisa saja baru mengubahnya saat kita menunggu kunci.
  const [riwayat] = await tx
    .select({
      idRiwayat: riwayatStok.idRiwayat,
      idBahan: riwayatStok.idBahan,
      jumlah: riwayatStok.jumlah,
      stokSesudah: riwayatStok.stokSesudah,
      keterangan: riwayatStok.keterangan,
    })
    .from(riwayatStok)
    .where(eq(riwayatStok.idBahan, sasaran.idBahan))
    .orderBy(desc(riwayatStok.waktu), desc(riwayatStok.idRiwayat))
    .limit(1);

  if (riwayat?.idRiwayat !== idRiwayat) {
    throw new GalatAplikasi('BUKAN_TERAKHIR', PESAN_PENYESUAIAN_TERKUNCI);
  }

  return { riwayat, bahan };
}

// [AI] prompt: "Lanjutkan ke LANGKAH 3 sesuai panduan project: implementasikan catatMutasiStok, buat Server Action pada actions.ts, form penyesuaian stok, dan halaman /dapur/stok/penyesuaian/baru secara transaksional serta cegah stok negatif."
//   Tugas 7 · Adelio
// Mencatat penyesuaian stok baru dalam satu transaksi: cek bahan aktif & kecukupan stok,
// ubah bahan_baku.stok_saat_ini, lalu tulis baris baru di riwayat_stok.
export async function tambahPenyesuaian(
  _stateSebelum: HasilAksi,
  formData: FormData,
): Promise<HasilAksi> {
  const nilai = ambilIsianForm(formData);
  const hasil = skemaPenyesuaian.safeParse(nilai);

  if (!hasil.success) {
    return {
      berhasil: false,
      pesan: 'Periksa kembali isian yang ditandai.',
      galat: z.flattenError(hasil.error).fieldErrors,
      nilai,
    };
  }

  try {
    // SEMENTARA sampai Auth.js dipasang di Tugas 8: memakai staf dapur aktif pertama.
    const staf = await ambilPenggunaSementara('staf_dapur');
    const selisih = jumlahBertanda(hasil.data.arah, hasil.data.jumlah);

    await db.transaction(async (tx) => {
      // Kunci baris bahan selama transaksi agar pengecekan status aktif dan stok tidak berbenturan.
      const [bahan] = await tx
        .select({
          idBahan: bahanBaku.idBahan,
          namaBahan: bahanBaku.namaBahan,
          satuan: bahanBaku.satuan,
          stokSaatIni: bahanBaku.stokSaatIni,
          statusAktif: bahanBaku.statusAktif,
        })
        .from(bahanBaku)
        .where(eq(bahanBaku.idBahan, hasil.data.idBahan))
        .for('update')
        .limit(1);

      if (!bahan) {
        throw new GalatAplikasi('BAHAN_TIDAK_ADA', 'Bahan baku tidak ditemukan.');
      }

      if (!bahan.statusAktif) {
        throw new GalatAplikasi(
          'BAHAN_NONAKTIF',
          `Bahan "${bahan.namaBahan}" sudah nonaktif sehingga tidak bisa disesuaikan.`,
        );
      }

      if (
        hasil.data.arah === 'kurangi' &&
        Number(bahan.stokSaatIni) < hasil.data.jumlah
      ) {
        throw new GalatAplikasi(
          'STOK_KURANG',
          `Stok ${bahan.namaBahan} saat ini (${formatAngka(bahan.stokSaatIni)} ${bahan.satuan}) tidak cukup untuk dikurangi ${formatAngka(hasil.data.jumlah)} ${bahan.satuan}.`,
        );
      }

      await catatMutasiStok(tx, hasil.data.idBahan, selisih, 'penyesuaian', {
        dicatatOleh: staf.idPengguna,
        keterangan: hasil.data.keterangan,
      });
    });
  } catch (e) {
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT),
      nilai,
    };
  }

  // redirect() bekerja dengan melempar error khusus, jadi dipanggil di luar try/catch.
  revalidatePath('/dapur/stok');
  revalidatePath('/admin/bahan');
  redirect('/dapur/stok?pesan=ditambah');
}

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
// [AI] prompt: "Perbaiki ubahPenyesuaian agar mengubah baris penyesuaian terakhir secara langsung dan menyesuaikan stok dengan selisihnya dalam satu transaksi."
// Mengubah penyesuaian terakhir langsung di barisnya:
// - idBahan tetap milik baris awal (tidak membaca idBahan dari form).
// - Stok bahan digeser sebesar selisih jumlah baru - jumlah lama, bukan sebesar jumlah baru.
// - waktu dan dicatat_oleh tidak diubah, karena keduanya mencatat kejadian aslinya.
export async function ubahPenyesuaian(
  idRiwayat: number,
  _stateSebelum: HasilAksi,
  formData: FormData,
): Promise<HasilAksi> {
  const nilai = {
    arah: String(formData.get('arah') ?? ''),
    jumlah: String(formData.get('jumlah') ?? ''),
    keterangan: String(formData.get('keterangan') ?? ''),
  };

  const id = ubahKeIdRiwayat(idRiwayat);
  if (id === null) {
    return {
      berhasil: false,
      pesan: 'Data penyesuaian stok tidak ditemukan.',
      nilai,
    };
  }

  const hasil = skemaUbahPenyesuaian.safeParse(nilai);
  if (!hasil.success) {
    return {
      berhasil: false,
      pesan: 'Periksa kembali isian yang ditandai.',
      galat: z.flattenError(hasil.error).fieldErrors,
      nilai,
    };
  }

  try {
    await db.transaction(async (tx) => {
      const { riwayat, bahan } = await kunciBahanDanCekRiwayat(tx, id);

      if (sudahBarisPembatalan(riwayat.keterangan)) {
        throw new GalatAplikasi(
          'TIDAK_BISA_DIUBAH',
          'Baris pembatalan tidak dapat diubah.',
        );
      }

      const selisihMili = hitungSelisihMili(
        riwayat.jumlah,
        hasil.data.arah,
        hasil.data.jumlah,
      );

      let stokSesudah = riwayat.stokSesudah;

      // Selisih nol berarti hanya keterangan yang berubah, jadi stok tidak disentuh.
      if (selisihMili !== 0) {
        if (!bahan.statusAktif) {
          throw new GalatAplikasi(
            'BAHAN_NONAKTIF',
            `Bahan "${bahan.namaBahan}" sudah nonaktif sehingga stoknya tidak bisa dikoreksi.`,
          );
        }

        const stokMili = Math.round(Number(bahan.stokSaatIni) * 1000);
        if (stokMili + selisihMili < 0) {
          const kurang = formatSelisihDariMili(Math.abs(selisihMili));
          throw new GalatAplikasi(
            'STOK_KURANG',
            `Stok ${bahan.namaBahan} saat ini (${formatAngka(bahan.stokSaatIni)} ${bahan.satuan}) tidak cukup untuk dikoreksi sebesar -${formatAngka(kurang)} ${bahan.satuan}.`,
          );
        }

        stokSesudah = await ubahStokBahan(
          tx,
          riwayat.idBahan,
          formatSelisihDariMili(selisihMili),
        );
      }

      await tx
        .update(riwayatStok)
        .set({
          jumlah: jumlahBertanda(hasil.data.arah, hasil.data.jumlah),
          stokSesudah,
          keterangan: hasil.data.keterangan,
        })
        .where(eq(riwayatStok.idRiwayat, id));
    });
  } catch (e) {
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT),
      nilai,
    };
  }

  revalidatePath('/dapur/stok');
  revalidatePath('/admin/bahan');
  redirect('/dapur/stok?pesan=diubah');
}

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
// Membatalkan penyesuaian stok tanpa DELETE: mencatat mutasi pembalik sebesar negatif jumlah awal
// dalam satu transaksi yang mengunci bahan_baku terlebih dahulu.
export async function batalkanPenyesuaian(
  idRiwayat: number,
): Promise<HasilAksi> {
  const id = ubahKeIdRiwayat(idRiwayat);
  if (id === null) {
    return { berhasil: false, pesan: 'Data penyesuaian stok tidak ditemukan.' };
  }

  try {
    const staf = await ambilPenggunaSementara('staf_dapur');

    await db.transaction(async (tx) => {
      const { riwayat, bahan } = await kunciBahanDanCekRiwayat(tx, id);

      if (sudahBarisPembatalan(riwayat.keterangan)) {
        throw new GalatAplikasi(
          'TIDAK_BISA_DIBATALKAN',
          'Baris pembatalan tidak dapat dibatalkan ulang.',
        );
      }

      if (!bahan.statusAktif) {
        throw new GalatAplikasi(
          'BAHAN_NONAKTIF',
          `Bahan "${bahan.namaBahan}" sudah nonaktif sehingga penyesuaian tidak dapat dibatalkan.`,
        );
      }

      const selisihPembalikMili = -Math.round(Number(riwayat.jumlah) * 1000);
      const stokMili = Math.round(Number(bahan.stokSaatIni) * 1000);
      if (stokMili + selisihPembalikMili < 0) {
        const perlu = formatSelisihDariMili(Math.abs(selisihPembalikMili));
        throw new GalatAplikasi(
          'STOK_KURANG',
          `Pembatalan membutuhkan pengurangan ${formatAngka(perlu)} ${bahan.satuan}, sedangkan stok ${bahan.namaBahan} saat ini hanya ${formatAngka(bahan.stokSaatIni)} ${bahan.satuan}.`,
        );
      }

      const selisihPembalik = formatSelisihDariMili(selisihPembalikMili);
      await catatMutasiStok(
        tx,
        riwayat.idBahan,
        selisihPembalik,
        'penyesuaian',
        {
          dicatatOleh: staf.idPengguna,
          keterangan: buatKeteranganBatal(id, riwayat.keterangan),
        },
      );
    });
  } catch (e) {
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT),
    };
  }

  revalidatePath('/dapur/stok');
  revalidatePath('/admin/bahan');
  return {
    berhasil: true,
    pesan: 'Penyesuaian dibatalkan dan mutasi pembalik telah dicatat.',
  };
}
