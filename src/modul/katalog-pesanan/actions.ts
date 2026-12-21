'use server';

import { and, count, eq, inArray, like, ne, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { wajibPelangganLengkap, wajibPeran } from '@/lib/auth';
import { db, type Transaksi } from '@/lib/db';
import { bahanBaku, detailPesanan, kue, kuotaHarian, pesanan, resepKue } from '@/lib/db/skema';
import {
  ambilGalatPg,
  GalatAplikasi,
  terjemahkanGalatDb,
} from '@/lib/db/galat';
import type { HasilAksi } from '@/lib/util/hasil-aksi';
import { formatTanggal, hariIniWIB } from '@/lib/util/waktu-wib';
import {
  hapusBerkasFotoKue,
  simpanFotoKue,
  type MetadataFotoKue,
} from './foto';
import { hitungTerisiKuota } from './queries';
import {
  KAPASITAS_BAWAAN,
  skemaCheckout,
  skemaKue,
  skemaKuota,
  skemaUbahKuotaTetap,
  type DataCheckout,
  type DataKue,
} from './validasi';

// [AI] prompt: "Buat halaman /admin/kue/baru berisi form tambah kue dan resepnya dengan validasi di browser, serta Server Action tambahKue yang menyimpan kue dan resep dalam satu transaksi."
//   Tugas 7 · Jiyad
const PESAN_CONSTRAINT = {
  uq_kue_nama: 'Nama kue sudah dipakai.',
  uq_resep: 'Satu bahan hanya boleh muncul sekali di resep.',
  ck_kue_harga: 'Harga harus lebih dari 0.',
  ck_kue_berat: 'Berat harus lebih dari 0.',
  ck_resep_takaran: 'Takaran harus lebih dari 0.',
};

// [AI] prompt: "Buat halaman /admin/kue/baru berisi form tambah kue dan resepnya dengan validasi di browser, serta Server Action tambahKue yang menyimpan kue dan resep dalam satu transaksi."
//   Tugas 7 · Jiyad
// Data resep datang sebagai JSON tersembunyi, sehingga perlu diurai sebelum validasi Zod.
function bacaFormKue(formData: FormData) {
  const teksResep = formData.get('resep');
  let resep: unknown;
  let resepValid = false;

  if (typeof teksResep === 'string') {
    try {
      resep = JSON.parse(teksResep) as unknown;
      resepValid = Array.isArray(resep);
    } catch {
      resepValid = false;
    }
  }

  const nilai = {
    namaKue: formData.get('namaKue'),
    deskripsi: formData.get('deskripsi'),
    beratGram: formData.get('beratGram') ?? undefined,
    harga: formData.get('harga'),
    statusAktif: formData.has('statusAktif'),
    resep: resepValid ? resep : [],
  };

  return {
    nilai,
    nilaiForm: {
      namaKue: typeof nilai.namaKue === 'string' ? nilai.namaKue : '',
      deskripsi: typeof nilai.deskripsi === 'string' ? nilai.deskripsi : '',
      beratGram: typeof nilai.beratGram === 'string' ? nilai.beratGram : '',
      harga: typeof nilai.harga === 'string' ? nilai.harga : '',
      statusAktif: nilai.statusAktif ? 'true' : 'false',
      resep: typeof teksResep === 'string' ? teksResep : '[]',
      // [AI] prompt: "Tambahkan unggah foto pada form kue dengan whitelist ekstensi, pengecekan MIME dari isi berkas, batas 2 MB, dan nama acak, simpan path serta metadata di tabel kue, lalu buat Route Handler /api/foto/[kunci] untuk menampilkannya dengan aman."
      //   Tugas 8 · Jiyad
      // Penanda agar form bisa mengingatkan pengguna memilih ulang fotonya.
      adaFoto: ambilBerkasFoto(formData) ? 'ya' : '',
    },
    resepValid,
  };
}

// [AI] prompt: "Buat halaman /admin/kue/baru berisi form tambah kue dan resepnya dengan validasi di browser, serta Server Action tambahKue yang menyimpan kue dan resep dalam satu transaksi."
//   Tugas 7 · Jiyad
// Galat Zod disusun berdasarkan jalur isian agar dapat ditampilkan tepat di kolomnya.
function ambilGalatValidasi(issues: { path: PropertyKey[]; message: string }[]) {
  const galat: Record<string, string[]> = {};
  for (const issue of issues) {
    const kunci = issue.path.map(String).join('.') || 'form';
    galat[kunci] = [...(galat[kunci] ?? []), issue.message];
  }
  return galat;
}

// [AI] prompt: "Buat halaman /admin/kue/baru berisi form tambah kue dan resepnya dengan validasi di browser, serta Server Action tambahKue yang menyimpan kue dan resep dalam satu transaksi."
//   Tugas 7 · Jiyad
// Bahan aktif diverifikasi lagi di server agar isian palsu dari browser tidak tersimpan.
async function bahanResepMasihAktif(data: DataKue) {
  const idBahan = data.resep.map((baris) => baris.idBahan);
  const bahanAktif = await db
    .select({ idBahan: bahanBaku.idBahan })
    .from(bahanBaku)
    .where(and(eq(bahanBaku.statusAktif, true), inArray(bahanBaku.idBahan, idBahan)));
  const tersedia = new Set(bahanAktif.map((bahan) => bahan.idBahan));
  return idBahan.every((id) => tersedia.has(id));
}

// [AI] prompt: "Tambahkan unggah foto pada form kue dengan whitelist ekstensi, pengecekan MIME dari isi berkas, batas 2 MB, dan nama acak, simpan path serta metadata di tabel kue, lalu buat Route Handler /api/foto/[kunci] untuk menampilkannya dengan aman."
//   Tugas 8 · Jiyad
// Bila tidak ada foto yang dipilih, tetap ada File berukuran 0. Namanya tidak bisa dijadikan patokan karena
// Next.js mengisinya dengan "undefined".
function ambilBerkasFoto(formData: FormData): File | null {
  const kandidat = formData.get('foto');
  if (kandidat instanceof File && kandidat.size > 0) {
    return kandidat;
  }
  return null;
}

// [AI] prompt: "Buat halaman /admin/kue/baru berisi form tambah kue dan resepnya dengan validasi di browser, serta Server Action tambahKue yang menyimpan kue dan resep dalam satu transaksi."
//   Tugas 7 · Jiyad
// [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul kue, lalu jalankan lint dan build."
//   Tugas 8 · Jiyad
// [AI] prompt: "Tambahkan unggah foto pada form kue dengan whitelist ekstensi, pengecekan MIME dari isi berkas, batas 2 MB, dan nama acak, simpan path serta metadata di tabel kue, lalu buat Route Handler /api/foto/[kunci] untuk menampilkannya dengan aman."
//   Tugas 8 · Jiyad
// Kue dan seluruh resep ditulis atomik agar tidak ada kue setengah tersimpan.
// Berkas foto ditulis lebih dulu; bila simpan DB gagal, berkas yang baru ditulis ikut dihapus.
export async function tambahKue(
  _state: HasilAksi,
  formData: FormData,
): Promise<HasilAksi> {
  await wajibPeran('admin');
  const { nilai, nilaiForm, resepValid } = bacaFormKue(formData);
  if (!resepValid) {
    return {
      berhasil: false,
      galat: { resep: ['Data resep tidak valid. Periksa kembali isian bahan.'] },
      nilai: nilaiForm,
    };
  }

  const hasilValidasi = skemaKue.safeParse(nilai);
  if (!hasilValidasi.success) {
    return {
      berhasil: false,
      galat: ambilGalatValidasi(hasilValidasi.error.issues),
      nilai: nilaiForm,
    };
  }

  let metadataFoto: MetadataFotoKue | null = null;
  const berkasFoto = ambilBerkasFoto(formData);

  try {
    if (!(await bahanResepMasihAktif(hasilValidasi.data))) {
      return {
        berhasil: false,
        galat: { resep: ['Pilih bahan baku yang masih aktif.'] },
        nilai: nilaiForm,
      };
    }

    if (berkasFoto) {
      metadataFoto = await simpanFotoKue(berkasFoto);
    }

    await db.transaction(async (tx) => {
      const [kueBaru] = await tx
        .insert(kue)
        .values({
          namaKue: hasilValidasi.data.namaKue,
          deskripsi: hasilValidasi.data.deskripsi ?? null,
          beratGram: hasilValidasi.data.beratGram,
          harga: String(hasilValidasi.data.harga),
          statusAktif: hasilValidasi.data.statusAktif,
          ...(metadataFoto ?? {}),
        })
        .returning({ idKue: kue.idKue });

      await tx.insert(resepKue).values(
        hasilValidasi.data.resep.map((baris) => ({
          idKue: kueBaru.idKue,
          idBahan: baris.idBahan,
          takaran: baris.takaran,
        })),
      );
    });
  } catch (e) {
    if (metadataFoto) {
      await hapusBerkasFotoKue(metadataFoto.foto);
    }
    if (e instanceof GalatAplikasi) {
      return {
        berhasil: false,
        galat: { foto: [e.message] },
        nilai: nilaiForm,
      };
    }
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT),
      nilai: nilaiForm,
    };
  }

  revalidatePath('/admin/kue');
  redirect('/admin/kue?pesan=ditambah');
}

