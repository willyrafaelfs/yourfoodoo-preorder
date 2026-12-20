'use server';

import { and, count, eq, inArray, ne, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { wajibPeran } from '@/lib/auth';
import { db } from '@/lib/db';
import { bahanBaku, kue, kuotaHarian, pesanan, resepKue } from '@/lib/db/skema';
import {
  ambilGalatPg,
  terjemahkanGalatDb,
} from '@/lib/db/galat';
import type { HasilAksi } from '@/lib/util/hasil-aksi';
import { formatTanggal } from '@/lib/util/waktu-wib';
import { skemaKue, skemaKuota, skemaUbahKuotaTetap, type DataKue } from './validasi';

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

// [AI] prompt: "Buat halaman /admin/kue/baru berisi form tambah kue dan resepnya dengan validasi di browser, serta Server Action tambahKue yang menyimpan kue dan resep dalam satu transaksi."
//   Tugas 7 · Jiyad
// [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul kue, lalu jalankan lint dan build."
//   Tugas 8 · Jiyad
// Kue dan seluruh resep ditulis atomik agar tidak ada kue setengah tersimpan.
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

  try {
    if (!(await bahanResepMasihAktif(hasilValidasi.data))) {
      return {
        berhasil: false,
        galat: { resep: ['Pilih bahan baku yang masih aktif.'] },
        nilai: nilaiForm,
      };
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
// Resep lama dihapus lalu diisi ulang dalam transaksi yang sama dengan pembaruan kue.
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

  try {
    if (!(await bahanResepMasihAktif(hasilValidasi.data))) {
      return {
        berhasil: false,
        galat: { resep: ['Pilih bahan baku yang masih aktif.'] },
        nilai: nilaiForm,
      };
    }

    const kueAda = await db.transaction(async (tx) => {
      const [hasilUbah] = await tx
        .update(kue)
        .set({
          namaKue: hasilValidasi.data.namaKue,
          deskripsi: hasilValidasi.data.deskripsi ?? null,
          beratGram: hasilValidasi.data.beratGram,
          harga: String(hasilValidasi.data.harga),
          statusAktif: hasilValidasi.data.statusAktif,
        })
        .where(eq(kue.idKue, idKue))
        .returning({ idKue: kue.idKue });

      if (!hasilUbah) return false;

      await tx.delete(resepKue).where(eq(resepKue.idKue, idKue));
      await tx.insert(resepKue).values(
        hasilValidasi.data.resep.map((baris) => ({
          idKue,
          idBahan: baris.idBahan,
          takaran: baris.takaran,
        })),
      );
      return true;
    });

    if (!kueAda) {
      return { berhasil: false, pesan: 'Kue tidak ditemukan.', nilai: nilaiForm };
    }
  } catch (e) {
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT),
      nilai: nilaiForm,
    };
  }

  revalidatePath('/admin/kue');
  redirect('/admin/kue?pesan=diubah');
}

// [AI] prompt: "Tambahkan aksi hapus kue dengan konfirmasi dan aksi aktifkan/nonaktifkan, dengan pesan yang jelas bila kue sudah pernah dipesan sehingga ditolak oleh foreign key."
//   Tugas 7 · Jiyad
// [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul kue, lalu jalankan lint dan build."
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

  try {
    const terhapus = await db
      .delete(kue)
      .where(eq(kue.idKue, idKue))
      .returning({ idKue: kue.idKue });

    if (terhapus.length === 0) {
      return { berhasil: false, pesan: 'Kue tidak ditemukan.' };
    }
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
