'use server';

import { and, desc, eq, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { wajibPelangganLengkap, wajibPeran } from '@/lib/auth';
import { db, type Transaksi } from '@/lib/db';
import { GalatAplikasi, terjemahkanGalatDb } from '@/lib/db/galat';
import { bahanBaku, pembayaran, pesanan, riwayatStok } from '@/lib/db/skema';
import { formatAngka } from '@/lib/util/format-angka';
import { catatGalat } from '@/lib/log';
import { formatRupiah } from '@/lib/util/format-rupiah';
import type { HasilAksi } from '@/lib/util/hasil-aksi';
import { ubahStokBahan } from '@/modul/inventori-pembelian/stok';
import { isiOngkirPesanan, ubahStatusPesanan, type StatusPesanan } from '@/modul/katalog-pesanan/status-pesanan';
import { hapusBukti, simpanBukti } from './bukti';
import { ambilKebutuhanBahan, ambilTagihanPesanan } from './queries';
import { catatMutasiStok } from './stok';
import {
  formatSelisihDariMili,
  hitungSelisihMili,
  jumlahBertanda,
  LABEL_JENIS_PEMBAYARAN,
  PESAN_PENYESUAIAN_TERKUNCI,
  skemaBatalAdmin,
  skemaKodePesanan,
  skemaOngkir,
  skemaPembayaran,
  skemaPenyesuaian,
  skemaUbahPenyesuaian,
  skemaVerifikasi,
  ubahKeIdPembayaran,
  ubahKeIdRiwayat,
  type DataPembayaran,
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

  // Kunci baris bahan_baku lebih dulu agar dua permintaan bersamaan (misal hapus ganda)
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
  // [AI] prompt: "Pasang wajibPeran di setiap halaman dan Server Action modul verifikasi dan stok dapur sesuai hak akses Tugas 5, isi dicatat_oleh dan diverifikasi_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-adelio.md."
  //   Tugas 8 · Adelio
  // Di luar try/catch karena redirect() melempar error khusus.
  const staf = await wajibPeran('staf_dapur');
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
        dicatatOleh: staf.idPengguna, // dari sesi, bukan dari form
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
  // [AI] prompt: "Pasang wajibPeran di setiap halaman dan Server Action modul verifikasi dan stok dapur sesuai hak akses Tugas 5, isi dicatat_oleh dan diverifikasi_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-adelio.md."
  //   Tugas 8 · Adelio
  await wajibPeran('staf_dapur');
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
// [AI] prompt: "Ganti fitur batalkan menjadi hapusPenyesuaian yang menghapus penyesuaian terakhir dan mengembalikan stok dalam satu transaksi."
// Menghapus penyesuaian terakhir dan mengembalikan stok seperti sebelum penyesuaian itu dicatat.
// Keduanya dalam satu transaksi: bila salah satu gagal, stok dan riwayat sama-sama tidak berubah.
export async function hapusPenyesuaian(idRiwayat: number): Promise<HasilAksi> {
  // [AI] prompt: "Pasang wajibPeran di setiap halaman dan Server Action modul verifikasi dan stok dapur sesuai hak akses Tugas 5, isi dicatat_oleh dan diverifikasi_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-adelio.md."
  //   Tugas 8 · Adelio
  await wajibPeran('staf_dapur');
  const id = ubahKeIdRiwayat(idRiwayat);
  if (id === null) {
    return { berhasil: false, pesan: 'Data penyesuaian stok tidak ditemukan.' };
  }

  try {
    await db.transaction(async (tx) => {
      const { riwayat, bahan } = await kunciBahanDanCekRiwayat(tx, id);

      if (!bahan.statusAktif) {
        throw new GalatAplikasi(
          'BAHAN_NONAKTIF',
          `Bahan "${bahan.namaBahan}" sudah nonaktif sehingga penyesuaiannya tidak bisa dihapus.`,
        );
      }

      // Kebalikan jumlah: pengurangan 3 dikembalikan dengan +3, penambahan 3 ditarik dengan -3.
      const selisihPembalikMili = -Math.round(Number(riwayat.jumlah) * 1000);
      const stokMili = Math.round(Number(bahan.stokSaatIni) * 1000);
      if (stokMili + selisihPembalikMili < 0) {
        const perlu = formatSelisihDariMili(Math.abs(selisihPembalikMili));
        throw new GalatAplikasi(
          'STOK_KURANG',
          `Menghapus penyesuaian ini mengurangi stok ${formatAngka(perlu)} ${bahan.satuan}, sedangkan stok ${bahan.namaBahan} saat ini hanya ${formatAngka(bahan.stokSaatIni)} ${bahan.satuan}.`,
        );
      }

      await ubahStokBahan(
        tx,
        riwayat.idBahan,
        formatSelisihDariMili(selisihPembalikMili),
      );
      await tx.delete(riwayatStok).where(eq(riwayatStok.idRiwayat, id));
    });
  } catch (e) {
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT),
    };
  }

  // Tidak redirect: hasilnya ditampilkan TombolHapus lewat toast.
  revalidatePath('/dapur/stok');
  revalidatePath('/admin/bahan');
  return {
    berhasil: true,
    pesan: 'Penyesuaian dihapus dan stok dikembalikan.',
  };
}