// [AI] prompt: "Buat halaman /admin/kue/[id]/ubah yang memuat data kue dan resepnya dari basis data ke form, serta Server Action ubahKue yang memperbarui kue dan mengganti resepnya dalam satu transaksi."
//   Tugas 7 · Jiyad
// [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul kue, lalu jalankan lint dan build."
//   Tugas 8 · Jiyad
// [AI] prompt: "Tambahkan unggah foto pada form kue dengan whitelist ekstensi, pengecekan MIME dari isi berkas, batas 2 MB, dan nama acak, simpan path serta metadata di tabel kue, lalu buat Route Handler /api/foto/[kunci] untuk menampilkannya dengan aman."
//   Tugas 8 · Jiyad
// Resep lama dihapus lalu diisi ulang dalam transaksi yang sama dengan pembaruan kue.
// Berkas foto lama baru dihapus setelah basis data berhasil diperbarui.
export async function ubahKue(
  idKue: number,
  _state: HasilAksi,
  formData: FormData,
): Promise<HasilAksi> {
  await wajibPeran('admin');
  const { nilai, nilaiForm, resepValid } = bacaFormKue(formData);
  if (!resepValid) {
    return {
      berhasil: false,
      galat: { resep: ['Data resep tidak valid. Periksa kembali isian bahan.'] },
      nilai: nilaiForm,
    };
  }

  const hasilValidasi = skemaKue.safeParse(nilai);
  if (!hasilValidasi.success) {
    return {
      berhasil: false,
      galat: ambilGalatValidasi(hasilValidasi.error.issues),
      nilai: nilaiForm,
    };
  }

  let metadataFotoBaru: MetadataFotoKue | null = null;
  let fotoLamaUntukDihapus: string | null = null;
  const berkasFoto = ambilBerkasFoto(formData);

  try {
    if (!(await bahanResepMasihAktif(hasilValidasi.data))) {
      return {
        berhasil: false,
        galat: { resep: ['Pilih bahan baku yang masih aktif.'] },
        nilai: nilaiForm,
      };
    }

    if (berkasFoto) {
      metadataFotoBaru = await simpanFotoKue(berkasFoto);
    }

    const hasilTransaksi = await db.transaction(async (tx) => {
      const [kueLama] = await tx
        .select({ idKue: kue.idKue, foto: kue.foto })
        .from(kue)
        .where(eq(kue.idKue, idKue))
        .for('update');

      if (!kueLama) return { ditemukan: false as const, fotoLama: null };

      await tx
        .update(kue)
        .set({
          namaKue: hasilValidasi.data.namaKue,
          deskripsi: hasilValidasi.data.deskripsi ?? null,
          beratGram: hasilValidasi.data.beratGram,
          harga: String(hasilValidasi.data.harga),
          statusAktif: hasilValidasi.data.statusAktif,
          ...(metadataFotoBaru ?? {}),
        })
        .where(eq(kue.idKue, idKue));

      await tx.delete(resepKue).where(eq(resepKue.idKue, idKue));
      await tx.insert(resepKue).values(
        hasilValidasi.data.resep.map((baris) => ({
          idKue,
          idBahan: baris.idBahan,
          takaran: baris.takaran,
        })),
      );
      return { ditemukan: true as const, fotoLama: kueLama.foto };
    });

    if (!hasilTransaksi.ditemukan) {
      if (metadataFotoBaru) {
        await hapusBerkasFotoKue(metadataFotoBaru.foto);
      }
      return { berhasil: false, pesan: 'Kue tidak ditemukan.', nilai: nilaiForm };
    }

    if (metadataFotoBaru) {
      fotoLamaUntukDihapus = hasilTransaksi.fotoLama;
    }
  } catch (e) {
    if (metadataFotoBaru) {
      await hapusBerkasFotoKue(metadataFotoBaru.foto);
    }
    if (e instanceof GalatAplikasi) {
      return {
        berhasil: false,
        galat: { foto: [e.message] },
        nilai: nilaiForm,
      };
    }
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT),
      nilai: nilaiForm,
    };
  }

  if (fotoLamaUntukDihapus) {
    await hapusBerkasFotoKue(fotoLamaUntukDihapus);
  }

  revalidatePath('/admin/kue');
  revalidatePath(`/admin/kue/${idKue}/ubah`);
  redirect('/admin/kue?pesan=diubah');
}

