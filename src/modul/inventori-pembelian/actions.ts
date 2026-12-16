'use server';

import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { db } from '@/lib/db';
import { ambilGalatPg, terjemahkanGalatDb } from '@/lib/db/galat';
import { bahanBaku, supplier } from '@/lib/db/skema';
import type { HasilAksi } from '@/lib/util/hasil-aksi';
import { skemaBahan, skemaSupplier, ubahKeId } from './validasi';

// [AI] prompt: "Buat form tambah dan ubah supplier di /admin/supplier/baru dan /admin/supplier/[id]/ubah dengan validasi di browser, serta Server Action tambahSupplier dan ubahSupplier."
// Tugas 7 · Gerry
const PESAN_CONSTRAINT_SUPPLIER = {
  uq_supplier_nama_toko: 'Nama toko sudah terdaftar.',
};

// [AI] prompt: "Buat form tambah dan ubah bahan baku di /admin/bahan/baru dan /admin/bahan/[id]/ubah dengan pilihan supplier langganan, validasi di browser, serta Server Action tambahBahan dan ubahBahan tanpa mengubah stok saat ini."
// Tugas 7 · Gerry
const PESAN_CONSTRAINT_BAHAN = {
  uq_bahan_baku_nama: 'Nama bahan sudah terdaftar.',
  ck_bahan_jenis: 'Jenis hanya boleh bahan atau kemasan.',
  ck_bahan_stok_minimum: 'Stok minimum tidak boleh negatif.',
  ck_bahan_kelipatan: 'Kelipatan beli harus lebih dari 0.',
  fk_bahan_baku_supplier: 'Supplier langganan tidak ditemukan.',
};

function ambilIsianSupplier(formData: FormData): Record<string, string> {
  return {
    namaToko: String(formData.get('namaToko') ?? ''),
    namaKontak: String(formData.get('namaKontak') ?? ''),
    noHp: String(formData.get('noHp') ?? ''),
    alamat: String(formData.get('alamat') ?? ''),
    barangDipasok: String(formData.get('barangDipasok') ?? ''),
    statusAktif: String(formData.get('statusAktif') ?? 'false'),
  };
}

function ambilIsianBahan(formData: FormData): Record<string, string> {
  return {
    namaBahan: String(formData.get('namaBahan') ?? ''),
    jenis: String(formData.get('jenis') ?? ''),
    satuan: String(formData.get('satuan') ?? ''),
    stokMinimum: String(formData.get('stokMinimum') ?? ''),
    kelipatanBeli: String(formData.get('kelipatanBeli') ?? ''),
    idSupplier: String(formData.get('idSupplier') ?? ''),
    statusAktif: String(formData.get('statusAktif') ?? 'false'),
  };
}

// [AI] prompt: "Buat form tambah dan ubah supplier di /admin/supplier/baru dan /admin/supplier/[id]/ubah dengan validasi di browser, serta Server Action tambahSupplier dan ubahSupplier."
// Tugas 7 · Gerry
export async function tambahSupplier(
  _stateSebelum: HasilAksi,
  formData: FormData,
): Promise<HasilAksi> {
  const nilai = ambilIsianSupplier(formData);
  const hasil = skemaSupplier.safeParse(nilai);
  if (!hasil.success) {
    return {
      berhasil: false,
      pesan: 'Periksa kembali isian yang ditandai.',
      galat: z.flattenError(hasil.error).fieldErrors,
      nilai,
    };
  }

  try {
    await db.insert(supplier).values({
      namaToko: hasil.data.namaToko,
      namaKontak: hasil.data.namaKontak,
      noHp: hasil.data.noHp,
      alamat: hasil.data.alamat,
      barangDipasok: hasil.data.barangDipasok,
      statusAktif: hasil.data.statusAktif,
    });
  } catch (e) {
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT_SUPPLIER),
      nilai,
    };
  }

  revalidatePath('/admin/supplier');
  revalidatePath('/admin/bahan');
  redirect('/admin/supplier?pesan=ditambah');
}

