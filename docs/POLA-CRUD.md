<!-- [AI] prompt: "Tulis AGENTS.md, docs/POLA-CRUD.md, dan README.md yang menjadi aturan bersama agar keempat modul dibangun dengan pola, tampilan, dan konvensi yang sama." -->

# Pola baku satu fitur CRUD

Semua modul membangun halaman kelola data dengan pola yang sama, supaya kode mudah direviu silang
dan bisa dijelaskan ke dosen dengan cara yang sama. Contoh di bawah memakai entitas **khayalan**
`contoh` (tabel `contoh`: `id_contoh`, `nama` unik, `harga` NUMERIC, `keterangan` opsional,
`status_aktif`). Ganti `contoh`/`Contoh` dengan entitas modulmu dan `nama-modul` dengan folder modulmu.

> Ingat: setiap blok kode yang dibantu AI diberi `// [AI] prompt: "<kalimat prompt persis>"` tepat di atasnya.
> Di contoh ini komentar itu tidak ditulis agar contoh tetap ringkas.

## 1. Struktur file

```
src/app/admin/contoh/
  page.tsx                    daftar (tabel + tombol Tambah)
  baru/page.tsx               form tambah
  [id]/ubah/page.tsx          form ubah
src/modul/nama-modul/
  queries.ts                  ambilDaftarContoh, ambilContohById
  actions.ts                  tambahContoh, ubahContoh, hapusContoh, ubahStatusContoh
  validasi.ts                 skemaContoh (Zod)
  komponen/form-contoh.tsx    form tambah/ubah (client)
  komponen/tabel-contoh.tsx   tabel daftar (server)
```

## 2. Padanan MVC (untuk penjelasan ke dosen)

| MVC | Di proyek ini | Contoh |
| --- | --- | --- |
| Route | folder `src/app/...` (nama folder = URL) | `src/app/admin/contoh/[id]/ubah/page.tsx` → `/admin/contoh/7/ubah` |
| Controller | `actions.ts` (tulis data) + Server Component `page.tsx` yang memanggil query | `tambahContoh()`, `HalamanDaftarContoh()` |
| Model | skema Drizzle (`src/lib/db/skema/`) + `queries.ts` | `contoh`, `ambilDaftarContoh()` |
| View | komponen di `komponen/` + JSX halaman | `FormContoh`, `TabelContoh` |

## 3. `validasi.ts` — satu skema untuk browser dan server

```ts
import { z } from 'zod';

// Dipakai dua kali: di browser (onSubmit) agar cepat, dan di server (actions.ts) agar aman.
export const skemaContoh = z.object({
  nama: z
    .string()
    .trim() // "   " dianggap kosong
    .min(1, { error: 'Nama wajib diisi.' })
    .max(100, { error: 'Nama paling banyak 100 karakter.' }),
  // Number("") = 0, jadi cek kosong dulu (abort: berhenti di sini bila kosong), baru diubah ke angka.
  // Number("12abc") = NaN dan Number("1e999") = Infinity; keduanya ditolak z.number().
  harga: z
    .string()
    .trim()
    .min(1, { error: 'Harga wajib diisi.', abort: true })
    .transform((teks) => Number(teks))
    .pipe(
      z
        .number({ error: 'Harga harus berupa angka.' })
        .min(0, { error: 'Harga tidak boleh negatif.' }),
    ),
  // Kolom opsional: string kosong disimpan sebagai NULL.
  keterangan: z
    .string()
    .trim()
    .max(255, { error: 'Keterangan paling banyak 255 karakter.' })
    .transform((teks) => (teks === '' ? null : teks)),
});

export type DataContoh = z.infer<typeof skemaContoh>;
```

## 4. `queries.ts` — baca data (Model)

```ts
import 'server-only';
import { asc, eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { contoh } from '@/lib/db/skema';

// SELECT * FROM contoh ORDER BY nama;
export async function ambilDaftarContoh() {
  return db.select().from(contoh).orderBy(asc(contoh.nama));
}

// SELECT * FROM contoh WHERE id_contoh = $1 LIMIT 1;
export async function ambilContohById(idContoh: number) {
  const [baris] = await db.select().from(contoh).where(eq(contoh.idContoh, idContoh)).limit(1);
  return baris ?? null;
}
```

Bila butuh data tabel lain, tulis join secara eksplisit (mirip SQL Tugas 6):

```ts
db.select({ nama: bahanBaku.namaBahan, namaToko: supplier.namaToko })
  .from(bahanBaku)
  .leftJoin(supplier, eq(bahanBaku.idSupplier, supplier.idSupplier));
```