// [AI] prompt: "Buat halaman /admin/verifikasi/baru dan Server Action tambahPembayaran yang memvalidasi kode pesanan, jenis, dan nominal di server terhadap tagihan saat ini, lalu menyimpan pembayaran menunggu dan mengubah status pesanan lewat ubahStatusPesanan dalam satu transaksi."
//   Tugas 8 · Adelio
// Kode galat tagihan → nama isian, agar pesannya muncul tepat di bawah isian yang salah.
const KOLOM_GALAT_PEMBAYARAN: Record<string, string> = {
  PESANAN_TIDAK_ADA: 'kodePesanan',
  TAGIHAN_TIDAK_ADA: 'kodePesanan',
  JENIS_TIDAK_SESUAI: 'jenis',
  NOMINAL_TIDAK_SESUAI: 'nominal',
};

// [AI] prompt: "Buat halaman /admin/verifikasi/baru dan Server Action tambahPembayaran yang memvalidasi kode pesanan, jenis, dan nominal di server terhadap tagihan saat ini, lalu menyimpan pembayaran menunggu dan mengubah status pesanan lewat ubahStatusPesanan dalam satu transaksi."
//   Tugas 8 · Adelio
// Membandingkan laporan dengan tagihan saat ini. Jenis dan nominal dari form tidak dipercaya begitu saja:
// yang menentukan tetap hitungan server.
function pastikanSesuaiTagihan(
  laporan: DataPembayaran,
  rincian: Awaited<ReturnType<typeof ambilTagihanPesanan>>,
): NonNullable<typeof rincian> {
  if (!rincian) {
    throw new GalatAplikasi('PESANAN_TIDAK_ADA', `Pesanan ${laporan.kodePesanan} tidak ditemukan.`);
  }
  const { tagihan } = rincian;
  if (!tagihan) throw new GalatAplikasi('TAGIHAN_TIDAK_ADA', rincian.alasan);

  if (laporan.jenis !== tagihan.jenis) {
    throw new GalatAplikasi(
      'JENIS_TIDAK_SESUAI',
      `Tagihan pesanan ini sekarang ${LABEL_JENIS_PEMBAYARAN[tagihan.jenis]} sebesar ${formatRupiah(tagihan.nominal)}.`,
    );
  }

  if (laporan.nominal !== tagihan.nominal) {
    const asalNominal = {
      dp: `yaitu 50% dari ${formatRupiah(rincian.subtotal)}`,
      lunas: 'sama dengan total pesanan',
      pelunasan: `yaitu total ${formatRupiah(rincian.total)} dikurangi ${formatRupiah(rincian.sudahDibayar)} yang sudah dibayar`,
    };
    throw new GalatAplikasi(
      'NOMINAL_TIDAK_SESUAI',
      `Nominal ${LABEL_JENIS_PEMBAYARAN[tagihan.jenis]} harus ${formatRupiah(tagihan.nominal)}, ${asalNominal[tagihan.jenis]}.`,
    );
  }

  return rincian; // di sini pesanan pasti ada dan laporannya cocok
}

// [AI] prompt: "Buat halaman /admin/verifikasi/baru dan Server Action tambahPembayaran yang memvalidasi kode pesanan, jenis, dan nominal di server terhadap tagihan saat ini, lalu menyimpan pembayaran menunggu dan mengubah status pesanan lewat ubahStatusPesanan dalam satu transaksi."
//   Tugas 8 · Adelio
// Mencatat laporan bayar tunai, atau dari pelanggan yang tidak bisa mengunggah bukti. Pembayaran dan status pesanan disimpan dalam satu
// transaksi: bila salah satu gagal, keduanya batal.
export async function tambahPembayaran(_stateSebelum: HasilAksi, formData: FormData): Promise<HasilAksi> {
  await wajibPeran('admin'); // di luar try/catch karena redirect() melempar error khusus

  const nilai = {
    kodePesanan: String(formData.get('kodePesanan') ?? ''),
    jenis: String(formData.get('jenis') ?? ''),
    nominal: String(formData.get('nominal') ?? ''),
  };
  const hasil = skemaPembayaran.safeParse(nilai);
  if (!hasil.success) {
    return {
      berhasil: false,
      pesan: 'Periksa kembali isian yang ditandai.',
      galat: z.flattenError(hasil.error).fieldErrors,
      nilai,
    };
  }
  const laporan = hasil.data;

  try {
    await db.transaction(async (tx) => {
      // Setara SQL: SELECT id_pesanan FROM pesanan WHERE kode_pesanan = $1 FOR UPDATE;
      // Kuncinya membuat dua laporan bersamaan untuk pesanan yang sama antre, sehingga yang kedua
      // sudah melihat laporan pertama dan ditolak.
      await tx
        .select({ idPesanan: pesanan.idPesanan })
        .from(pesanan)
        .where(eq(pesanan.kodePesanan, laporan.kodePesanan))
        .for('update');

      // Tagihan dihitung SETELAH pesanan dikunci, jadi tidak bisa berubah sampai transaksi selesai.
      const rincian = await ambilTagihanPesanan(laporan.kodePesanan, tx);
      const { idPesanan } = pastikanSesuaiTagihan(laporan, rincian);

      // Setara SQL: INSERT INTO pembayaran (id_pesanan, jenis, nominal) VALUES ($1, $2, $3);
      // waktu_lapor dan status_verifikasi ('menunggu') diisi nilai bawaan basis data.
      await tx.insert(pembayaran).values({
        idPesanan,
        jenis: laporan.jenis,
        nominal: String(laporan.nominal), // kolom NUMERIC dikirim sebagai string
      });

      // Pelunasan tidak mengubah status: pesanannya sudah terkonfirmasi dan produksi tetap berjalan.
      if (laporan.jenis !== 'pelunasan') {
        await ubahStatusPesanan(tx, idPesanan, 'menunggu_verifikasi');
      }
    });
  } catch (e) {
    const pesan = terjemahkanGalatDb(e);
    const kolom = e instanceof GalatAplikasi ? KOLOM_GALAT_PEMBAYARAN[e.kode] : undefined;
    return kolom
      ? { berhasil: false, pesan: 'Periksa kembali isian yang ditandai.', galat: { [kolom]: [pesan] }, nilai }
      : { berhasil: false, pesan, nilai };
  }

  revalidatePath('/admin/verifikasi');
  redirect('/admin/verifikasi?pesan=ditambah');
}