// [AI] prompt: "Tambahkan unggah foto pada form kue dengan whitelist ekstensi, pengecekan MIME dari isi berkas, batas 2 MB, dan nama acak, simpan path serta metadata di tabel kue, lalu buat Route Handler /api/foto/[kunci] untuk menampilkannya dengan aman."
//   Tugas 8 · Jiyad
// Mengosongkan keempat kolom foto agar memenuhi ck_kue_foto_lengkap, lalu menghapus berkasnya.
export async function hapusFotoKue(idKue: number): Promise<HasilAksi> {
  await wajibPeran('admin');

  let fotoLama: string | null = null;
  try {
    const hasil = await db.transaction(async (tx) => {
      const [dataKue] = await tx
        .select({ idKue: kue.idKue, foto: kue.foto })
        .from(kue)
        .where(eq(kue.idKue, idKue))
        .for('update');

      if (!dataKue) return { ditemukan: false as const, foto: null };

      await tx
        .update(kue)
        .set({
          foto: null,
          fotoTipe: null,
          fotoUkuran: null,
          fotoDiunggahPada: null,
        })
        .where(eq(kue.idKue, idKue));

      return { ditemukan: true as const, foto: dataKue.foto };
    });

    if (!hasil.ditemukan) {
      return { berhasil: false, pesan: 'Kue tidak ditemukan.' };
    }
    fotoLama = hasil.foto;
  } catch (e) {
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT),
    };
  }

  await hapusBerkasFotoKue(fotoLama);
  revalidatePath('/admin/kue');
  revalidatePath(`/admin/kue/${idKue}/ubah`);
  return { berhasil: true, pesan: 'Foto kue berhasil dihapus.' };
}