## 5. `actions.ts` — tulis data (Controller)

```ts
'use server';

import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { db } from '@/lib/db';
import { ambilGalatPg, terjemahkanGalatDb } from '@/lib/db/galat';
import { contoh } from '@/lib/db/skema';
import type { HasilAksi } from '@/lib/util/hasil-aksi';
import { skemaContoh } from './validasi';

// Pesan khusus per constraint basis data (nama constraint dari skema Tugas 6).
const PESAN_CONSTRAINT = { uq_contoh_nama: 'Nama tersebut sudah dipakai.' };

// Isian mentah dari form, dikembalikan ke form bila gagal agar tidak perlu mengetik ulang.
function ambilIsianForm(formData: FormData): Record<string, string> {
  return {
    nama: String(formData.get('nama') ?? ''),
    harga: String(formData.get('harga') ?? ''),
    keterangan: String(formData.get('keterangan') ?? ''),
  };
}

export async function tambahContoh(_stateSebelum: HasilAksi, formData: FormData): Promise<HasilAksi> {
  const nilai = ambilIsianForm(formData);
  const hasil = skemaContoh.safeParse(nilai);
  if (!hasil.success) {
    return {
      berhasil: false,
      pesan: 'Periksa kembali isian yang ditandai.',
      galat: z.flattenError(hasil.error).fieldErrors,
      nilai,
    };
  }

  try {
    await db.insert(contoh).values({
      nama: hasil.data.nama,
      harga: String(hasil.data.harga), // NUMERIC disimpan sebagai string
      keterangan: hasil.data.keterangan,
    });
  } catch (e) {
    return { berhasil: false, pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT), nilai };
  }

  // redirect() melempar error khusus, jadi harus di LUAR try/catch.
  revalidatePath('/admin/contoh');
  redirect('/admin/contoh?pesan=ditambah');
}

// idContoh diikat dari halaman: ubahContoh.bind(null, data.idContoh)
export async function ubahContoh(
  idContoh: number,
  _stateSebelum: HasilAksi,
  formData: FormData,
): Promise<HasilAksi> {
  const nilai = ambilIsianForm(formData);
  const hasil = skemaContoh.safeParse(nilai);
  if (!hasil.success) {
    return {
      berhasil: false,
      pesan: 'Periksa kembali isian yang ditandai.',
      galat: z.flattenError(hasil.error).fieldErrors,
      nilai,
    };
  }

  try {
    const barisDiubah = await db
      .update(contoh)
      .set({
        nama: hasil.data.nama,
        harga: String(hasil.data.harga),
        keterangan: hasil.data.keterangan,
      })
      .where(eq(contoh.idContoh, idContoh))
      .returning({ idContoh: contoh.idContoh });
    if (barisDiubah.length === 0) {
      return { berhasil: false, pesan: 'Data tidak ditemukan. Mungkin sudah dihapus.', nilai };
    }
  } catch (e) {
    return { berhasil: false, pesan: terjemahkanGalatDb(e, PESAN_CONSTRAINT), nilai };
  }

  revalidatePath('/admin/contoh');
  redirect('/admin/contoh?pesan=diubah');
}

// Aksi hapus TIDAK redirect: hasilnya ditampilkan TombolHapus lewat toast.
export async function hapusContoh(idContoh: number): Promise<HasilAksi> {
  try {
    await db.delete(contoh).where(eq(contoh.idContoh, idContoh));
  } catch (e) {
    // 23503 = masih dirujuk foreign key tabel lain (Tugas 5 K.1).
    if (ambilGalatPg(e)?.kode === '23503') {
      return {
        berhasil: false,
        pesan: 'Data ini sudah dipakai di transaksi sehingga tidak bisa dihapus. Gunakan tombol Nonaktifkan.',
      };
    }
    return { berhasil: false, pesan: terjemahkanGalatDb(e) };
  }

  revalidatePath('/admin/contoh');
  return { berhasil: true, pesan: 'Data berhasil dihapus.' };
}

// Tombol Nonaktifkan/Aktifkan: <form action={ubahStatusContoh.bind(null, id, !statusAktif)}>
export async function ubahStatusContoh(idContoh: number, statusAktifBaru: boolean) {
  await db.update(contoh).set({ statusAktif: statusAktifBaru }).where(eq(contoh.idContoh, idContoh));
  revalidatePath('/admin/contoh');
  redirect('/admin/contoh?pesan=status');
}
```

