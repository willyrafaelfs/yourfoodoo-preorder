'use server';

import { and, eq, inArray } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
// [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
//   Tugas 8 · Gerry
import { wajibPeran } from '@/lib/auth';
import { db, type Transaksi } from '@/lib/db';
import { ambilGalatPg, GalatAplikasi, terjemahkanGalatDb } from '@/lib/db/galat';
// [AI] prompt: "Tambahkan form penerimaan di detail PO dan Server Action terimaPO yang dalam satu transaksi mencatat jumlah nyata, harga, dan ongkir, menambah stok lewat catatMutasiStok, memperbarui harga terakhir bahan, lalu mengubah status menjadi diterima."
//   Tugas 8 · Gerry
import { catatMutasiStok } from '@/modul/pembayaran-produksi/stok';
import {
  bahanBaku,
  detailPembelian,
  pembelianBahan,
  supplier,
} from '@/lib/db/skema';
import type { HasilAksi } from '@/lib/util/hasil-aksi';
import { buatNomorPoBerikutnya, simpanDenganNomorPo } from './nomor';
import {
  type DataFormEceran,
  type DataFormPo,
  skemaBahan,
  skemaFormEceran,
  skemaFormPo,
  skemaSupplier,
  skemaTerimaPo,
  tanggalPoBolehDipakai,
  ubahKeId,
} from './validasi';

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
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  await wajibPeran('admin');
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
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  await wajibPeran('admin');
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
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  await wajibPeran('admin');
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
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  await wajibPeran('admin');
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
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  await wajibPeran('admin');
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
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  await wajibPeran('admin');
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
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  await wajibPeran('admin');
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
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  await wajibPeran('admin');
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

// ============================================================================
// Tugas 8 — Modul Pembelian Bahan (W-14) dan Penerimaan PO (W-15) + B.3
// ============================================================================

// [AI] prompt: "Buat halaman /admin/pembelian/baru dengan form PO berbaris bahan dinamis dan Server Action tambahPO yang memvalidasi di server lalu menyimpan header dan detail dalam satu transaksi."
//   Tugas 8 · Gerry
export type InputBarisPoMentah = {
  idBahan: string;
  qtyDipesan: string;
  hargaSatuan: string;
};

// [AI] prompt: "Buat halaman /admin/pembelian/baru dengan form PO berbaris bahan dinamis dan Server Action tambahPO yang memvalidasi di server lalu menyimpan header dan detail dalam satu transaksi."
//   Tugas 8 · Gerry
export type InputFormPoMentah = {
  idSupplier: string;
  tanggal: string;
  caraTerima: string;
  catatan: string;
  items: InputBarisPoMentah[];
};

// [AI] prompt: "Buat halaman /admin/pembelian/baru dengan form PO berbaris bahan dinamis dan Server Action tambahPO yang memvalidasi di server lalu menyimpan header dan detail dalam satu transaksi."
//   Tugas 8 · Gerry
const PESAN_CONSTRAINT_PO = {
  uq_pembelian_nomor: 'Nomor PO bentrok. Silakan coba simpan lagi.',
  uq_detail_pembelian: 'Satu bahan hanya boleh dipilih satu kali dalam satu PO.',
  ck_pembelian_cara_terima: 'Pilih cara terima (ambil atau kirim).',
  ck_detail_beli_dipesan: 'Jumlah dipesan harus lebih dari 0.',
  ck_detail_beli_harga: 'Harga satuan tidak boleh negatif.',
  fk_pembelian_supplier: 'Pilih supplier yang masih aktif.',
  fk_detail_beli_bahan: 'Pilih bahan baku yang masih aktif.',
};

// [AI] prompt: "Buat halaman /admin/pembelian/baru dengan form PO berbaris bahan dinamis dan Server Action tambahPO yang memvalidasi di server lalu menyimpan header dan detail dalam satu transaksi."
//   Tugas 8 · Gerry
function normalisasiInputFormPo(input: unknown): InputFormPoMentah {
  const data =
    typeof input === 'object' && input !== null
      ? (input as Record<string, unknown>)
      : {};
  const ambilTeks = (nilai: unknown) =>
    typeof nilai === 'string' ? nilai : nilai == null ? '' : String(nilai);
  const items = Array.isArray(data.items) ? data.items.slice(0, 21) : [];

  return {
    idSupplier: ambilTeks(data.idSupplier),
    tanggal: ambilTeks(data.tanggal),
    caraTerima: ambilTeks(data.caraTerima),
    catatan: ambilTeks(data.catatan),
    items: items.map((item) => {
      const baris =
        typeof item === 'object' && item !== null
          ? (item as Record<string, unknown>)
          : {};
      return {
        idBahan: ambilTeks(baris.idBahan),
        qtyDipesan: ambilTeks(baris.qtyDipesan),
        hargaSatuan: ambilTeks(baris.hargaSatuan),
      };
    }),
  };
}