// [AI] prompt: "Buat halaman /admin/verifikasi/[id] dengan pilihan terima atau tolak beserta catatan, Server Action verifikasiPembayaran yang mengubah status pembayaran dan pesanan dalam satu transaksi, serta aksi hapus untuk laporan yang masih menunggu."
//   Tugas 8 · Adelio
// Dipakai verifikasi dan hapus. Baris pembayaran dan pesanannya dikunci sampai transaksi selesai, jadi bila
// dua admin memproses laporan yang sama, yang kedua menunggu lalu melihat hasil yang pertama.
async function kunciPembayaran(tx: Transaksi, idPembayaran: number) {
  // Setara SQL: SELECT ... FROM pembayaran b JOIN pesanan ps ON b.id_pesanan = ps.id_pesanan
  //             WHERE b.id_pembayaran = $1 FOR UPDATE;
  const [baris] = await tx
    .select({
      idPesanan: pembayaran.idPesanan,
      jenis: pembayaran.jenis,
      statusVerifikasi: pembayaran.statusVerifikasi,
      statusPesanan: pesanan.statusPesanan,
    })
    .from(pembayaran)
    .innerJoin(pesanan, eq(pembayaran.idPesanan, pesanan.idPesanan))
    .where(eq(pembayaran.idPembayaran, idPembayaran))
    .for('update');

  if (!baris) throw new GalatAplikasi('PEMBAYARAN_TIDAK_ADA', 'Data pembayaran tidak ditemukan.');
  return { ...baris, statusPesanan: baris.statusPesanan as StatusPesanan };
}

// [AI] prompt: "Buat halaman /admin/verifikasi/[id] dengan pilihan terima atau tolak beserta catatan, Server Action verifikasiPembayaran yang mengubah status pembayaran dan pesanan dalam satu transaksi, serta aksi hapus untuk laporan yang masih menunggu."
//   Tugas 8 · Adelio
// Laporan DP atau lunas yang ditolak atau dihapus membuat pesanan kembali menunggu pembayaran.
// Pelunasan tidak, karena pesanannya sudah terkonfirmasi. Pesanan yang sudah dibatalkan juga dibiarkan,
// supaya laporannya tetap bisa ditolak atau dihapus.
async function kembalikanPesanan(tx: Transaksi, laporan: Awaited<ReturnType<typeof kunciPembayaran>>) {
  if (laporan.jenis !== 'pelunasan' && laporan.statusPesanan === 'menunggu_verifikasi') {
    await ubahStatusPesanan(tx, laporan.idPesanan, 'menunggu_pembayaran');
  }
}