## 6. `komponen/form-contoh.tsx` — form tambah/ubah (View, client)

```tsx
'use client';

import { useActionState, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { z } from 'zod';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { KolomForm } from '@/components/umum/kolom-form';
import { TombolSimpan } from '@/components/umum/tombol-simpan';
import { HASIL_AWAL, type HasilAksi } from '@/lib/util/hasil-aksi';
import { skemaContoh } from '../validasi';

type PropsFormContoh = {
  aksi: (state: HasilAksi, formData: FormData) => Promise<HasilAksi>;
  data?: { nama: string; harga: string; keterangan: string | null }; // kosong = form tambah
};

export function FormContoh({ aksi, data }: PropsFormContoh) {
  const [state, aksiForm] = useActionState(aksi, HASIL_AWAL);
  const [galatBrowser, setGalatBrowser] = useState<HasilAksi['galat']>();
  const galat = galatBrowser ?? state.galat;

  // Validasi ringan di browser dengan skema yang sama; server tetap memeriksa ulang.
  function periksaSebelumKirim(e: FormEvent<HTMLFormElement>) {
    const hasil = skemaContoh.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!hasil.success) {
      e.preventDefault();
      setGalatBrowser(z.flattenError(hasil.error).fieldErrors);
    } else {
      setGalatBrowser(undefined);
    }
  }

  return (
    <form action={aksiForm} onSubmit={periksaSebelumKirim} className="grid max-w-xl gap-4">
      {state.pesan && !state.berhasil && (
        <Alert variant="destructive">
          <AlertDescription>{state.pesan}</AlertDescription>
        </Alert>
      )}

      <KolomForm label="Nama" htmlFor="nama" wajib galat={galat?.nama}>
        <Input
          id="nama"
          name="nama"
          required
          maxLength={100}
          defaultValue={state.nilai?.nama ?? data?.nama}
          aria-invalid={!!galat?.nama}
        />
      </KolomForm>

      <KolomForm label="Harga (Rp)" htmlFor="harga" wajib petunjuk="Tanpa titik, misalnya 13000." galat={galat?.harga}>
        <Input
          id="harga"
          name="harga"
          type="number"
          required
          min={0}
          step="1"
          inputMode="numeric"
          defaultValue={state.nilai?.harga ?? data?.harga}
          aria-invalid={!!galat?.harga}
        />
      </KolomForm>

      <KolomForm label="Keterangan" htmlFor="keterangan" galat={galat?.keterangan}>
        <Textarea
          id="keterangan"
          name="keterangan"
          maxLength={255}
          defaultValue={state.nilai?.keterangan ?? data?.keterangan ?? ''}
        />
      </KolomForm>

      <div className="flex gap-2">
        <TombolSimpan />
        <Button variant="outline" asChild>
          <Link href="/admin/contoh">Batal</Link>
        </Button>
      </div>
    </form>
  );
}
```

Catatan: React 19 mengosongkan form setelah action selesai. Karena `defaultValue` membaca `state.nilai`
lebih dulu, isian yang gagal tersimpan muncul kembali.

## 7. `komponen/tabel-contoh.tsx` — tabel daftar (View, server)

```tsx
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BadgeStatusAktif } from '@/components/umum/badge-status-aktif';
import { BarisKosong } from '@/components/umum/baris-kosong';
import { TombolHapus } from '@/components/umum/tombol-hapus';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { hapusContoh, ubahStatusContoh } from '../actions';
import type { ambilDaftarContoh } from '../queries';

type PropsTabelContoh = { daftar: Awaited<ReturnType<typeof ambilDaftarContoh>> };

export function TabelContoh({ daftar }: PropsTabelContoh) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nama</TableHead>
          <TableHead className="text-right">Harga</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {daftar.length === 0 && <BarisKosong colSpan={4} />}
        {daftar.map((item) => (
          <TableRow key={item.idContoh}>
            <TableCell className="font-medium">{item.nama}</TableCell>
            <TableCell className="text-right tabular-nums">{formatRupiah(item.harga)}</TableCell>
            <TableCell><BadgeStatusAktif statusAktif={item.statusAktif} /></TableCell>
            <TableCell>
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/admin/contoh/${item.idContoh}/ubah`}>Ubah</Link>
                </Button>
                <form action={ubahStatusContoh.bind(null, item.idContoh, !item.statusAktif)}>
                  <Button variant="ghost" size="sm">{item.statusAktif ? 'Nonaktifkan' : 'Aktifkan'}</Button>
                </form>
                <TombolHapus aksiHapus={hapusContoh.bind(null, item.idContoh)} namaData={item.nama} />
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
```

## 8. Halaman (Route + Controller)

`src/app/admin/contoh/page.tsx` — daftar:

```tsx
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { PesanHalaman } from '@/components/umum/pesan-halaman';
import { TabelContoh } from '@/modul/nama-modul/komponen/tabel-contoh';
import { ambilDaftarContoh } from '@/modul/nama-modul/queries';