// [AI] prompt: "Buat halaman /admin/pembelian/baru dengan form PO berbaris bahan dinamis dan Server Action tambahPO yang memvalidasi di server lalu menyimpan header dan detail dalam satu transaksi."
//   Tugas 8 · Gerry
// Validasi server lengkap (B.3): struktur Zod + keberadaan & status aktif di DB + duplikasi bahan.
// [AI] prompt: "tutup PR nya, kemudian punya gerry yang sudah benar kita approve lalu perbaikannya aku yang buat" (memperbaiki: aplikasi macet saat banyak PO disimpan bersamaan; PO dengan supplier nonaktif tidak bisa diubah)
//   Tugas 8 · Willy
// `koneksi` diisi `tx` bila dipanggil di dalam transaksi. Memakai `db` di sana meminta koneksi kedua; bila semua
// koneksi pool sedang dipegang transaksi yang saling menunggu, seluruh aplikasi ikut berhenti.
// `poLama`: supplier dan bahan yang sudah ada di PO tetap boleh dipakai walaupun kini nonaktif.
async function validasiFormPoServer(
  mentah: InputFormPoMentah,
  koneksi: typeof db | Transaksi = db,
  poLama: { idSupplier: number | null; idBahan: number[] } = { idSupplier: null, idBahan: [] },
): Promise<{ data?: DataFormPo; galat?: Record<string, string[]>; pesan?: string }> {
  const galat: Record<string, string[]> = {};
  const hasil = skemaFormPo.safeParse(mentah);

  if (!hasil.success) {
    for (const issue of hasil.error.issues) {
      const kunci = issue.path.join('.');
      if (kunci) {
        galat[kunci] = galat[kunci] ?? [];
        galat[kunci].push(issue.message);
      }
    }
  }

  // [AI] prompt: "Aktifkan tab Catat eceran di /admin/pembelian dengan form supplier atau toko eceran, tanggal, dan baris bahan yang disimpan sebagai pembelian jenis eceran berstatus diterima dengan nomor EC-yymm-nnn, lalu dalam satu transaksi menambah stok lewat catatMutasiStok dan memperbarui harga terakhir bahan."
  //   Tugas 9 · Gerry
  await periksaSupplierDanBahanDiDb(mentah, galat, koneksi, poLama);

  if (Object.keys(galat).length > 0 || !hasil.success) {
    return {
      galat,
      pesan: 'Periksa kembali isian form PO yang ditandai.',
    };
  }

  return { data: hasil.data };
}