// [AI] prompt: "Buat halaman /admin/verifikasi/[id] dengan pilihan terima atau tolak beserta catatan, Server Action verifikasiPembayaran yang mengubah status pembayaran dan pesanan dalam satu transaksi, serta aksi hapus untuk laporan yang masih menunggu."
//   Tugas 8 · Adelio
// Menerima atau menolak laporan bayar. Status pembayaran dan status pesanan berubah dalam satu transaksi.
export async function verifikasiPembayaran(
  idPembayaran: number,
  _stateSebelum: HasilAksi,
  formData: FormData,
): Promise<HasilAksi> {
  const admin = await wajibPeran('admin');

  const nilai = {
    keputusan: String(formData.get('keputusan') ?? ''),
    catatan: String(formData.get('catatan') ?? ''),
  };
  const id = ubahKeIdPembayaran(idPembayaran);
  if (id === null) return { berhasil: false, pesan: 'Data pembayaran tidak ditemukan.', nilai };

  const hasil = skemaVerifikasi.safeParse(nilai);
  if (!hasil.success) {
    return {
      berhasil: false,
      pesan: 'Periksa kembali isian yang ditandai.',
      galat: z.flattenError(hasil.error).fieldErrors,
      nilai,
    };
  }
  const sudahDiterima = hasil.data.keputusan === 'terima';

  try {
    await db.transaction(async (tx) => {
      const laporan = await kunciPembayaran(tx, id);
      if (laporan.statusVerifikasi !== 'menunggu') {
        throw new GalatAplikasi('SUDAH_DIVERIFIKASI', 'Pembayaran ini sudah diverifikasi sebelumnya.');
      }
      if (sudahDiterima && laporan.statusPesanan === 'dibatalkan') {
        throw new GalatAplikasi(
          'PESANAN_DIBATALKAN',
          'Pesanan sudah dibatalkan, jadi pembayarannya tidak bisa diterima. Tolak laporan ini dengan catatan.',
        );
      }

      // Setara SQL: UPDATE pembayaran SET status_verifikasi = $1, diverifikasi_oleh = $2,
      //             waktu_verifikasi = now(), catatan = $3 WHERE id_pembayaran = $4;
      await tx
        .update(pembayaran)
        .set({
          statusVerifikasi: sudahDiterima ? 'diterima' : 'ditolak',
          diverifikasiOleh: admin.idPengguna, // dari sesi, bukan dari form
          waktuVerifikasi: sql`now()`,
          // Drizzle melewati kolom undefined: catatan lama tidak terhapus bila admin tidak menulis apa-apa.
          catatan: hasil.data.catatan || undefined,
        })
        .where(eq(pembayaran.idPembayaran, id));

      if (!sudahDiterima) {
        await kembalikanPesanan(tx, laporan);
      } else if (laporan.jenis === 'pelunasan') {
        // Status pesanan tetap; yang berubah hanya status pembayarannya.
        await ubahStatusPesanan(tx, laporan.idPesanan, laporan.statusPesanan, { statusPembayaran: 'lunas' });
      } else {
        await ubahStatusPesanan(tx, laporan.idPesanan, 'terkonfirmasi', {
          statusPembayaran: laporan.jenis === 'dp' ? 'dp' : 'lunas',
        });
      }
    });
  } catch (e) {
    return { berhasil: false, pesan: terjemahkanGalatDb(e), nilai };
  }

  revalidatePath('/admin/verifikasi');
  redirect('/admin/verifikasi?pesan=status');
}

// [AI] prompt: "Buat halaman /admin/verifikasi/[id] dengan pilihan terima atau tolak beserta catatan, Server Action verifikasiPembayaran yang mengubah status pembayaran dan pesanan dalam satu transaksi, serta aksi hapus untuk laporan yang masih menunggu."
//   Tugas 8 · Adelio
// Hanya untuk laporan salah input yang masih menunggu. Pembayaran yang sudah diverifikasi adalah catatan uang,
// jadi tidak boleh hilang.
// [AI] prompt: "Tampilkan gambar bukti transfer di komponen RincianPembayaran dengan tautan ukuran penuh, hapus berkasnya saat laporan dihapus admin, dan sesuaikan teks halaman verifikasi yang masih menyebut bukti dikirim lewat WhatsApp."
//   Revisi dosen · Willy
// Berkas buktinya ikut dihapus, tetapi SETELAH transaksi berhasil: bila transaksi batal, laporan masih ada
// dan gambarnya masih dibutuhkan.
export async function hapusPembayaran(idPembayaran: number): Promise<HasilAksi> {
  await wajibPeran('admin');

  const id = ubahKeIdPembayaran(idPembayaran);
  if (id === null) return { berhasil: false, pesan: 'Data pembayaran tidak ditemukan.' };

  let bukti: string | null = null;
  try {
    await db.transaction(async (tx) => {
      const laporan = await kunciPembayaran(tx, id);
      if (laporan.statusVerifikasi !== 'menunggu') {
        throw new GalatAplikasi(
          'SUDAH_DIVERIFIKASI',
          'Pembayaran yang sudah diverifikasi tidak bisa dihapus.',
        );
      }
      // Setara SQL: DELETE FROM pembayaran WHERE id_pembayaran = $1 RETURNING bukti;
      const [terhapus] = await tx
        .delete(pembayaran)
        .where(eq(pembayaran.idPembayaran, id))
        .returning({ bukti: pembayaran.bukti });
      bukti = terhapus.bukti;
      await kembalikanPesanan(tx, laporan);
    });
  } catch (e) {
    return { berhasil: false, pesan: terjemahkanGalatDb(e) };
  }

  await hapusBukti(bukti);

  // Tidak redirect: hasilnya ditampilkan TombolHapus lewat toast.
  revalidatePath('/admin/verifikasi');
  return { berhasil: true, pesan: 'Laporan bayar dihapus.' };
}

