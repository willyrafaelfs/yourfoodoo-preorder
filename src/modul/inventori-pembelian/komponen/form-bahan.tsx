'use client';

import { useActionState, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { z } from 'zod';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { KolomForm } from '@/components/umum/kolom-form';
import { Pilihan } from '@/components/umum/pilihan';
import { TombolSimpan } from '@/components/umum/tombol-simpan';
import { formatAngka } from '@/lib/util/format-angka';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { HASIL_AWAL, type HasilAksi } from '@/lib/util/hasil-aksi';
import {
  LABEL_JENIS_BAHAN,
  NILAI_JENIS_BAHAN,
  NILAI_SATUAN_BAHAN,
  skemaBahan,
} from '../validasi';

// [AI] prompt: "Buat form tambah dan ubah bahan baku di /admin/bahan/baru dan /admin/bahan/[id]/ubah dengan pilihan supplier langganan, validasi di browser, serta Server Action tambahBahan dan ubahBahan tanpa mengubah stok saat ini."
// Tugas 7 · Gerry
type PropsFormBahan = {
  aksi: (state: HasilAksi, formData: FormData) => Promise<HasilAksi>;
  daftarSupplierAktif: { idSupplier: number; namaToko: string; statusAktif: boolean }[];
  data?: {
    namaBahan: string;
    jenis: string;
    satuan: string;
    stokSaatIni: string;
    stokMinimum: string;
    kelipatanBeli: string;
    hargaSatuanTerakhir: string | null;
    idSupplier: number | null;
    statusAktif: boolean;
  };
  teksTombol?: string;
};

// [AI] prompt: "Buat form tambah dan ubah bahan baku di /admin/bahan/baru dan /admin/bahan/[id]/ubah dengan pilihan supplier langganan, validasi di browser, serta Server Action tambahBahan dan ubahBahan tanpa mengubah stok saat ini."
// Tugas 7 · Gerry
export function FormBahan({
  aksi,
  daftarSupplierAktif,
  data,
  teksTombol = 'Simpan',
}: PropsFormBahan) {
  const [state, aksiForm] = useActionState(aksi, HASIL_AWAL);
  const [galatBrowser, setGalatBrowser] = useState<HasilAksi['galat']>();
  // [AI] prompt: "tutup PR nya, kemudian punya gerry yang sudah benar kita approve lalu perbaikannya aku yang buat" (memperbaiki: isian form kembali ke awal setelah ditolak server)
  //   Tugas 8 · Willy
  const statusAwal = state.nilai ? state.nilai.statusAktif === 'true' : (data?.statusAktif ?? true);
  const galat = galatBrowser ?? state.galat;

  function periksaSebelumKirim(e: FormEvent<HTMLFormElement>) {
    const isian = Object.fromEntries(new FormData(e.currentTarget));
    const hasil = skemaBahan.safeParse(isian);
    if (!hasil.success) {
      e.preventDefault();
      setGalatBrowser(z.flattenError(hasil.error).fieldErrors);
    } else {
      setGalatBrowser(undefined);
    }
  }

  return (
    <form
      action={aksiForm}
      onSubmit={periksaSebelumKirim}
      className="grid max-w-xl gap-5"
    >
      {state.pesan && !state.berhasil && (
        <Alert variant="destructive">
          <AlertDescription>{state.pesan}</AlertDescription>
        </Alert>
      )}

      <KolomForm label="Nama bahan" htmlFor="namaBahan" wajib galat={galat?.namaBahan}>
        <Input
          id="namaBahan"
          name="namaBahan"
          required
          minLength={2}
          maxLength={100}
          defaultValue={state.nilai?.namaBahan ?? data?.namaBahan}
          aria-invalid={!!galat?.namaBahan}
        />
      </KolomForm>

      <div className="grid gap-5 sm:grid-cols-2">
        <KolomForm label="Jenis" htmlFor="jenis" wajib galat={galat?.jenis}>
          <Pilihan
            // [AI] prompt: "tutup PR nya, kemudian punya gerry yang sudah benar kita approve lalu perbaikannya aku yang buat" (memperbaiki: isian form kembali ke awal setelah ditolak server)
            //   Tugas 8 · Willy
            key={state.nilai?.jenis}
            id="jenis"
            name="jenis"
            required
            defaultValue={state.nilai?.jenis ?? data?.jenis ?? 'bahan'}
            aria-invalid={!!galat?.jenis}
          >
            {NILAI_JENIS_BAHAN.map((nilai) => (
              <option key={nilai} value={nilai}>
                {LABEL_JENIS_BAHAN[nilai]}
              </option>
            ))}
          </Pilihan>
        </KolomForm>

        <KolomForm label="Satuan" htmlFor="satuan" wajib galat={galat?.satuan}>
          <Pilihan
            // [AI] prompt: "tutup PR nya, kemudian punya gerry yang sudah benar kita approve lalu perbaikannya aku yang buat" (memperbaiki: isian form kembali ke awal setelah ditolak server)
            //   Tugas 8 · Willy
            key={state.nilai?.satuan}
            id="satuan"
            name="satuan"
            required
            defaultValue={state.nilai?.satuan ?? data?.satuan ?? 'kg'}
            aria-invalid={!!galat?.satuan}
          >
            {NILAI_SATUAN_BAHAN.map((nilai) => (
              <option key={nilai} value={nilai}>
                {nilai}
              </option>
            ))}
          </Pilihan>
        </KolomForm>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <KolomForm
          label="Stok minimum"
          htmlFor="stokMinimum"
          wajib
          petunjuk="Angka >= 0, maksimal 3 desimal."
          galat={galat?.stokMinimum}
        >
          <Input
            id="stokMinimum"
            name="stokMinimum"
            type="text"
            inputMode="decimal"
            required
            defaultValue={
              state.nilai?.stokMinimum ??
              (data ? String(Number(data.stokMinimum)) : '0')
            }
            aria-invalid={!!galat?.stokMinimum}
          />
        </KolomForm>

        <KolomForm
          label="Kelipatan beli"
          htmlFor="kelipatanBeli"
          wajib
          petunjuk="Misal 30 untuk telur (1 krat = 30 butir)."
          galat={galat?.kelipatanBeli}
        >
          <Input
            id="kelipatanBeli"
            name="kelipatanBeli"
            type="text"
            inputMode="decimal"
            required
            defaultValue={
              state.nilai?.kelipatanBeli ??
              (data ? String(Number(data.kelipatanBeli)) : '1')
            }
            aria-invalid={!!galat?.kelipatanBeli}
          />
        </KolomForm>
      </div>

      <KolomForm
        label="Supplier langganan"
        htmlFor="idSupplier"
        galat={galat?.idSupplier}
      >
        <Pilihan
          // [AI] prompt: "tutup PR nya, kemudian punya gerry yang sudah benar kita approve lalu perbaikannya aku yang buat" (memperbaiki: isian form kembali ke awal setelah ditolak server)
          //   Tugas 8 · Willy
          key={state.nilai?.idSupplier}
          id="idSupplier"
          name="idSupplier"
          defaultValue={
            state.nilai?.idSupplier ??
            (data?.idSupplier !== null && data?.idSupplier !== undefined
              ? String(data.idSupplier)
              : '')
          }
          aria-invalid={!!galat?.idSupplier}
        >
          <option value="">— Tidak ada (beli eceran) —</option>
          {daftarSupplierAktif.map((s) => (
            <option key={s.idSupplier} value={s.idSupplier}>
              {s.namaToko}{!s.statusAktif ? ' · nonaktif' : ''}
            </option>
          ))}
        </Pilihan>
      </KolomForm>

      {data && (
        <div className="rounded-lg border bg-muted/50 p-4 text-sm">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <span className="block text-xs text-muted-foreground">
                Stok saat ini
              </span>
              <span className="font-medium tabular-nums">
                {formatAngka(data.stokSaatIni)} {data.satuan}
              </span>
            </div>
            <div>
              <span className="block text-xs text-muted-foreground">
                Harga satuan terakhir
              </span>
              <span className="font-medium tabular-nums">
                {data.hargaSatuanTerakhir !== null
                  ? formatRupiah(data.hargaSatuanTerakhir)
                  : '—'}
              </span>
            </div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Stok berubah lewat pembelian, produksi, atau penyesuaian stok.
          </p>
        </div>
      )}

      <div className="flex items-center gap-2.5">
        {/* [AI] prompt: "tutup PR nya, kemudian punya gerry yang sudah benar kita approve lalu perbaikannya aku yang buat" (memperbaiki: isian form kembali ke awal setelah ditolak server) */}
        {/*   Tugas 8 · Willy */}
        {/* React 19 mereset form setelah action; key memasang ulang centang dengan nilai yang terakhir dikirim.
            Tanpa itu, centang yang dimatikan menyala lagi dan data tersimpan aktif tanpa disadari. */}
        <Checkbox
          key={state.nilai?.statusAktif}
          id="statusAktif"
          name="statusAktif"
          value="true"
          defaultChecked={statusAwal}
        />
        <Label htmlFor="statusAktif">Bahan baku aktif</Label>
      </div>

      <div className="flex gap-3 pt-2">
        <TombolSimpan teks={teksTombol} />
        <Button variant="outline" asChild>
          <Link href="/admin/bahan">Batal</Link>
        </Button>
      </div>
    </form>
  );
}