// [AI] prompt: "Tambahkan aksi hapus kue dengan konfirmasi dan aksi aktifkan/nonaktifkan, dengan pesan yang jelas bila kue sudah pernah dipesan sehingga ditolak oleh foreign key."
//   Tugas 7 · Jiyad
// [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul kue, lalu jalankan lint dan build."
//   Tugas 8 · Jiyad
// [AI] prompt: "Tambahkan unggah foto pada form kue dengan whitelist ekstensi, pengecekan MIME dari isi berkas, batas 2 MB, dan nama acak, simpan path serta metadata di tabel kue, lalu buat Route Handler /api/foto/[kunci] untuk menampilkannya dengan aman."
//   Tugas 8 · Jiyad
// FK detail_pesanan menolak penghapusan kue yang sudah pernah masuk pesanan.
export async function hapusKue(idKue: number): Promise<HasilAksi> {
  await wajibPeran('admin');
  let dataKue: { namaKue: string } | undefined;
  try {
    [dataKue] = await db
      .select({ namaKue: kue.namaKue })
      .from(kue)
      .where(eq(kue.idKue, idKue));
  } catch (e) {
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT),
    };
  }

  if (!dataKue) return { berhasil: false, pesan: 'Kue tidak ditemukan.' };

  let fotoLama: string | null = null;
  try {
    const [terhapus] = await db
      .delete(kue)
      .where(eq(kue.idKue, idKue))
      .returning({ foto: kue.foto });

    if (!terhapus) return { berhasil: false, pesan: 'Kue tidak ditemukan.' };
    fotoLama = terhapus.foto;
  } catch (e) {
    const galatPg = ambilGalatPg(e);
    if (galatPg?.kode === '23503' && galatPg.constraint === 'fk_detail_pesanan_kue') {
      return {
        berhasil: false,
        pesan: `Kue ${dataKue.namaKue} sudah pernah dipesan sehingga tidak bisa dihapus. Gunakan tombol Nonaktifkan.`,
      };
    }
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT),
    };
  }

  await hapusBerkasFotoKue(fotoLama);
  revalidatePath('/admin/kue');
  return { berhasil: true, pesan: `${dataKue.namaKue} berhasil dihapus.` };
}

// [AI] prompt: "Tambahkan aksi hapus kue dengan konfirmasi dan aksi aktifkan/nonaktifkan, dengan pesan yang jelas bila kue sudah pernah dipesan sehingga ditolak oleh foreign key."
//   Tugas 7 · Jiyad
// [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul kue, lalu jalankan lint dan build."
//   Tugas 8 · Jiyad
// Status mengatur apakah kue ditampilkan dalam katalog pemesanan.
export async function ubahStatusKue(
  idKue: number,
  aktif: boolean,
): Promise<HasilAksi> {
  await wajibPeran('admin');
  try {
    const hasil = await db
      .update(kue)
      .set({ statusAktif: aktif })
      .where(eq(kue.idKue, idKue))
      .returning({ idKue: kue.idKue });

    if (hasil.length === 0) {
      return { berhasil: false, pesan: 'Kue tidak ditemukan.' };
    }
  } catch (e) {
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT),
    };
  }

  revalidatePath('/admin/kue');
  return {
    berhasil: true,
    pesan: aktif ? 'Kue berhasil diaktifkan.' : 'Kue berhasil dinonaktifkan.',
  };
}

// [AI] prompt: "Buat form tambah dan ubah kuota harian dengan validasi server lengkap, pengecekan tanggal ganda, dan larangan kapasitas di bawah jumlah pesanan yang sudah terisi."
//   Tugas 8 · Jiyad
function buatPesanConstraintKuota(tanggal?: string) {
  return {
    uq_kuota_tanggal: tanggal
      ? `Kuota untuk ${formatTanggal(tanggal)} sudah ada.`
      : 'Kuota untuk tanggal tersebut sudah ada.',
    ck_kuota_kapasitas: 'Kapasitas harus 0 sampai 100.',
  };
}