// [AI] prompt: "Buat halaman /admin/pembelian/baru dengan form PO berbaris bahan dinamis dan Server Action tambahPO yang memvalidasi di server lalu menyimpan header dan detail dalam satu transaksi."
//   Tugas 8 · Gerry
// [AI] prompt: "Aktifkan tab Catat eceran di /admin/pembelian dengan form supplier atau toko eceran, tanggal, dan baris bahan yang disimpan sebagai pembelian jenis eceran berstatus diterima dengan nomor EC-yymm-nnn, lalu dalam satu transaksi menambah stok lewat catatMutasiStok dan memperbarui harga terakhir bahan."
//   Tugas 9 · Gerry
// Bagian validasi PO yang membaca basis data, dipisah dari validasiFormPoServer agar dipakai juga oleh
// belanja eceran: supplier ada dan aktif, bahan ada dan aktif, dan satu bahan tidak dipilih dua kali.
// Galat ditambahkan ke objek `galat` milik pemanggil.
async function periksaSupplierDanBahanDiDb(
  mentah: { idSupplier: string; items: InputBarisPoMentah[] },
  galat: Record<string, string[]>,
  koneksi: typeof db | Transaksi = db,
  poLama: { idSupplier: number | null; idBahan: number[] } = { idSupplier: null, idBahan: [] },
): Promise<void> {
  // Periksa keberadaan & status aktif supplier di basis data
  const idSup = ubahKeId(mentah.idSupplier);
  if (idSup !== null) {
    const [sup] = await koneksi
      .select({ statusAktif: supplier.statusAktif })
      .from(supplier)
      .where(eq(supplier.idSupplier, idSup))
      .limit(1);
    if (!sup || (!sup.statusAktif && idSup !== poLama.idSupplier)) {
      galat.idSupplier = ['Pilih supplier yang masih aktif.'];
    }
  } else if (!galat.idSupplier) {
    galat.idSupplier = ['Pilih supplier yang masih aktif.'];
  }

  // Periksa keberadaan, status aktif, dan duplikasi tiap baris bahan
  const daftarIdBahan = mentah.items
    .map((item) => ubahKeId(item.idBahan))
    .filter((id): id is number => id !== null);

  const petaBahan = new Map<number, { namaBahan: string; statusAktif: boolean }>();
  if (daftarIdBahan.length > 0) {
    const barisBahan = await koneksi
      .select({
        idBahan: bahanBaku.idBahan,
        namaBahan: bahanBaku.namaBahan,
        statusAktif: bahanBaku.statusAktif,
      })
      .from(bahanBaku)
      .where(inArray(bahanBaku.idBahan, daftarIdBahan));
    for (const b of barisBahan) {
      petaBahan.set(b.idBahan, { namaBahan: b.namaBahan, statusAktif: b.statusAktif });
    }
  }

  const bahanSudahDipilih = new Set<number>();
  const idBahanPoLamaSet = new Set(poLama.idBahan);
  for (let i = 0; i < mentah.items.length; i++) {
    const baris = mentah.items[i];
    const idBahan = ubahKeId(baris.idBahan);
    const bahan = idBahan ? petaBahan.get(idBahan) : undefined;
    const namaBahan = bahan?.namaBahan;
    const labelBaris = namaBahan ?? `baris ${i + 1}`;

    if (
      !idBahan ||
      !bahan ||
      (!bahan.statusAktif && !idBahanPoLamaSet.has(idBahan))
    ) {
      galat[`items.${i}.idBahan`] = [`Pilih bahan aktif pada baris ${i + 1}.`];
    } else if (bahanSudahDipilih.has(idBahan)) {
      galat[`items.${i}.idBahan`] = [`${namaBahan} dipilih dua kali.`];
    } else {
      bahanSudahDipilih.add(idBahan);
    }

    if (galat[`items.${i}.qtyDipesan`]) {
      galat[`items.${i}.qtyDipesan`] = [
        `Jumlah ${labelBaris} harus lebih dari 0 sampai 99.999.`,
      ];
    }
    if (galat[`items.${i}.hargaSatuan`]) {
      galat[`items.${i}.hargaSatuan`] = [
        `Harga satuan ${labelBaris} harus 0 sampai 100.000.000.`,
      ];
    }
  }
}

// [AI] prompt: "Buat halaman /admin/pembelian/baru dengan form PO berbaris bahan dinamis dan Server Action tambahPO yang memvalidasi di server lalu menyimpan header dan detail dalam satu transaksi."
//   Tugas 8 · Gerry
export async function tambahPO(input: unknown): Promise<HasilAksi> {
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  const admin = await wajibPeran('admin');
  const mentah = normalisasiInputFormPo(input);
  const valid = await validasiFormPoServer(mentah);
  if (!valid.data) {
    return {
      berhasil: false,
      pesan: valid.pesan,
      galat: valid.galat,
    };
  }

  // [AI] prompt: "Perbaiki batas tanggal PO agar tambah tetap maksimal 30 hari, sedangkan ubah boleh mempertahankan tanggal lama yang sama."
  //   Tugas 8 · Gerry
  if (!tanggalPoBolehDipakai(valid.data.tanggal)) {
    return {
      berhasil: false,
      pesan: 'Tanggal PO paling lama 30 hari ke belakang.',
      galat: { tanggal: ['Tanggal PO paling lama 30 hari ke belakang.'] },
    };
  }

  let nomorBaru = '';
  try {
    const data = valid.data;

    nomorBaru = await simpanDenganNomorPo(async () =>
      db.transaction(async (tx) => {
        const nomor = await buatNomorPoBerikutnya(tx, data.tanggal);
        const [po] = await tx
          .insert(pembelianBahan)
          .values({
            nomor,
            jenis: 'po',
            idSupplier: data.idSupplier,
            dicatatOleh: admin.idPengguna,
            tanggal: data.tanggal,
            caraTerima: data.caraTerima,
            status: 'dipesan',
            catatan: data.catatan,
          })
          .returning({ idPembelian: pembelianBahan.idPembelian });

        await tx.insert(detailPembelian).values(
          data.items.map((item) => ({
            idPembelian: po.idPembelian,
            idBahan: item.idBahan,
            qtyDipesan: item.qtyDipesan.toFixed(3),
            hargaSatuan: item.hargaSatuan.toFixed(2),
          })),
        );
        return nomor;
      }),
    );
  } catch (e) {
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT_PO),
    };
  }

  revalidatePath('/admin/pembelian');
  redirect(`/admin/pembelian/${nomorBaru}?pesan=ditambah`);
}