// [AI] prompt: "Jadikan bagian pembayaran di halaman detail pesanan pelanggan sebuah kartu di posisi paling atas yang menampilkan kode pesanan, nominal, rekening toko, dan batas bayar dengan tombol salin, lalu ganti tombol kirim bukti via WhatsApp dengan form unggah bukti yang mencatat laporan pembayaran."
//   Revisi dosen · Willy
// Pelanggan mengunggah gambar bukti transfer. Yang diterima dari form HANYA berkasnya: jenis dan nominal
// dihitung server dari tagihan pesanan. Laporannya berstatus 'menunggu' sampai diperiksa admin.
// Urutan: periksa dan simpan berkas → transaksi. Bila transaksi gagal, berkasnya dihapus lagi.
export async function laporkanPembayaran(
  kodePesanan: string,
  _stateSebelum: HasilAksi,
  formData: FormData,
): Promise<HasilAksi> {
  const pelanggan = await wajibPelangganLengkap(`/pesanan/${kodePesanan}`);

  const kode = skemaKodePesanan.safeParse(kodePesanan);
  if (!kode.success) return { berhasil: false, pesan: 'Pesanan tidak ditemukan.' };

  const berkas = formData.get('bukti');
  if (!(berkas instanceof File)) return { berhasil: false, pesan: 'Pilih gambar bukti transfer.' };

  let bukti: string;
  try {
    bukti = await simpanBukti(berkas);
  } catch (e) {
    return { berhasil: false, pesan: terjemahkanGalatDb(e) };
  }

  try {
    await db.transaction(async (tx) => {
      // 1. Kunci pesanan milik pelanggan ini. Dua kiriman bersamaan antre di sini, jadi yang kedua
      //    sudah melihat laporan 'menunggu' milik yang pertama dan ditolak.
      const [kunci] = await tx
        .select({
          idPesanan: pesanan.idPesanan,
          statusPesanan: pesanan.statusPesanan,
          sudahLewatBatasBayar: sql<boolean>`${pesanan.batasBayar} < now()`,
        })
        .from(pesanan)
        .where(and(eq(pesanan.kodePesanan, kode.data), eq(pesanan.idPelanggan, pelanggan.idPengguna)))
        .for('update');
      if (!kunci) throw new GalatAplikasi('PESANAN_TIDAK_ADA', 'Pesanan tidak ditemukan.');

      // 2. Satu pesanan hanya boleh punya satu laporan yang menunggu.
      const [sudahAda] = await tx
        .select({ idPembayaran: pembayaran.idPembayaran })
        .from(pembayaran)
        .where(and(eq(pembayaran.idPesanan, kunci.idPesanan), eq(pembayaran.statusVerifikasi, 'menunggu')))
        .limit(1);
      if (sudahAda) {
        throw new GalatAplikasi('SUDAH_DILAPORKAN', 'Bukti sudah dikirim dan menunggu verifikasi admin.');
      }

      // 3. Hitung ulang tagihan SETELAH pesanan dikunci, lalu simpan laporan beserta nama berkasnya.
      if (kunci.statusPesanan === 'menunggu_pembayaran' && kunci.sudahLewatBatasBayar) {
        throw new GalatAplikasi('PESANAN_KEDALUWARSA', 'Pesanan kedaluwarsa, silakan pesan ulang.');
      }
      const rincian = await ambilTagihanPesanan(kode.data, tx);
      if (!rincian?.tagihan) throw new GalatAplikasi('TIDAK_ADA_TAGIHAN', rincian?.alasan ?? 'Pesanan tidak ditemukan.');
      const { jenis, nominal } = rincian.tagihan;

      await tx.insert(pembayaran).values({ idPesanan: kunci.idPesanan, jenis, nominal: String(nominal), bukti });
      // Pelunasan tidak mengubah status: pesanannya sudah terkonfirmasi dan produksi tetap berjalan.
      if (jenis !== 'pelunasan') {
        await ubahStatusPesanan(tx, kunci.idPesanan, 'menunggu_verifikasi');
      }
    });
  } catch (e) {
    await hapusBukti(bukti);
    return { berhasil: false, pesan: terjemahkanGalatDb(e) };
  }

  revalidatePath(`/pesanan/${kode.data}`);
  revalidatePath('/admin/verifikasi');
  return { berhasil: true, pesan: 'Bukti terkirim dan menunggu verifikasi admin.' };
}

// [AI] prompt: "Buat halaman /pesanan/[kode] untuk pelanggan pemiliknya yang menampilkan rincian, status, tagihan, dan rekening toko, beserta tombol Kirim bukti via WA yang mencatat pembayaran menunggu verifikasi lalu membuka wa.me berisi kode pesanan dan nominal, serta tombol batalkan untuk pesanan yang belum dibayar."
//   Tugas 9 · Adelio
// Pelanggan membatalkan pesanannya sendiri, hanya selama belum dibayar. Setelah itu pembatalan lewat admin (AB-06).
export async function batalkanPesananSaya(kodePesanan: string): Promise<HasilAksi> {
  const pelanggan = await wajibPeran('pelanggan');

  const kode = skemaKodePesanan.safeParse(kodePesanan);
  if (!kode.success) return { berhasil: false, pesan: 'Pesanan tidak ditemukan.' };

  try {
    await db.transaction(async (tx) => {
      const [kunci] = await tx
        .select({ idPesanan: pesanan.idPesanan, statusPesanan: pesanan.statusPesanan })
        .from(pesanan)
        .where(and(eq(pesanan.kodePesanan, kode.data), eq(pesanan.idPelanggan, pelanggan.idPengguna)))
        .for('update');
      if (!kunci) throw new GalatAplikasi('PESANAN_TIDAK_ADA', 'Pesanan tidak ditemukan.');
      if (kunci.statusPesanan !== 'menunggu_pembayaran') {
        throw new GalatAplikasi('BATAL_DITOLAK', 'Pesanan hanya bisa dibatalkan sebelum dibayar. Hubungi admin bila perlu.');
      }
      await ubahStatusPesanan(tx, kunci.idPesanan, 'dibatalkan', { alasanBatal: 'Dibatalkan pelanggan' });
    });
  } catch (e) {
    return { berhasil: false, pesan: terjemahkanGalatDb(e) };
  }

  revalidatePath(`/pesanan/${kode.data}`);
  revalidatePath('/pesanan');
  return { berhasil: true, pesan: 'Pesanan dibatalkan.' };
}