// [AI] prompt: "Buat form tambah dan ubah kuota harian dengan validasi server lengkap, pengecekan tanggal ganda, dan larangan kapasitas di bawah jumlah pesanan yang sudah terisi."
//   Tugas 8 · Jiyad
function bacaFormKuota(formData: FormData): Record<string, string> {
  return {
    tanggal: String(formData.get('tanggal') ?? ''),
    kapasitas: String(formData.get('kapasitas') ?? ''),
    keterangan: String(formData.get('keterangan') ?? ''),
  };
}

// [AI] prompt: "Buat form tambah dan ubah kuota harian dengan validasi server lengkap, pengecekan tanggal ganda, dan larangan kapasitas di bawah jumlah pesanan yang sudah terisi."
//   Tugas 8 · Jiyad
export async function tambahKuota(
  _state: HasilAksi,
  formData: FormData,
): Promise<HasilAksi> {
  await wajibPeran('admin');

  const nilai = bacaFormKuota(formData);
  const hasil = skemaKuota.safeParse(nilai);
  if (!hasil.success) {
    return {
      berhasil: false,
      pesan: 'Periksa kembali isian yang ditandai.',
      galat: z.flattenError(hasil.error).fieldErrors,
      nilai,
    };
  }

  try {
    const [sudahAda] = await db
      .select({ idKuota: kuotaHarian.idKuota })
      .from(kuotaHarian)
      .where(eq(kuotaHarian.tanggal, hasil.data.tanggal))
      .limit(1);

    if (sudahAda) {
      return {
        berhasil: false,
        pesan: 'Periksa kembali isian yang ditandai.',
        galat: {
          tanggal: [`Kuota untuk ${formatTanggal(hasil.data.tanggal)} sudah ada.`],
        },
        nilai,
      };
    }

    await db.insert(kuotaHarian).values({
      tanggal: hasil.data.tanggal,
      kapasitas: hasil.data.kapasitas,
      keterangan: hasil.data.keterangan,
    });
  } catch (e) {
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e, buatPesanConstraintKuota(hasil.data.tanggal)),
      nilai,
    };
  }

  const bulan = hasil.data.tanggal.slice(0, 7);
  revalidatePath('/admin/kuota');
  redirect(`/admin/kuota?bulan=${bulan}&pesan=ditambah`);
}