// [AI] prompt: "Buat halaman detail PO /admin/pembelian/[nomor], form ubah PO, dan aksi hapus PO yang hanya berlaku untuk status dipesan, masing-masing dalam transaksi dengan penguncian baris."
//   Tugas 8 · Gerry
export async function ubahPO(
  nomor: string,
  input: unknown,
): Promise<HasilAksi> {
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  await wajibPeran('admin');
  const mentah = normalisasiInputFormPo(input);

  try {
    // [AI] prompt: "Izinkan edit PO lama tetap memakai bahan yang sudah nonaktif hanya jika bahan itu memang ada pada detail PO saat ini."
    //   Tugas 8 · Gerry
    let galatValidasi: { pesan?: string; galat?: Record<string, string[]> } | undefined;
    await db.transaction(async (tx) => {
      const [po] = await tx
        .select()
        .from(pembelianBahan)
        .where(eq(pembelianBahan.nomor, nomor))
        .for('update');

      if (!po) {
        throw new GalatAplikasi('PO_TIDAK_ADA', 'Data PO tidak ditemukan.');
      }
      if (po.jenis !== 'po' || po.status !== 'dipesan') {
        throw new GalatAplikasi(
          'STATUS_TIDAK_SAH',
          `PO ${po.nomor} sudah berstatus "${po.status}" dan tidak dapat diubah.`,
        );
      }
      const detailLama = await tx
        .select({ idBahan: detailPembelian.idBahan })
        .from(detailPembelian)
        .where(eq(detailPembelian.idPembelian, po.idPembelian));
      const valid = await validasiFormPoServer(mentah, tx, {
        idSupplier: po.idSupplier,
        idBahan: detailLama.map((item) => item.idBahan),
      });
      if (!valid.data) {
        galatValidasi = { pesan: valid.pesan, galat: valid.galat };
        return;
      }
      const data = valid.data;
      // [AI] prompt: "Perbaiki batas tanggal PO agar tambah tetap maksimal 30 hari, sedangkan ubah boleh mempertahankan tanggal lama yang sama."
      //   Tugas 8 · Gerry
      if (!tanggalPoBolehDipakai(data.tanggal, po.tanggal)) {
        throw new GalatAplikasi(
          'TANGGAL_PO_TERLALU_LAMA',
          'Tanggal PO paling lama 30 hari ke belakang, kecuali tanggal lama dipertahankan.',
        );
      }

      await tx
        .update(pembelianBahan)
        .set({
          idSupplier: data.idSupplier,
          tanggal: data.tanggal,
          caraTerima: data.caraTerima,
          catatan: data.catatan,
        })
        .where(eq(pembelianBahan.idPembelian, po.idPembelian));

      await tx
        .delete(detailPembelian)
        .where(eq(detailPembelian.idPembelian, po.idPembelian));

      await tx.insert(detailPembelian).values(
        data.items.map((item) => ({
          idPembelian: po.idPembelian,
          idBahan: item.idBahan,
          qtyDipesan: item.qtyDipesan.toFixed(3),
          hargaSatuan: item.hargaSatuan.toFixed(2),
        })),
      );
    });
    if (galatValidasi) {
      return {
        berhasil: false,
        pesan: galatValidasi.pesan,
        galat: galatValidasi.galat,
      };
    }
  } catch (e) {
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT_PO),
    };
  }

  revalidatePath('/admin/pembelian');
  revalidatePath(`/admin/pembelian/${nomor}`);
  redirect(`/admin/pembelian/${nomor}?pesan=diubah`);
}