// [AI] prompt: "Buat form tambah dan ubah supplier di /admin/supplier/baru dan /admin/supplier/[id]/ubah dengan validasi di browser, serta Server Action tambahSupplier dan ubahSupplier."
// Tugas 7 · Gerry
export async function ubahSupplier(
  idSupplier: number,
  _stateSebelum: HasilAksi,
  formData: FormData,
): Promise<HasilAksi> {
  const nilai = ambilIsianSupplier(formData);
  const id = ubahKeId(idSupplier);
  if (id === null) {
    return { berhasil: false, pesan: 'Data supplier tidak ditemukan.', nilai };
  }

  const hasil = skemaSupplier.safeParse(nilai);
  if (!hasil.success) {
    return {
      berhasil: false,
      pesan: 'Periksa kembali isian yang ditandai.',
      galat: z.flattenError(hasil.error).fieldErrors,
      nilai,
    };
  }

  try {
    const diubah = await db
      .update(supplier)
      .set({
        namaToko: hasil.data.namaToko,
        namaKontak: hasil.data.namaKontak,
        noHp: hasil.data.noHp,
        alamat: hasil.data.alamat,
        barangDipasok: hasil.data.barangDipasok,
        statusAktif: hasil.data.statusAktif,
      })
      .where(eq(supplier.idSupplier, id))
      .returning({ idSupplier: supplier.idSupplier });

    if (diubah.length === 0) {
      return {
        berhasil: false,
        pesan: 'Data supplier tidak ditemukan. Mungkin sudah dihapus.',
        nilai,
      };
    }
  } catch (e) {
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT_SUPPLIER),
      nilai,
    };
  }

  revalidatePath('/admin/supplier');
  revalidatePath('/admin/bahan');
  redirect('/admin/supplier?pesan=diubah');
}

// [AI] prompt: "Tambahkan aksi hapus supplier dengan konfirmasi dan aksi aktifkan/nonaktifkan, dengan pesan yang jelas bila supplier masih dirujuk bahan baku atau pembelian."
// Tugas 7 · Gerry
export async function hapusSupplier(idSupplier: number): Promise<HasilAksi> {
  const id = ubahKeId(idSupplier);
  if (id === null) {
    return { berhasil: false, pesan: 'Data supplier tidak ditemukan.' };
  }

  const [target] = await db
    .select({ namaToko: supplier.namaToko })
    .from(supplier)
    .where(eq(supplier.idSupplier, id))
    .limit(1);

  if (!target) {
    revalidatePath('/admin/supplier');
    return {
      berhasil: false,
      pesan: 'Data supplier tidak ditemukan. Mungkin sudah dihapus.',
    };
  }

  try {
    await db.delete(supplier).where(eq(supplier.idSupplier, id));
  } catch (e) {
    if (ambilGalatPg(e)?.kode === '23503') {
      return {
        berhasil: false,
        pesan: `Supplier ${target.namaToko} masih menjadi supplier langganan bahan atau punya riwayat pembelian. Gunakan tombol Nonaktifkan.`,
      };
    }
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT_SUPPLIER),
    };
  }

  revalidatePath('/admin/supplier');
  revalidatePath('/admin/bahan');
  return { berhasil: true, pesan: 'Supplier berhasil dihapus.' };
}

// [AI] prompt: "Tambahkan aksi hapus supplier dengan konfirmasi dan aksi aktifkan/nonaktifkan, dengan pesan yang jelas bila supplier masih dirujuk bahan baku atau pembelian."
// Tugas 7 · Gerry
export async function ubahStatusSupplier(
  idSupplier: number,
  statusAktifBaru: boolean,
) {
  const id = ubahKeId(idSupplier);
  if (id !== null) {
    await db
      .update(supplier)
      .set({ statusAktif: statusAktifBaru })
      .where(eq(supplier.idSupplier, id));
  }
  revalidatePath('/admin/supplier');
  revalidatePath('/admin/bahan');
  redirect('/admin/supplier?pesan=status');
}

// [AI] prompt: "Buat form tambah dan ubah bahan baku di /admin/bahan/baru dan /admin/bahan/[id]/ubah dengan pilihan supplier langganan, validasi di browser, serta Server Action tambahBahan dan ubahBahan tanpa mengubah stok saat ini."
// Tugas 7 · Gerry
// Bahan baru selalu dimulai dengan stok 0 karena stok hanya masuk lewat pembelian atau penyesuaian (AB-10).
export async function tambahBahan(
  _stateSebelum: HasilAksi,
  formData: FormData,
): Promise<HasilAksi> {
  const nilai = ambilIsianBahan(formData);
  const hasil = skemaBahan.safeParse(nilai);
  if (!hasil.success) {
    return {
      berhasil: false,
      pesan: 'Periksa kembali isian yang ditandai.',
      galat: z.flattenError(hasil.error).fieldErrors,
      nilai,
    };
  }

  try {
    await db.insert(bahanBaku).values({
      namaBahan: hasil.data.namaBahan,
      jenis: hasil.data.jenis,
      satuan: hasil.data.satuan,
      stokSaatIni: '0',
      stokMinimum: String(hasil.data.stokMinimum),
      kelipatanBeli: String(hasil.data.kelipatanBeli),
      idSupplier: hasil.data.idSupplier,
      statusAktif: hasil.data.statusAktif,
    });
  } catch (e) {
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT_BAHAN),
      nilai,
    };
  }

  revalidatePath('/admin/bahan');
  revalidatePath('/admin/supplier');
  redirect('/admin/bahan?pesan=ditambah');
}