export const metadata = { title: 'Contoh' };

export default async function HalamanDaftarContoh({ searchParams }: PageProps<'/admin/contoh'>) {
  const { pesan } = await searchParams; // Next.js 16: searchParams adalah Promise
  const daftar = await ambilDaftarContoh();

  return (
    <>
      <JudulHalaman
        judul="Contoh"
        deskripsi="Kelola data contoh."
        aksi={
          <Button asChild>
            <Link href="/admin/contoh/baru">Tambah contoh</Link>
          </Button>
        }
      />
      <PesanHalaman pesan={pesan} />
      <TabelContoh daftar={daftar} />
    </>
  );
}
```

`src/app/admin/contoh/baru/page.tsx` — tambah:

```tsx
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { tambahContoh } from '@/modul/nama-modul/actions';
import { FormContoh } from '@/modul/nama-modul/komponen/form-contoh';

export const metadata = { title: 'Tambah contoh' };

export default function HalamanTambahContoh() {
  return (
    <>
      <JudulHalaman judul="Tambah contoh" />
      <FormContoh aksi={tambahContoh} />
    </>
  );
}
```

`src/app/admin/contoh/[id]/ubah/page.tsx` — ubah:

```tsx
import { notFound } from 'next/navigation';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { ubahContoh } from '@/modul/nama-modul/actions';
import { FormContoh } from '@/modul/nama-modul/komponen/form-contoh';
import { ambilContohById } from '@/modul/nama-modul/queries';

export const metadata = { title: 'Ubah contoh' };

export default async function HalamanUbahContoh({ params }: PageProps<'/admin/contoh/[id]/ubah'>) {
  const { id } = await params; // Next.js 16: params adalah Promise
  const idContoh = Number(id);
  if (!Number.isInteger(idContoh)) notFound(); // /admin/contoh/abc/ubah

  const data = await ambilContohById(idContoh);
  if (!data) notFound();

  return (
    <>
      <JudulHalaman judul={`Ubah ${data.nama}`} />
      <FormContoh aksi={ubahContoh.bind(null, data.idContoh)} data={data} />
    </>
  );
}
```

## 9. Data master yang dirujuk transaksi (Tugas 5 K.1)

Data master (kue, bahan baku, supplier, akun staf) bisa dirujuk oleh transaksi.

- Tombol **Hapus** tetap memakai `DELETE`. Data yang belum pernah dipakai langsung terhapus.
- Bila PostgreSQL menolak karena foreign key (kode **23503**), tampilkan:
  "Data ini sudah dipakai di transaksi sehingga tidak bisa dihapus. Gunakan tombol Nonaktifkan."
- Tombol **Nonaktifkan** mengubah `status_aktif = false`. Data nonaktif tetap tampil di daftar admin
  (dengan `BadgeStatusAktif`) tetapi tidak muncul di pilihan form transaksi baru.

## 10. Checklist edge case (Panduan Pertemuan 9)

Uji setiap form dengan isian berikut sebelum membuka pull request:

| Kasus | Isian uji | Hasil yang benar |
| --- | --- | --- |
| Kosong | kolom wajib dibiarkan kosong | galat "… wajib diisi." di bawah kolom, data tidak tersimpan |
| Spasi saja | `"     "` | sama dengan kosong (berkat `.trim()`) |
| Teks sangat panjang | 300 karakter | browser membatasi `maxLength`; bila lolos, galat "paling banyak … karakter" |
| Tanda kutip | `Kue "Spesial" O'Brien` | tersimpan dan tampil apa adanya (query berparameter, tidak ada galat SQL) |
| Angka negatif | `-5000` | galat "tidak boleh negatif" |
| Bukan angka | `12abc` atau `1e999` | galat "harus berupa angka" |
| Data duplikat | nama yang sudah ada | pesan dari `PESAN_CONSTRAINT` (constraint `uq_…`) |
| Id tidak ada | `/admin/contoh/99999/ubah` | halaman 404 |
| Hapus data yang dipakai | data yang dirujuk transaksi | toast "… Gunakan tombol Nonaktifkan." |