// [AI] prompt: "Buat halaman detail PO /admin/pembelian/[nomor], form ubah PO, dan aksi hapus PO yang hanya berlaku untuk status dipesan, masing-masing dalam transaksi dengan penguncian baris."
//   Tugas 8 · Gerry
export async function hapusPO(nomor: string): Promise<HasilAksi> {
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  await wajibPeran('admin');
  try {
    await db.transaction(async (tx) => {
      const [po] = await tx
        .select()
        .from(pembelianBahan)
        .where(eq(pembelianBahan.nomor, nomor))
        .for('update');

      if (!po) {
        throw new GalatAplikasi('PO_TIDAK_ADA', 'Data PO tidak ditemukan.');
      }
      if (po.status === 'diterima') {
        throw new GalatAplikasi(
          'PO_SUDAH_DITERIMA',
          'PO yang sudah diterima tidak bisa dihapus karena sudah menambah stok.',
        );
      }
      if (po.status !== 'dipesan') {
        throw new GalatAplikasi(
          'STATUS_TIDAK_SAH',
          `PO ${po.nomor} sudah berstatus "${po.status}" dan tidak dapat dihapus.`,
        );
      }

      // detail_pembelian ikut terhapus lewat ON DELETE CASCADE
      await tx
        .delete(pembelianBahan)
        .where(eq(pembelianBahan.idPembelian, po.idPembelian));
    });
  } catch (e) {
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT_PO),
    };
  }

  revalidatePath('/admin/pembelian');
  return { berhasil: true, pesan: `PO ${nomor} berhasil dihapus.` };
}