// [AI] prompt: "Buat form tambah dan ubah kuota harian dengan validasi server lengkap, pengecekan tanggal ganda, dan larangan kapasitas di bawah jumlah pesanan yang sudah terisi."
//   Tugas 8 · Jiyad
// Pemeriksaan kapasitas minimum, penguncian tanggal, dan update dijalankan dalam satu transaksi
// dengan kunci baris kuota agar aman dari perubahan bersamaan.
export async function ubahKuota(
  idKuota: number,
  _state: HasilAksi,
  formData: FormData,
): Promise<HasilAksi> {
  await wajibPeran('admin');

  const nilai = bacaFormKuota(formData);
  const tanggalIsian = nilai.tanggal.trim();
  let bulanHasil = '';

  try {
    const hasilTransaksi = await db.transaction(async (tx) => {
      const [kuotaLama] = await tx
        .select({
          idKuota: kuotaHarian.idKuota,
          tanggal: kuotaHarian.tanggal,
        })
        .from(kuotaHarian)
        .where(eq(kuotaHarian.idKuota, idKuota))
        .for('update');

      if (!kuotaLama) {
        return {
          gagal: {
            berhasil: false,
            pesan: 'Kuota tidak ditemukan. Mungkin sudah dihapus.',
            nilai,
          } satisfies HasilAksi,
        };
      }

      const [hitungan] = await tx
        .select({
          jumlahPesanan: count(pesanan.idPesanan),
          terisi: sql<number>`count(*) filter (where ${pesanan.statusPesanan} <> 'dibatalkan' and (${pesanan.statusPesanan} <> 'menunggu_pembayaran' or ${pesanan.batasBayar} > now()))::int`,
        })
        .from(pesanan)
        .where(eq(pesanan.idKuota, idKuota));

      const jumlahPesanan = Number(hitungan?.jumlahPesanan ?? 0);
      const terisi = Number(hitungan?.terisi ?? 0);
      const tanggalTerkunci = jumlahPesanan > 0;

      if (tanggalTerkunci && tanggalIsian !== kuotaLama.tanggal) {
        return {
          gagal: {
            berhasil: false,
            pesan: 'Periksa kembali isian yang ditandai.',
            galat: {
              tanggal: ['Tanggal tidak bisa diubah karena sudah ada pesanan.'],
            },
            nilai: { ...nilai, tanggal: kuotaLama.tanggal },
          } satisfies HasilAksi,
        };
      }

      const tanggalTetap = tanggalTerkunci || tanggalIsian === kuotaLama.tanggal;
      let tanggalBaru = kuotaLama.tanggal;
      let kapasitasBaru: number;
      let keteranganBaru: string | null;

      if (tanggalTetap) {
        const hasil = skemaUbahKuotaTetap.safeParse({
          kapasitas: nilai.kapasitas,
          keterangan: nilai.keterangan,
        });
        if (!hasil.success) {
          return {
            gagal: {
              berhasil: false,
              pesan: 'Periksa kembali isian yang ditandai.',
              galat: z.flattenError(hasil.error).fieldErrors,
              nilai: { ...nilai, tanggal: kuotaLama.tanggal },
            } satisfies HasilAksi,
          };
        }
        kapasitasBaru = hasil.data.kapasitas;
        keteranganBaru = hasil.data.keterangan;
      } else {
        const hasil = skemaKuota.safeParse(nilai);
        if (!hasil.success) {
          return {
            gagal: {
              berhasil: false,
              pesan: 'Periksa kembali isian yang ditandai.',
              galat: z.flattenError(hasil.error).fieldErrors,
              nilai,
            } satisfies HasilAksi,
          };
        }
        tanggalBaru = hasil.data.tanggal;
        kapasitasBaru = hasil.data.kapasitas;
        keteranganBaru = hasil.data.keterangan;

        const [duplikat] = await tx
          .select({ idKuota: kuotaHarian.idKuota })
          .from(kuotaHarian)
          .where(
            and(
              eq(kuotaHarian.tanggal, tanggalBaru),
              ne(kuotaHarian.idKuota, idKuota),
            ),
          )
          .limit(1);

        if (duplikat) {
          return {
            gagal: {
              berhasil: false,
              pesan: 'Periksa kembali isian yang ditandai.',
              galat: {
                tanggal: [`Kuota untuk ${formatTanggal(tanggalBaru)} sudah ada.`],
              },
              nilai,
            } satisfies HasilAksi,
          };
        }
      }

      if (kapasitasBaru < terisi) {
        return {
          gagal: {
            berhasil: false,
            pesan: 'Periksa kembali isian yang ditandai.',
            galat: {
              kapasitas: [
                `Kapasitas minimal ${terisi} karena sudah ada ${terisi} pesanan.`,
              ],
            },
            nilai: tanggalTerkunci
              ? { ...nilai, tanggal: kuotaLama.tanggal }
              : nilai,
          } satisfies HasilAksi,
        };
      }

      await tx
        .update(kuotaHarian)
        .set({
          tanggal: tanggalBaru,
          kapasitas: kapasitasBaru,
          keterangan: keteranganBaru,
        })
        .where(eq(kuotaHarian.idKuota, idKuota));

      return { bulan: tanggalBaru.slice(0, 7) };
    });

    if ('gagal' in hasilTransaksi && hasilTransaksi.gagal) {
      return hasilTransaksi.gagal;
    }
    bulanHasil = hasilTransaksi.bulan ?? '';
  } catch (e) {
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e, buatPesanConstraintKuota(tanggalIsian)),
      nilai,
    };
  }

  revalidatePath('/admin/kuota');
  redirect(`/admin/kuota?bulan=${bulanHasil}&pesan=diubah`);
}

// [AI] prompt: "Tambahkan aksi hapus kuota harian dengan konfirmasi dan pesan yang jelas bila tanggal itu sudah punya pesanan."
//   Tugas 8 · Jiyad
// FK fk_pesanan_kuota (ON DELETE RESTRICT) menolak penghapusan tanggal yang sudah punya pesanan.
// ambilGalatPg() menyamakan kode PostgreSQL 23001 (RESTRICT) menjadi 23503.
export async function hapusKuota(idKuota: number): Promise<HasilAksi> {
  await wajibPeran('admin');

  let dataKuota: { tanggal: string } | undefined;
  try {
    [dataKuota] = await db
      .select({ tanggal: kuotaHarian.tanggal })
      .from(kuotaHarian)
      .where(eq(kuotaHarian.idKuota, idKuota))
      .limit(1);
  } catch (e) {
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e),
    };
  }

  if (!dataKuota) {
    return { berhasil: false, pesan: 'Kuota tidak ditemukan. Mungkin sudah dihapus.' };
  }

  try {
    const terhapus = await db
      .delete(kuotaHarian)
      .where(eq(kuotaHarian.idKuota, idKuota))
      .returning({ idKuota: kuotaHarian.idKuota });

    if (terhapus.length === 0) {
      return { berhasil: false, pesan: 'Kuota tidak ditemukan. Mungkin sudah dihapus.' };
    }
  } catch (e) {
    const galatPg = ambilGalatPg(e);
    if (galatPg?.kode === '23503' && galatPg.constraint === 'fk_pesanan_kuota') {
      return {
        berhasil: false,
        pesan:
          'Sudah ada pesanan untuk tanggal ini. Ubah kapasitas menjadi 0 untuk menutup tanggal.',
      };
    }
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e),
    };
  }

  revalidatePath('/admin/kuota');
  return {
    berhasil: true,
    pesan: `Kuota ${formatTanggal(dataKuota.tanggal)} berhasil dihapus.`,
  };
}