// [AI] prompt: "Buat form tambah dan ubah bahan baku di /admin/bahan/baru dan /admin/bahan/[id]/ubah dengan pilihan supplier langganan, validasi di browser, serta Server Action tambahBahan dan ubahBahan tanpa mengubah stok saat ini."
// Tugas 7 · Gerry
// ubahBahan sengaja tidak pernah menulis stok_saat_ini maupun harga_satuan_terakhir.
export async function ubahBahan(
  idBahan: number,
  _stateSebelum: HasilAksi,
  formData: FormData,
): Promise<HasilAksi> {
  const nilai = ambilIsianBahan(formData);
  const id = ubahKeId(idBahan);
  if (id === null) {
    return { berhasil: false, pesan: 'Data bahan baku tidak ditemukan.', nilai };
  }

  const hasil = skemaBahan.safeParse(nilai);
  if (!hasil.success) {
    return {
      berhasil: false,
      pesan: 'Periksa kembali isian yang ditandai.',
      galat: z.flattenError(hasil.error).fieldErrors,
      nilai,
    };
  }

  try {
    const diubah = await db
      .update(bahanBaku)
      .set({
        namaBahan: hasil.data.namaBahan,
        jenis: hasil.data.jenis,
        satuan: hasil.data.satuan,
        stokMinimum: String(hasil.data.stokMinimum),
        kelipatanBeli: String(hasil.data.kelipatanBeli),
        idSupplier: hasil.data.idSupplier,
        statusAktif: hasil.data.statusAktif,
      })
      .where(eq(bahanBaku.idBahan, id))
      .returning({ idBahan: bahanBaku.idBahan });

    if (diubah.length === 0) {
      return {
        berhasil: false,
        pesan: 'Data bahan baku tidak ditemukan. Mungkin sudah dihapus.',
        nilai,
      };
    }
  } catch (e) {
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT_BAHAN),
      nilai,
    };
  }

  revalidatePath('/admin/bahan');
  revalidatePath('/admin/supplier');
  redirect('/admin/bahan?pesan=diubah');
}

// [AI] prompt: "Tambahkan aksi hapus bahan baku dengan konfirmasi dan aksi aktifkan/nonaktifkan, dengan pesan yang jelas bila bahan sudah dipakai resep, pembelian, atau riwayat stok."
// Tugas 7 · Gerry
export async function hapusBahan(idBahan: number): Promise<HasilAksi> {
  const id = ubahKeId(idBahan);
  if (id === null) {
    return { berhasil: false, pesan: 'Data bahan baku tidak ditemukan.' };
  }

  const [target] = await db
    .select({ namaBahan: bahanBaku.namaBahan })
    .from(bahanBaku)
    .where(eq(bahanBaku.idBahan, id))
    .limit(1);

  if (!target) {
    revalidatePath('/admin/bahan');
    return {
      berhasil: false,
      pesan: 'Data bahan baku tidak ditemukan. Mungkin sudah dihapus.',
    };
  }

  try {
    await db.delete(bahanBaku).where(eq(bahanBaku.idBahan, id));
  } catch (e) {
    if (ambilGalatPg(e)?.kode === '23503') {
      return {
        berhasil: false,
        pesan: `Bahan ${target.namaBahan} sudah dipakai di resep, pembelian, atau riwayat stok. Gunakan tombol Nonaktifkan.`,
      };
    }
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT_BAHAN),
    };
  }

  revalidatePath('/admin/bahan');
  revalidatePath('/admin/supplier');
  return { berhasil: true, pesan: 'Bahan baku berhasil dihapus.' };
}

// [AI] prompt: "Tambahkan aksi hapus bahan baku dengan konfirmasi dan aksi aktifkan/nonaktifkan, dengan pesan yang jelas bila bahan sudah dipakai resep, pembelian, atau riwayat stok."
// Tugas 7 · Gerry
export async function ubahStatusBahan(
  idBahan: number,
  statusAktifBaru: boolean,
) {
  const id = ubahKeId(idBahan);
  if (id !== null) {
    await db
      .update(bahanBaku)
      .set({ statusAktif: statusAktifBaru })
      .where(eq(bahanBaku.idBahan, id));
  }
  revalidatePath('/admin/bahan');
  revalidatePath('/admin/supplier');
  redirect('/admin/bahan?pesan=status');
}
