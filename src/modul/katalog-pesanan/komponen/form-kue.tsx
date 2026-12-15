'use client';

import Link from 'next/link';
import { useActionState, useState, type FormEvent } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { KolomForm } from '@/components/umum/kolom-form';
import { GalatKolom } from '@/components/umum/galat-kolom';
import { TombolSimpan } from '@/components/umum/tombol-simpan';
import { HASIL_AWAL, type HasilAksi } from '@/lib/util/hasil-aksi';
import { skemaKue } from '../validasi';
import type { ambilKueBesertaResep, ambilBahanAktifUntukResep } from '../queries';

type BahanAktif = Awaited<ReturnType<typeof ambilBahanAktifUntukResep>>[number];
type KueTerpilih = NonNullable<Awaited<ReturnType<typeof ambilKueBesertaResep>>>;
type BarisResepForm = { barisId: number; idBahan: string; takaran: string };
type AksiFormKue = (state: HasilAksi, formData: FormData) => Promise<HasilAksi>;

// [AI] prompt: "Buat halaman /admin/kue/baru berisi form tambah kue dan resepnya dengan validasi di browser, serta Server Action tambahKue yang menyimpan kue dan resep dalam satu transaksi."
//   Tugas 7 · Jiyad
// Satu form dipakai untuk tambah dan ubah, dengan resep yang dapat ditambah atau dihapus.
export function FormKue({
  aksi,
  bahanAktif,
  dataKue,
}: {
  aksi: AksiFormKue;
  bahanAktif: BahanAktif[];
  dataKue?: KueTerpilih;
}) {
  const [state, formAction] = useActionState(aksi, HASIL_AWAL);
  const formKey = state.nilai ? JSON.stringify(state.nilai) : 'awal';

  return (
    <IsiFormKue
      key={formKey}
      bahanAktif={bahanAktif}
      dataKue={dataKue}
      state={state}
      formAction={formAction}
    />
  );
}