// [AI] prompt: "Buat halaman /checkout dan Server Action buatPesanan yang memvalidasi keranjang, tanggal H-2, kuota, metode terima, dan skema bayar di server, lalu dalam satu transaksi mengunci baris kuota dengan SELECT FOR UPDATE, menghitung pesanan aktif, dan menyimpan pesanan beserta detailnya hanya bila masih ada slot."
//   Tugas 9 · Jiyad
// Keranjang dikirim sebagai JSON tersembunyi; isinya hanya id kue dan jumlah.
function bacaFormCheckout(formData: FormData) {
  let keranjang: unknown = [];
  try {
    keranjang = JSON.parse(String(formData.get('keranjang') ?? '[]')) as unknown;
  } catch {
    keranjang = [];
  }

  return {
    nilaiForm: {
      tanggal: String(formData.get('tanggal') ?? ''),
      metodeTerima: String(formData.get('metodeTerima') ?? ''),
      skemaBayar: String(formData.get('skemaBayar') ?? ''),
      alamatKirim: String(formData.get('alamatKirim') ?? ''),
      catatan: String(formData.get('catatan') ?? ''),
    },
    keranjang,
  };
}

// [AI] prompt: "Buat halaman /checkout dan Server Action buatPesanan yang memvalidasi keranjang, tanggal H-2, kuota, metode terima, dan skema bayar di server, lalu dalam satu transaksi mengunci baris kuota dengan SELECT FOR UPDATE, menghitung pesanan aktif, dan menyimpan pesanan beserta detailnya hanya bila masih ada slot."
//   Tugas 9 · Jiyad
// Kode pesanan YF-yymmdd-nnn: tanggal pesan WIB, urutan berlanjut per hari. Dibaca di dalam transaksi;
// dua pesanan serentak bisa mendapat nomor sama, dan itu ditangkap oleh uq_pesanan_kode lalu dicoba ulang.
async function buatKodePesanan(tx: Transaksi): Promise<string> {
  const awalan = `YF-${hariIniWIB().slice(2).replaceAll('-', '')}-`;
  const [baris] = await tx
    .select({ terbesar: sql<number>`coalesce(max(substring(${pesanan.kodePesanan} from 11)::int), 0)` })
    .from(pesanan)
    .where(like(pesanan.kodePesanan, `${awalan}%`));
  return `${awalan}${String(Number(baris?.terbesar ?? 0) + 1).padStart(3, '0')}`;
}

// [AI] prompt: "Buat halaman /checkout dan Server Action buatPesanan yang memvalidasi keranjang, tanggal H-2, kuota, metode terima, dan skema bayar di server, lalu dalam satu transaksi mengunci baris kuota dengan SELECT FOR UPDATE, menghitung pesanan aktif, dan menyimpan pesanan beserta detailnya hanya bila masih ada slot."
//   Tugas 9 · Jiyad
// Seluruh pembuatan pesanan ada di satu transaksi: kue dibaca, kuota dikunci dan dihitung, pesanan dan detail disimpan.
// Bila ada satu langkah yang gagal, semuanya dibatalkan, jadi tidak pernah ada pesanan tanpa detail.
async function simpanPesananDalamTransaksi(idPelanggan: number, data: DataCheckout): Promise<string> {
  return db.transaction(async (tx) => {
    // 1. Harga diambil dari tabel kue di server. Harga dari browser tidak pernah dipakai.
    const idKue = data.keranjang.map((item) => item.idKue);
    const daftarKue = await tx
      .select({ idKue: kue.idKue, namaKue: kue.namaKue, harga: kue.harga })
      .from(kue)
      .where(and(inArray(kue.idKue, idKue), eq(kue.statusAktif, true)));
    if (daftarKue.length !== idKue.length) {
      throw new GalatAplikasi('KUE_TIDAK_TERSEDIA', 'Ada kue di keranjang yang sudah tidak tersedia. Perbarui keranjang di katalog.');
    }

    // Dihitung dalam sen agar tidak ada selisih pecahan desimal JavaScript.
    const baris = data.keranjang.map((item) => {
      const hargaSen = Math.round(Number(daftarKue.find((k) => k.idKue === item.idKue)?.harga) * 100);
      return { ...item, harga: (hargaSen / 100).toFixed(2), subtotal: ((hargaSen * item.jumlah) / 100).toFixed(2) };
    });
    const subtotalSen = baris.reduce((total, item) => total + Math.round(Number(item.subtotal) * 100), 0);
    const subtotal = (subtotalSen / 100).toFixed(2);

    // 2. Pastikan baris kuota tanggal itu ada. DO NOTHING membuat dua pelanggan pertama yang datang
    //    serentak tidak saling gagal: yang kalah balapan cukup lanjut dan membaca baris yang sudah ada.
    await tx
      .insert(kuotaHarian)
      .values({ tanggal: data.tanggal, kapasitas: KAPASITAS_BAWAAN })
      .onConflictDoNothing({ target: kuotaHarian.tanggal });

    // 3. SELECT ... FOR UPDATE mengunci baris kuota sampai transaksi selesai. Pelanggan lain yang memesan tanggal
    //    sama berhenti di baris ini sampai kita COMMIT, lalu menghitung ulang dan melihat pesanan kita. Tanpa kunci,
    //    dua pelanggan bisa sama-sama menghitung "sisa 1 slot", sama-sama lolos, dan kuota terlampaui.
    const [kuota] = await tx
      .select({ idKuota: kuotaHarian.idKuota, kapasitas: kuotaHarian.kapasitas })
      .from(kuotaHarian)
      .where(eq(kuotaHarian.tanggal, data.tanggal))
      .for('update');

    const terisi = await hitungTerisiKuota(tx, kuota.idKuota);
    if (kuota.kapasitas === 0) {
      throw new GalatAplikasi('KUOTA_TUTUP', `Pemesanan untuk ${formatTanggal(data.tanggal)} sedang ditutup, pilih tanggal lain`);
    }
    if (terisi >= kuota.kapasitas) {
      throw new GalatAplikasi('KUOTA_PENUH', `Kuota tanggal ${formatTanggal(data.tanggal)} sudah penuh, pilih tanggal lain`);
    }

    // 4. Simpan pesanan, lalu detailnya. ongkir NULL: diisi admin saat pelunasan (AB-11), total = subtotal dulu.
    const waktuPesan = new Date();
    const [pesananBaru] = await tx
      .insert(pesanan)
      .values({
        kodePesanan: await buatKodePesanan(tx),
        idPelanggan,
        idKuota: kuota.idKuota,
        waktuPesan,
        metodeTerima: data.metodeTerima,
        alamatKirim: data.metodeTerima === 'kirim' ? data.alamatKirim : null,
        catatan: data.catatan,
        skemaBayar: data.skemaBayar,
        subtotal,
        total: subtotal,
        batasBayar: new Date(waktuPesan.getTime() + 24 * 60 * 60 * 1000), // AB-04
      })
      .returning({ idPesanan: pesanan.idPesanan, kodePesanan: pesanan.kodePesanan });

    await tx.insert(detailPesanan).values(
      baris.map((item) => ({
        idPesanan: pesananBaru.idPesanan,
        idKue: item.idKue,
        qty: item.jumlah,
        hargaSatuan: item.harga,
        subtotal: item.subtotal,
      })),
    );

    return pesananBaru.kodePesanan;
  });
}