// [AI] prompt: "Tambahkan aksi admin di detail pesanan untuk mengisi ongkir lewat isiOngkirPesanan, menyelesaikan pesanan yang sudah lunas, dan membatalkan pesanan sebelum diproduksi dengan alasan wajib serta menandai pembayaran yang sudah diterima sebagai dikembalikan dalam satu transaksi."
//   Tugas 9 · Adelio
// Dipakai tiga aksi admin di bawah. Pesanan dikunci supaya status yang diperiksa tidak berubah oleh orang lain
// (pelanggan, admin lain, atau dapur) sebelum perubahannya disimpan.
async function kunciPesananAdmin(tx: Transaksi, kodePesanan: string) {
  const [baris] = await tx
    .select({
      idPesanan: pesanan.idPesanan,
      statusPesanan: pesanan.statusPesanan,
      statusPembayaran: pesanan.statusPembayaran,
    })
    .from(pesanan)
    .where(eq(pesanan.kodePesanan, kodePesanan))
    .for('update');
  if (!baris) throw new GalatAplikasi('PESANAN_TIDAK_ADA', 'Pesanan tidak ditemukan.');
  return baris;
}

// [AI] prompt: "Tambahkan aksi admin di detail pesanan untuk mengisi ongkir lewat isiOngkirPesanan, menyelesaikan pesanan yang sudah lunas, dan membatalkan pesanan sebelum diproduksi dengan alasan wajib serta menandai pembayaran yang sudah diterima sebagai dikembalikan dalam satu transaksi."
//   Tugas 9 · Adelio
// Mengisi ongkir pesanan dikirim. Setelah terisi, tagihan pelunasan muncul dengan sendirinya karena
// ambilTagihanPesanan membaca ongkir dari pesanan (AB-11). Aturan siapa yang boleh diisi ada di isiOngkirPesanan.
export async function isiOngkir(kodePesanan: string, _stateSebelum: HasilAksi, formData: FormData): Promise<HasilAksi> {
  await wajibPeran('admin'); // di luar try/catch karena redirect() melempar error khusus

  const nilai = { ongkir: String(formData.get('ongkir') ?? '') };
  const kode = skemaKodePesanan.safeParse(kodePesanan);
  if (!kode.success) return { berhasil: false, pesan: 'Pesanan tidak ditemukan.', nilai };

  const hasil = skemaOngkir.safeParse(nilai);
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
      const kunci = await kunciPesananAdmin(tx, kode.data);
      await isiOngkirPesanan(tx, kunci.idPesanan, hasil.data.ongkir);
    });
  } catch (e) {
    return { berhasil: false, pesan: terjemahkanGalatDb(e), nilai };
  }

  revalidatePath(`/admin/pesanan/${kode.data}`);
  redirect(`/admin/pesanan/${kode.data}?pesan=diubah`);
}

// [AI] prompt: "Tambahkan aksi admin di detail pesanan untuk mengisi ongkir lewat isiOngkirPesanan, menyelesaikan pesanan yang sudah lunas, dan membatalkan pesanan sebelum diproduksi dengan alasan wajib serta menandai pembayaran yang sudah diterima sebagai dikembalikan dalam satu transaksi."
//   Tugas 9 · Adelio
// Menyelesaikan pesanan setelah diserahkan ke pelanggan. Hanya dari status siap dan hanya bila sudah lunas;
// ubahStatusPesanan juga menolak selesai tanpa lunas, tetapi diperiksa dulu di sini agar pesannya jelas.
export async function selesaikanPesanan(kodePesanan: string): Promise<HasilAksi> {
  await wajibPeran('admin');

  const kode = skemaKodePesanan.safeParse(kodePesanan);
  if (!kode.success) return { berhasil: false, pesan: 'Pesanan tidak ditemukan.' };

  try {
    await db.transaction(async (tx) => {
      const kunci = await kunciPesananAdmin(tx, kode.data);
      if (kunci.statusPesanan !== 'siap') {
        throw new GalatAplikasi('BELUM_SIAP', 'Pesanan baru bisa diselesaikan setelah berstatus siap dari dapur.');
      }
      if (kunci.statusPembayaran !== 'lunas') {
        // Sisa tagihan dihitung dari pembayaran yang sudah diterima, supaya admin tahu berapa yang kurang.
        const rincian = await ambilTagihanPesanan(kode.data, tx);
        const sisa = rincian ? rincian.total - rincian.sudahDibayar : 0;
        throw new GalatAplikasi(
          'PESANAN_BELUM_LUNAS',
          `Pesanan belum lunas${sisa > 0 ? `, sisa ${formatRupiah(sisa)}` : ''}. Catat dan verifikasi pelunasannya dulu sebelum diselesaikan.`,
        );
      }
      await ubahStatusPesanan(tx, kunci.idPesanan, 'selesai');
    });
  } catch (e) {
    return { berhasil: false, pesan: terjemahkanGalatDb(e) };
  }

  revalidatePath(`/admin/pesanan/${kode.data}`);
  revalidatePath('/admin/pesanan');
  return { berhasil: true, pesan: 'Pesanan ditandai selesai.' };
}