// [AI] prompt: "Buat halaman /admin/kue/baru berisi form tambah kue dan resepnya dengan validasi di browser, serta Server Action tambahKue yang menyimpan kue dan resep dalam satu transaksi."
//   Tugas 7 · Jiyad
// State form dipisahkan supaya hasil server dapat dipasang ulang tanpa effect sinkronisasi.
function IsiFormKue({
  bahanAktif,
  dataKue,
  state,
  formAction,
}: {
  bahanAktif: BahanAktif[];
  dataKue?: KueTerpilih;
  state: HasilAksi;
  formAction: (formData: FormData) => void;
}) {
  const barisAwal = (() => {
    const resepDisimpan = state.nilai?.resep;
    if (resepDisimpan) {
      try {
        const resep: unknown = JSON.parse(resepDisimpan);
        if (Array.isArray(resep) && resep.length > 0) {
          return resep.map((baris, indeks) => ({
            barisId: indeks,
            idBahan:
              typeof baris === 'object' &&
              baris !== null &&
              'idBahan' in baris
                ? String(baris.idBahan)
                : '',
            takaran:
              typeof baris === 'object' &&
              baris !== null &&
              'takaran' in baris
                ? String(baris.takaran).replace('.', ',')
                : '',
          }));
        }
      } catch {
        return [{ barisId: 0, idBahan: '', takaran: '' }];
      }
    }

    return dataKue?.resep.length
      ? dataKue.resep.map((baris, indeks) => ({
          barisId: indeks,
          idBahan: String(baris.idBahan),
          takaran: baris.takaran.replace('.', ','),
        }))
      : [{ barisId: 0, idBahan: '', takaran: '' }];
  })();

  const [namaKue, setNamaKue] = useState(
    state.nilai?.namaKue ?? dataKue?.namaKue ?? '',
  );
  const [deskripsi, setDeskripsi] = useState(
    state.nilai?.deskripsi ?? dataKue?.deskripsi ?? '',
  );
  const [beratGram, setBeratGram] = useState(
    state.nilai?.beratGram ?? String(dataKue?.beratGram ?? 45),
  );
  const [harga, setHarga] = useState(
    state.nilai?.harga ?? (dataKue ? String(Number(dataKue.harga)) : '13000'),
  );
  const [statusAktif, setStatusAktif] = useState(
    state.nilai?.statusAktif !== 'false' && (state.nilai ? true : dataKue?.statusAktif ?? true),
  );
  const [galatBrowser, setGalatBrowser] = useState<Record<string, string[]>>({});
  const [barisBerikutnya, setBarisBerikutnya] = useState(barisAwal.length);
  const [barisResep, setBarisResep] = useState<BarisResepForm[]>(barisAwal);

  // [AI] prompt: "Buat halaman /admin/kue/baru berisi form tambah kue dan resepnya dengan validasi di browser, serta Server Action tambahKue yang menyimpan kue dan resep dalam satu transaksi."
  //   Tugas 7 · Jiyad
  // Baris baru dimulai tanpa bahan dan takaran agar pengguna dapat melengkapinya.
  function tambahBaris() {
    setBarisResep((baris) => [
      ...baris,
      { barisId: barisBerikutnya, idBahan: '', takaran: '' },
    ]);
    setBarisBerikutnya((id) => id + 1);
  }

  // [AI] prompt: "Buat halaman /admin/kue/baru berisi form tambah kue dan resepnya dengan validasi di browser, serta Server Action tambahKue yang menyimpan kue dan resep dalam satu transaksi."
  //   Tugas 7 · Jiyad
  // Minimal satu baris resep selalu dipertahankan supaya form tetap bisa diedit.
  function hapusBaris(barisId: number) {
    setBarisResep((baris) =>
      baris.length > 1 ? baris.filter((item) => item.barisId !== barisId) : baris,
    );
  }

  // [AI] prompt: "Buat halaman /admin/kue/baru berisi form tambah kue dan resepnya dengan validasi di browser, serta Server Action tambahKue yang menyimpan kue dan resep dalam satu transaksi."
  //   Tugas 7 · Jiyad
  // Browser memakai skema yang sama dengan Server Action sebelum form dikirim.
  function validasiSebelumKirim(event: FormEvent<HTMLFormElement>) {
    const hasil = skemaKue.safeParse({
      namaKue,
      deskripsi,
      beratGram,
      harga,
      statusAktif,
      resep: barisResep.map((baris) => ({
        idBahan: baris.idBahan,
        takaran: baris.takaran,
      })),
    });

    if (hasil.success) {
      setGalatBrowser({});
      return;
    }

    event.preventDefault();
    const galat: Record<string, string[]> = {};
    for (const issue of hasil.error.issues) {
      const kunci = issue.path.map(String).join('.') || 'form';
      galat[kunci] = [...(galat[kunci] ?? []), issue.message];
    }
    setGalatBrowser(galat);
  }

  const bahanPilihan = new Map(
    bahanAktif.map((bahan) => [bahan.idBahan, bahan]),
  );
  for (const bahanResep of dataKue?.resep ?? []) {
    if (!bahanPilihan.has(bahanResep.idBahan)) {
      bahanPilihan.set(bahanResep.idBahan, {
        idBahan: bahanResep.idBahan,
        namaBahan: `${bahanResep.namaBahan} (nonaktif)`,
        satuan: bahanResep.satuan,
      });
    }
  }

  const galat = { ...state.galat, ...galatBrowser };

  return (
    <form action={formAction} onSubmit={validasiSebelumKirim} className="space-y-6">
      {state.pesan && (
        <Alert variant="destructive">
          <AlertDescription>{state.pesan}</AlertDescription>
        </Alert>
      )}

      <section className="space-y-4 rounded-lg border bg-card p-5">
        <h2 className="text-lg font-semibold">Data kue</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <KolomForm label="Nama kue" htmlFor="namaKue" wajib galat={galat.namaKue}>
            <Input
              id="namaKue"
              name="namaKue"
              value={namaKue}
              onChange={(event) => setNamaKue(event.target.value)}
              maxLength={100}
              required
            />
          </KolomForm>
          <KolomForm label="Berat (gram)" htmlFor="beratGram" wajib galat={galat.beratGram}>
            <Input
              id="beratGram"
              name="beratGram"
              type="number"
              min={1}
              max={1000}
              step={1}
              value={beratGram}
              onChange={(event) => setBeratGram(event.target.value)}
              required
            />
          </KolomForm>
          <KolomForm label="Harga (Rp)" htmlFor="harga" wajib galat={galat.harga}>
            <Input
              id="harga"
              name="harga"
              type="number"
              min={1}
              max={1_000_000}
              step={1}
              value={harga}
              onChange={(event) => setHarga(event.target.value)}
              required
            />
          </KolomForm>
          <div className="flex items-center gap-2 self-end pb-2">
            <input
              id="statusAktif"
              name="statusAktif"
              type="checkbox"
              value="true"
              checked={statusAktif}
              onChange={(event) => setStatusAktif(event.target.checked)}
              className="size-4 accent-primary"
            />
            <label htmlFor="statusAktif" className="text-sm font-medium">
              Aktif
            </label>
          </div>
        </div>
        <KolomForm label="Deskripsi" htmlFor="deskripsi" galat={galat.deskripsi}>
          <Textarea
            id="deskripsi"
            name="deskripsi"
            value={deskripsi}
            onChange={(event) => setDeskripsi(event.target.value)}
            maxLength={500}
            rows={3}
          />
        </KolomForm>
        <div className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
          Unggah foto menyusul (Tugas 8)
        </div>
      </section>

      <section className="space-y-4 rounded-lg border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Resep untuk 1 kue</h2>
          <Button type="button" variant="outline" onClick={tambahBaris}>
            Tambah bahan
          </Button>
        </div>

        <input
          type="hidden"
          name="resep"
          value={JSON.stringify(
            barisResep.map((baris) => ({
              idBahan: baris.idBahan,
              takaran: baris.takaran.replace(',', '.'),
            })),
          )}
        />

        <div className="space-y-3">
          {barisResep.map((baris, indeks) => {
            const satuan = bahanPilihan.get(Number(baris.idBahan))?.satuan ?? '';
            return (
              <div
                key={baris.barisId}
                className="grid items-start gap-3 sm:grid-cols-[1fr_1fr_auto]"
              >
                <KolomForm
                  label={`Bahan ${indeks + 1}`}
                  htmlFor={`bahan-${baris.barisId}`}
                  wajib
                  galat={galat[`resep.${indeks}.idBahan`]}
                >
                  <select
                    id={`bahan-${baris.barisId}`}
                    value={baris.idBahan}
                    onChange={(event) =>
                      setBarisResep((daftar) =>
                        daftar.map((item) =>
                          item.barisId === baris.barisId
                            ? { ...item, idBahan: event.target.value }
                            : item,
                        ),
                      )
                    }
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    <option value="">Pilih bahan</option>
                    {[...bahanPilihan.values()].map((bahan) => (
                      <option key={bahan.idBahan} value={bahan.idBahan}>
                        {bahan.namaBahan} ({bahan.satuan})
                      </option>
                    ))}
                  </select>
                </KolomForm>
                <KolomForm
                  label="Takaran"
                  htmlFor={`takaran-${baris.barisId}`}
                  wajib
                  galat={galat[`resep.${indeks}.takaran`]}
                >
                  <div className="flex items-center gap-2">
                    <Input
                      id={`takaran-${baris.barisId}`}
                      inputMode="decimal"
                      value={baris.takaran}
                      onChange={(event) =>
                        setBarisResep((daftar) =>
                          daftar.map((item) =>
                            item.barisId === baris.barisId
                              ? { ...item, takaran: event.target.value }
                              : item,
                          ),
                        )
                      }
                      placeholder="0,0080"
                    />
                    <span className="min-w-12 text-sm text-muted-foreground">
                      {satuan}
                    </span>
                  </div>
                </KolomForm>
                <Button
                  type="button"
                  variant="outline"
                  className="mt-6"
                  disabled={barisResep.length === 1}
                  onClick={() => hapusBaris(baris.barisId)}
                >
                  Hapus
                </Button>
              </div>
            );
          })}
        </div>
        <GalatKolom pesan={galat.resep} />
        <p className="text-xs text-muted-foreground">
          Perubahan resep berlaku untuk produksi berikutnya.
        </p>
      </section>

      <div className="flex gap-2">
        <TombolSimpan teks={dataKue ? 'Simpan perubahan' : 'Simpan kue'} />
        <Button asChild type="button" variant="outline">
          <Link href="/admin/kue">Batal</Link>
        </Button>
      </div>
    </form>
  );
}