// [AI] prompt: "Tambahkan form penerimaan di detail PO dan Server Action terimaPO yang dalam satu transaksi mencatat jumlah nyata, harga, dan ongkir, menambah stok lewat catatMutasiStok, memperbarui harga terakhir bahan, lalu mengubah status menjadi diterima."
//   Tugas 8 · Gerry
export async function terimaPO(
  nomor: string,
  input: unknown,
): Promise<HasilAksi> {
  // [AI] prompt: "Pasang wajibPeran('admin') di setiap halaman dan Server Action modul supplier, bahan baku, dan pembelian, isi dicatat_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-gerry.md."
  //   Tugas 8 · Gerry
  const admin = await wajibPeran('admin');
  const hasil = skemaTerimaPo.safeParse(input);
  if (!hasil.success) {
    // [AI] prompt: "Sebut nama bahan atau nomor baris pada galat validasi penerimaan PO."
    //   Tugas 8 · Gerry
    const itemsInput =
      typeof input === 'object' && input !== null && 'items' in input && Array.isArray(input.items)
        ? input.items
        : [];
    // [AI] prompt: "Sebut nama bahan atau nomor baris pada galat validasi penerimaan PO."
    //   Tugas 8 · Gerry
    const pesan = hasil.error.issues
      .map((issue) => {
        const indeksItem = issue.path[0] === 'items' ? issue.path[1] : undefined;
        if (typeof indeksItem !== 'number') return issue.message;
        const itemInput = itemsInput[indeksItem];
        const namaBahan =
          typeof itemInput === 'object' && itemInput !== null && 'namaBahan' in itemInput &&
          typeof itemInput.namaBahan === 'string'
            ? itemInput.namaBahan
            : `Baris ${indeksItem + 1}`;
        return `${namaBahan}: ${issue.message}`;
      })
      .join(' ');
    return {
      berhasil: false,
      pesan: pesan || 'Periksa kembali isian penerimaan PO.',
      galat: z.flattenError(hasil.error).fieldErrors,
    };
  }

  try {
    const { tanggalDiterima, ongkirSupplier, items } = hasil.data;

    await db.transaction(async (tx) => {
      const [po] = await tx
        .select()
        .from(pembelianBahan)
        .where(eq(pembelianBahan.nomor, nomor))
        .for('update');

      if (!po) {
        throw new GalatAplikasi('PO_TIDAK_ADA', 'Data PO tidak ditemukan.');
      }
      if (po.jenis !== 'po' || po.status !== 'dipesan') {
        throw new GalatAplikasi(
          'STATUS_TIDAK_SAH',
          `PO ${po.nomor} sudah berstatus "${po.status}" dan tidak dapat diterima lagi.`,
        );
      }
      if (tanggalDiterima < po.tanggal) {
        throw new GalatAplikasi(
          'TANGGAL_TERIMA_TIDAK_SAH',
          `Tanggal diterima tidak boleh sebelum tanggal PO (${po.tanggal}).`,
        );
      }

      // [AI] prompt: "Tambahkan form penerimaan di detail PO dan Server Action terimaPO yang dalam satu transaksi mencatat jumlah nyata, harga, dan ongkir, menambah stok lewat catatMutasiStok, memperbarui harga terakhir bahan, lalu mengubah status menjadi diterima."
      //   Tugas 8 · Gerry
      const detailPo = await tx
        .select({
          idDetailPembelian: detailPembelian.idDetailPembelian,
          idBahan: detailPembelian.idBahan,
        })
        .from(detailPembelian)
        .where(eq(detailPembelian.idPembelian, po.idPembelian));
      const detailPoById = new Map(
        detailPo.map((baris) => [baris.idDetailPembelian, baris.idBahan]),
      );
      const idDetailDikirim = new Set(items.map((item) => item.idDetailPembelian));
      if (
        items.length !== detailPo.length ||
        idDetailDikirim.size !== detailPo.length ||
        items.some((item) => detailPoById.get(item.idDetailPembelian) !== item.idBahan)
      ) {
        throw new GalatAplikasi(
          'DETAIL_TIDAK_SAH',
          'Daftar bahan penerimaan tidak sesuai dengan detail PO.',
        );
      }

      let subtotal = 0;
      for (const item of items) {
        const qtyStr = item.qtyDiterima.toFixed(3);
        const hargaStr = item.hargaSatuan.toFixed(2);
        subtotal += item.qtyDiterima * item.hargaSatuan;

        await tx
          .update(detailPembelian)
          .set({ qtyDiterima: qtyStr, hargaSatuan: hargaStr })
          .where(
            and(
              eq(detailPembelian.idDetailPembelian, item.idDetailPembelian),
              eq(detailPembelian.idPembelian, po.idPembelian),
            ),
          );

        if (item.qtyDiterima > 0) {
          await catatMutasiStok(
            tx,
            item.idBahan,
            qtyStr,
            'masuk_pembelian',
            { dicatatOleh: admin.idPengguna, idPembelian: po.idPembelian },
          );
          await tx
            .update(bahanBaku)
            .set({ hargaSatuanTerakhir: hargaStr })
            .where(eq(bahanBaku.idBahan, item.idBahan));
        }
      }

      const totalBiaya = (subtotal + ongkirSupplier).toFixed(2);
      await tx
        .update(pembelianBahan)
        .set({
          status: 'diterima',
          tanggalDiterima,
          ongkirSupplier: ongkirSupplier.toFixed(2),
          totalBiaya,
        })
        .where(eq(pembelianBahan.idPembelian, po.idPembelian));
    });
  } catch (e) {
    return {
      berhasil: false,
      pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT_PO),
    };
  }

  revalidatePath('/admin/bahan');
  revalidatePath('/admin/pembelian');
  revalidatePath(`/admin/pembelian/${nomor}`);
  return {
    berhasil: true,
    pesan: 'Penerimaan PO berhasil dikonfirmasi dan stok bahan telah bertambah.',
  };
}

// ============================================================================
// Tugas 9 — Belanja eceran (W-14 tab Catat eceran)
// ============================================================================

// [AI] prompt: "Aktifkan tab Catat eceran di /admin/pembelian dengan form supplier atau toko eceran, tanggal, dan baris bahan yang disimpan sebagai pembelian jenis eceran berstatus diterima dengan nomor EC-yymm-nnn, lalu dalam satu transaksi menambah stok lewat catatMutasiStok dan memperbarui harga terakhir bahan."
//   Tugas 9 · Gerry
// Validasi server lengkap untuk eceran: struktur Zod + pemeriksaan basis data yang sama dengan PO.
async function validasiFormEceranServer(
  mentah: InputFormPoMentah & { ongkos: string },
): Promise<{ data?: DataFormEceran; galat?: Record<string, string[]>; pesan?: string }> {
  const galat: Record<string, string[]> = {};
  const hasil = skemaFormEceran.safeParse(mentah);

  if (!hasil.success) {
    for (const issue of hasil.error.issues) {
      const kunci = issue.path.join('.');
      if (kunci) {
        galat[kunci] = galat[kunci] ?? [];
        galat[kunci].push(issue.message);
      }
    }
  }

  await periksaSupplierDanBahanDiDb(mentah, galat);
  if (galat.idSupplier) {
    galat.idSupplier = ['Pilih supplier atau toko eceran yang masih aktif.'];
  }

  if (Object.keys(galat).length > 0 || !hasil.success) {
    return { galat, pesan: 'Periksa kembali isian belanja eceran yang ditandai.' };
  }
  return { data: hasil.data };
}