// [AI] prompt: "Tambahkan aksi admin di detail pesanan untuk mengisi ongkir lewat isiOngkirPesanan, menyelesaikan pesanan yang sudah lunas, dan membatalkan pesanan sebelum diproduksi dengan alasan wajib serta menandai pembayaran yang sudah diterima sebagai dikembalikan dalam satu transaksi."
//   Tugas 9 · Adelio
// Pembatalan oleh admin (AB-06), hanya sebelum diproduksi karena bahan sudah terpotong setelah itu. Dalam satu transaksi:
// pembayaran 'diterima' menjadi 'dikembalikan', pembayaran 'menunggu' menjadi 'ditolak', lalu status pesanan menjadi
// 'dibatalkan'. Bila salah satu gagal, tidak ada yang berubah, sehingga tidak mungkin pesanan batal tetapi uangnya
// masih tercatat sebagai pemasukan di laporan.
export async function batalkanPesananAdmin(
  kodePesanan: string,
  _stateSebelum: HasilAksi,
  formData: FormData,
): Promise<HasilAksi> {
  const admin = await wajibPeran('admin');

  const nilai = { alasan: String(formData.get('alasan') ?? '') };
  const kode = skemaKodePesanan.safeParse(kodePesanan);
  if (!kode.success) return { berhasil: false, pesan: 'Pesanan tidak ditemukan.', nilai };

  const hasil = skemaBatalAdmin.safeParse(nilai);
  if (!hasil.success) {
    return {
      berhasil: false,
      pesan: 'Periksa kembali isian yang ditandai.',
      galat: z.flattenError(hasil.error).fieldErrors,
      nilai,
    };
  }
  const { alasan } = hasil.data;

  try {
    await db.transaction(async (tx) => {
      const kunci = await kunciPesananAdmin(tx, kode.data);
      if (['diproduksi', 'siap'].includes(kunci.statusPesanan)) {
        throw new GalatAplikasi('SUDAH_DIPRODUKSI', 'Pesanan sudah diproduksi sehingga tidak bisa dibatalkan.');
      }
      if (kunci.statusPesanan === 'selesai') {
        throw new GalatAplikasi('SUDAH_SELESAI', 'Pesanan sudah selesai sehingga tidak bisa dibatalkan.');
      }
      if (kunci.statusPesanan === 'dibatalkan') {
        throw new GalatAplikasi('SUDAH_DIBATALKAN', 'Pesanan ini sudah dibatalkan.');
      }

      const catatan = `Pesanan dibatalkan admin: ${alasan}`.slice(0, 255);
      // Setara SQL: UPDATE pembayaran SET status_verifikasi = 'dikembalikan', catatan = $1
      //             WHERE id_pesanan = $2 AND status_verifikasi = 'diterima';
      // waktu_verifikasi tidak diubah: itu waktu uangnya diterima, dasar periode laporan sebelum dikembalikan.
      await tx
        .update(pembayaran)
        .set({ statusVerifikasi: 'dikembalikan', catatan })
        .where(and(eq(pembayaran.idPesanan, kunci.idPesanan), eq(pembayaran.statusVerifikasi, 'diterima')));

      // Laporan yang belum diperiksa menjadi 'ditolak'. ck_bayar_verifikasi mewajibkan pemverifikasi dan waktunya.
      await tx
        .update(pembayaran)
        .set({ statusVerifikasi: 'ditolak', diverifikasiOleh: admin.idPengguna, waktuVerifikasi: sql`now()`, catatan })
        .where(and(eq(pembayaran.idPesanan, kunci.idPesanan), eq(pembayaran.statusVerifikasi, 'menunggu')));

      // Uang sudah dikembalikan, jadi status pembayaran pesanan kembali ke belum_bayar (bukan 'dp' atau 'lunas').
      await ubahStatusPesanan(tx, kunci.idPesanan, 'dibatalkan', {
        alasanBatal: alasan,
        statusPembayaran: 'belum_bayar',
      });
    });
  } catch (e) {
    return { berhasil: false, pesan: terjemahkanGalatDb(e), nilai };
  }

  revalidatePath(`/admin/pesanan/${kode.data}`);
  revalidatePath('/admin/pesanan');
  redirect(`/admin/pesanan/${kode.data}?pesan=status`);
}