// [AI] prompt: "Buat halaman /checkout dan Server Action buatPesanan yang memvalidasi keranjang, tanggal H-2, kuota, metode terima, dan skema bayar di server, lalu dalam satu transaksi mengunci baris kuota dengan SELECT FOR UPDATE, menghitung pesanan aktif, dan menyimpan pesanan beserta detailnya hanya bila masih ada slot."
//   Tugas 9 · Jiyad
// Mengembalikan kode pesanan lewat state.nilai; browser yang mengosongkan keranjang lalu pindah ke halaman pesanan,
// karena keranjang ada di localStorage yang tidak terjangkau dari server.
export async function buatPesanan(_state: HasilAksi, formData: FormData): Promise<HasilAksi> {
  const pelanggan = await wajibPelangganLengkap('/checkout');

  const { nilaiForm, keranjang } = bacaFormCheckout(formData);
  const hasil = skemaCheckout.safeParse({ ...nilaiForm, keranjang });
  if (!hasil.success) {
    return {
      berhasil: false,
      pesan: 'Periksa kembali isian yang ditandai.',
      galat: z.flattenError(hasil.error).fieldErrors,
      nilai: nilaiForm,
    };
  }

  // Kode pesanan dibaca sebelum disimpan, jadi dua pelanggan serentak bisa mendapat nomor sama.
  // uq_pesanan_kode menolak yang kedua, dan seluruh transaksi diulang (paling banyak 3 kali).
  for (let percobaan = 1; percobaan <= 3; percobaan++) {
    try {
      const kode = await simpanPesananDalamTransaksi(pelanggan.idPengguna, hasil.data);
      revalidatePath('/pesanan');
      return { berhasil: true, pesan: 'Pesanan berhasil dibuat.', nilai: { kode } };
    } catch (e) {
      const bentrokKode = ambilGalatPg(e)?.constraint === 'uq_pesanan_kode';
      if (bentrokKode && percobaan < 3) continue;
      return {
        berhasil: false,
        pesan: terjemahkanGalatDb(e, {
          uq_pesanan_kode: 'Sistem sedang sibuk membuat pesanan. Silakan coba lagi.',
          ck_pesanan_kirim: 'Pesanan yang dikirim wajib alamat dan memakai DP 50%.',
        }),
        nilai: nilaiForm,
      };
    }
  }

  return { berhasil: false, pesan: 'Pesanan belum berhasil dibuat. Silakan coba lagi.', nilai: nilaiForm };
}