// [AI] prompt: "Aktifkan tab Catat eceran di /admin/pembelian dengan form supplier atau toko eceran, tanggal, dan baris bahan yang disimpan sebagai pembelian jenis eceran berstatus diterima dengan nomor EC-yymm-nnn, lalu dalam satu transaksi menambah stok lewat catatMutasiStok dan memperbarui harga terakhir bahan."
//   Tugas 9 · Gerry
// Belanja eceran langsung diterima (ck_eceran_langsung), jadi dalam SATU transaksi:
// 1) header pembelian jenis eceran berstatus diterima, tanggal diterima = tanggal belanja, tanpa cara terima;
// 2) detail dengan qty_diterima = qty yang dibeli;
// 3) stok bertambah lewat catatMutasiStok (menulis riwayat_stok masuk_pembelian);
// 4) harga_satuan_terakhir bahan diperbarui.
// Bila satu langkah gagal, semuanya dibatalkan sehingga stok tidak pernah bertambah tanpa catatan pembeliannya.
export async function catatEceran(input: unknown): Promise<HasilAksi> {
  const admin = await wajibPeran('admin');
  const dataInput =
    typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {};
  const mentah = {
    ...normalisasiInputFormPo(input),
    ongkos: typeof dataInput.ongkos === 'string' ? dataInput.ongkos : '',
  };

  const valid = await validasiFormEceranServer(mentah);
  if (!valid.data) {
    return { berhasil: false, pesan: valid.pesan, galat: valid.galat };
  }
  // Batas tanggal sama dengan PO: paling lama 30 hari ke belakang.
  if (!tanggalPoBolehDipakai(valid.data.tanggal)) {
    return {
      berhasil: false,
      pesan: 'Tanggal belanja paling lama 30 hari ke belakang.',
      galat: { tanggal: ['Tanggal belanja paling lama 30 hari ke belakang.'] },
    };
  }

  let nomorBaru = '';
  try {
    const data = valid.data;
    const subtotal = data.items.reduce((total, item) => total + item.qtyDipesan * item.hargaSatuan, 0);
    const totalBiaya = (subtotal + data.ongkos).toFixed(2);

    nomorBaru = await simpanDenganNomorPo(async () =>
      db.transaction(async (tx) => {
        const nomor = await buatNomorPoBerikutnya(tx, data.tanggal, 'EC');
        const [eceran] = await tx
          .insert(pembelianBahan)
          .values({
            nomor,
            jenis: 'eceran',
            idSupplier: data.idSupplier,
            dicatatOleh: admin.idPengguna,
            tanggal: data.tanggal,
            caraTerima: null,
            status: 'diterima',
            tanggalDiterima: data.tanggal,
            ongkirSupplier: data.ongkos.toFixed(2),
            totalBiaya,
            catatan: data.catatan,
          })
          .returning({ idPembelian: pembelianBahan.idPembelian });

        for (const item of data.items) {
          const qtyStr = item.qtyDipesan.toFixed(3);
          const hargaStr = item.hargaSatuan.toFixed(2);
          await tx.insert(detailPembelian).values({
            idPembelian: eceran.idPembelian,
            idBahan: item.idBahan,
            qtyDipesan: qtyStr,
            qtyDiterima: qtyStr,
            hargaSatuan: hargaStr,
          });
          await catatMutasiStok(tx, item.idBahan, qtyStr, 'masuk_pembelian', {
            dicatatOleh: admin.idPengguna,
            idPembelian: eceran.idPembelian,
          });
          await tx
            .update(bahanBaku)
            .set({ hargaSatuanTerakhir: hargaStr })
            .where(eq(bahanBaku.idBahan, item.idBahan));
        }
        return nomor;
      }),
    );
  } catch (e) {
    return { berhasil: false, pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT_PO) };
  }

  revalidatePath('/admin/bahan');
  revalidatePath('/admin/pembelian');
  revalidatePath('/dapur/stok');
  redirect(`/admin/pembelian/${nomorBaru}?pesan=ditambah`);
}