// [AI] prompt: "Tambahkan aksi mulaiProduksi untuk staf dapur yang dalam satu transaksi mengubah status pesanan menjadi diproduksi lalu memotong stok setiap bahan sebesar jumlah kue dikali takaran resep lewat catatMutasiStok, sehingga bila satu bahan kurang seluruh langkah dibatalkan, beserta aksi tandaiSiap."
//   Tugas 9 · Adelio
// Memulai produksi: status pesanan menjadi 'diproduksi' DAN stok semua bahan terpotong, dalam satu transaksi.
// Stok sengaja TIDAK diperiksa lebih dulu di luar transaksi. Kekurangan dibiarkan ketahuan di tengah jalan (saat
// catatMutasiStok mengurangi stok dan ck_bahan_stok menolaknya), sehingga ROLLBACK benar-benar terjadi: status pesanan
// kembali 'terkonfirmasi' dan bahan yang sempat terpotong kembali utuh. Memeriksa dulu justru akan menyembunyikan itu.
export async function mulaiProduksi(kodePesanan: string): Promise<HasilAksi> {
  const staf = await wajibPeran('staf_dapur'); // hanya staf dapur; admin hanya melihat jadwal

  const kode = skemaKodePesanan.safeParse(kodePesanan);
  if (!kode.success) return { berhasil: false, pesan: 'Pesanan tidak ditemukan.' };

  // Catatan langkah untuk log bila terjadi rollback: apa saja yang sempat dijalankan sebelum dibatalkan.
  const langkah: string[] = [];
  let bahanKurang: string | null = null;
  let idPesanan: number | null = null;

  try {
    await db.transaction(async (tx) => {
      const kunci = await kunciPesananAdmin(tx, kode.data);
      idPesanan = kunci.idPesanan;
      if (kunci.statusPesanan !== 'terkonfirmasi') {
        throw new GalatAplikasi('BUKAN_TERKONFIRMASI', 'Produksi hanya bisa dimulai untuk pesanan yang terkonfirmasi. Pesanan ini mungkin sudah dimulai.');
      }

      await ubahStatusPesanan(tx, kunci.idPesanan, 'diproduksi');
      langkah.push('status pesanan -> diproduksi');

      // Bahan dipotong satu per satu menurut urutan id_bahan. Bila satu gagal, exception menghentikan loop dan
      // membatalkan seluruh transaksi, termasuk potongan bahan sebelumnya.
      for (const bahan of await ambilKebutuhanBahan(tx, kunci.idPesanan)) {
        try {
          await catatMutasiStok(tx, bahan.idBahan, `-${bahan.butuh}`, 'keluar_produksi', {
            dicatatOleh: staf.idPengguna, // dari sesi, bukan dari form
            idPesanan: kunci.idPesanan,
          });
          langkah.push(`potong ${bahan.namaBahan} ${bahan.butuh} ${bahan.satuan}`);
        } catch (e) {
          if (e instanceof GalatAplikasi && e.kode === 'STOK_KURANG') bahanKurang = bahan.namaBahan;
          throw e;
        }
      }
    });
  } catch (e) {
    if (!(e instanceof GalatAplikasi) || e.kode !== 'STOK_KURANG' || idPesanan === null) {
      return { berhasil: false, pesan: terjemahkanGalatDb(e) };
    }

    // Rollback sudah terjadi. Catat ke log: pesanan, bahan yang kurang, dan langkah yang sempat dijalankan lalu dibatalkan.
    catatGalat(
      'produksi',
      new Error(
        `Produksi ${kode.data} di-rollback: stok ${bahanKurang ?? '?'} kurang. ` +
          `Langkah yang sempat dijalankan lalu dibatalkan: ${langkah.join('; ') || '(tidak ada)'}`,
      ),
    );

    // Daftar lengkap bahan yang kurang dihitung ulang dari stok sekarang (stok tidak berubah karena rollback).
    const semuaKebutuhan = await ambilKebutuhanBahan(db, idPesanan);
    const kekurangan = semuaKebutuhan
      .map((bahan) => ({ ...bahan, kurang: Number(bahan.butuh) - Number(bahan.stokSaatIni) }))
      .filter((bahan) => bahan.kurang > 0)
      .map((bahan) => `${bahan.namaBahan} kurang ${formatAngka(bahan.kurang.toFixed(3))} ${bahan.satuan}`);

    return {
      berhasil: false,
      pesan: `Produksi ditahan: stok ${kekurangan.join(', ') || (bahanKurang ?? 'bahan')}. Hubungi admin untuk belanja eceran atau penyesuaian.`,
    };
  }

  revalidatePath('/dapur');
  return { berhasil: true, pesan: 'Produksi dimulai, stok bahan sudah terpotong.' };
}

// [AI] prompt: "Tambahkan aksi mulaiProduksi untuk staf dapur yang dalam satu transaksi mengubah status pesanan menjadi diproduksi lalu memotong stok setiap bahan sebesar jumlah kue dikali takaran resep lewat catatMutasiStok, sehingga bila satu bahan kurang seluruh langkah dibatalkan, beserta aksi tandaiSiap."
//   Tugas 9 · Adelio
// Pesanan selesai dibuat dan siap diserahkan. Hanya dari status diproduksi.
export async function tandaiSiap(kodePesanan: string): Promise<HasilAksi> {
  await wajibPeran('staf_dapur');

  const kode = skemaKodePesanan.safeParse(kodePesanan);
  if (!kode.success) return { berhasil: false, pesan: 'Pesanan tidak ditemukan.' };

  try {
    await db.transaction(async (tx) => {
      const kunci = await kunciPesananAdmin(tx, kode.data);
      if (kunci.statusPesanan !== 'diproduksi') {
        throw new GalatAplikasi('BUKAN_DIPRODUKSI', 'Hanya pesanan yang sedang diproduksi yang bisa ditandai siap.');
      }
      await ubahStatusPesanan(tx, kunci.idPesanan, 'siap');
    });
  } catch (e) {
    return { berhasil: false, pesan: terjemahkanGalatDb(e) };
  }

  revalidatePath('/dapur');
  return { berhasil: true, pesan: 'Pesanan ditandai siap.' };
}
