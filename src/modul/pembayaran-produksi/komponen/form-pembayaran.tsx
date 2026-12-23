'use client';

import { useActionState, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { z } from 'zod';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { KolomForm } from '@/components/umum/kolom-form';
import { Pilihan } from '@/components/umum/pilihan';
import { TombolSimpan } from '@/components/umum/tombol-simpan';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { HASIL_AWAL, type HasilAksi } from '@/lib/util/hasil-aksi';
import { formatTanggal } from '@/lib/util/waktu-wib';
import type { DataTagihan } from '../queries';
import { LABEL_JENIS_PEMBAYARAN, NILAI_JENIS_PEMBAYARAN, skemaKodePesanan, skemaPembayaran } from '../validasi';

// [AI] prompt: "Buat halaman /admin/verifikasi/baru dan Server Action tambahPembayaran yang memvalidasi kode pesanan, jenis, dan nominal di server terhadap tagihan saat ini, lalu menyimpan pembayaran menunggu dan mengubah status pesanan lewat ubahStatusPesanan dalam satu transaksi."
//   Tugas 8 · Adelio
type PropsFormPembayaran = {
  aksi: (state: HasilAksi, formData: FormData) => Promise<HasilAksi>;
  kodeAwal: string; // kosong bila halaman dibuka tanpa ?kode=
};

// [AI] prompt: "Buat halaman /admin/verifikasi/baru dan Server Action tambahPembayaran yang memvalidasi kode pesanan, jenis, dan nominal di server terhadap tagihan saat ini, lalu menyimpan pembayaran menunggu dan mengubah status pesanan lewat ubahStatusPesanan dalam satu transaksi."
//   Tugas 8 · Adelio
// Browser hanya memeriksa bentuk isian (skemaPembayaran). Cocok tidaknya dengan tagihan diputuskan server,
// lalu pesannya ditampilkan di bawah isian yang salah.
export function FormPembayaran({ aksi, kodeAwal }: PropsFormPembayaran) {
  const [state, aksiForm] = useActionState(aksi, HASIL_AWAL);
  const [galatBrowser, setGalatBrowser] = useState<HasilAksi['galat']>();
  const galat = galatBrowser ?? state.galat;
  // [AI] prompt: "Buat Route Handler GET /api/pesanan/[kode]/tagihan yang memakai wajibPeranApi dan ambilTagihanPesanan serta mengembalikan JSON dengan status 200, 400, 401, 403, 404, 422, atau 500, lalu sambungkan tombol Cek tagihan di form catat pembayaran agar mengisi data tanpa memuat ulang halaman."
  //   Tugas 8 · Adelio
  const formRef = useRef<HTMLFormElement>(null);
  const [tagihan, setTagihan] = useState<DataTagihan | null>(null);
  const [sedangMengecek, setSedangMengecek] = useState(false);

  function periksaSebelumKirim(e: FormEvent<HTMLFormElement>) {
    const hasil = skemaPembayaran.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!hasil.success) {
      e.preventDefault();
      setGalatBrowser(z.flattenError(hasil.error).fieldErrors);
    } else {
      setGalatBrowser(undefined);
    }
  }

  // [AI] prompt: "Buat Route Handler GET /api/pesanan/[kode]/tagihan yang memakai wajibPeranApi dan ambilTagihanPesanan serta mengembalikan JSON dengan status 200, 400, 401, 403, 404, 422, atau 500, lalu sambungkan tombol Cek tagihan di form catat pembayaran agar mengisi data tanpa memuat ulang halaman."
  //   Tugas 8 · Adelio
  // Mengambil tagihan lewat fetch, jadi isian lain tidak hilang karena halaman tidak dimuat ulang.
  // Isian yang terisi otomatis hanya bantuan mengetik: server tetap menghitung ulang tagihannya saat disimpan.
  async function cekTagihan() {
    const form = formRef.current;
    if (!form) return;
    const isianKode = form.elements.namedItem('kodePesanan') as HTMLInputElement;
    const kodeDiketik = isianKode.value;

    setTagihan(null);
    const kode = skemaKodePesanan.safeParse(kodeDiketik);
    if (!kode.success) {
      setGalatBrowser({ kodePesanan: [kode.error.issues[0].message] });
      return;
    }

    setSedangMengecek(true);
    try {
      const respons = await fetch(`/api/pesanan/${kode.data}/tagihan`, { cache: 'no-store' });
      const isi = (await respons.json()) as DataTagihan | { galat: string };
      // Kode diganti selagi menunggu jawaban: hasil ini milik pesanan lain, jadi diabaikan.
      if (isianKode.value !== kodeDiketik) return;
      if ('galat' in isi) {
        setGalatBrowser({ kodePesanan: [isi.galat] });
        return;
      }
      (form.elements.namedItem('jenis') as HTMLSelectElement).value = isi.tagihan.jenis;
      (form.elements.namedItem('nominal') as HTMLInputElement).value = String(isi.tagihan.nominal);
      setGalatBrowser({}); // kosong, bukan undefined, agar galat lama dari server ikut hilang
      setTagihan(isi);
    } catch {
      // fetch gagal, atau jawabannya bukan JSON.
      setGalatBrowser({ kodePesanan: ['Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.'] });
    } finally {
      setSedangMengecek(false);
    }
  }

  return (
    <form ref={formRef} action={aksiForm} onSubmit={periksaSebelumKirim} className="grid max-w-xl gap-5">
      {/* [AI] prompt: "Buat Route Handler GET /api/pesanan/[kode]/tagihan yang memakai wajibPeranApi dan ambilTagihanPesanan serta mengembalikan JSON dengan status 200, 400, 401, 403, 404, 422, atau 500, lalu sambungkan tombol Cek tagihan di form catat pembayaran agar mengisi data tanpa memuat ulang halaman." */}
      {/*   Tugas 8 · Adelio */}
      {/* Pesan server disembunyikan begitu browser punya hasil yang lebih baru (Cek tagihan atau validasi isian). */}
      {state.pesan && !state.berhasil && galatBrowser === undefined && (
        <Alert variant="destructive">
          <AlertDescription>{state.pesan}</AlertDescription>
        </Alert>
      )}

      <KolomForm
        label="Kode pesanan"
        htmlFor="kodePesanan"
        wajib
        petunjuk="Salin dari detail pesanan, misalnya YF-261114-004."
        galat={galat?.kodePesanan}
      >
        {/* [AI] prompt: "Buat Route Handler GET /api/pesanan/[kode]/tagihan yang memakai wajibPeranApi dan ambilTagihanPesanan serta mengembalikan JSON dengan status 200, 400, 401, 403, 404, 422, atau 500, lalu sambungkan tombol Cek tagihan di form catat pembayaran agar mengisi data tanpa memuat ulang halaman." */}
        {/*   Tugas 8 · Adelio */}
        <div className="flex flex-wrap gap-2">
          <Input
            id="kodePesanan"
            name="kodePesanan"
            required
            autoComplete="off"
            maxLength={20}
            defaultValue={state.nilai?.kodePesanan ?? kodeAwal}
            aria-invalid={!!galat?.kodePesanan}
            onChange={() => setTagihan(null)} // rincian di bawah milik kode sebelumnya
            className="w-56 font-mono uppercase"
          />
          <Button type="button" variant="outline" disabled={sedangMengecek} onClick={cekTagihan}>
            {sedangMengecek ? 'Mengecek...' : 'Cek tagihan'}
          </Button>
        </div>
      </KolomForm>

      {/* [AI] prompt: "Buat Route Handler GET /api/pesanan/[kode]/tagihan yang memakai wajibPeranApi dan ambilTagihanPesanan serta mengembalikan JSON dengan status 200, 400, 401, 403, 404, 422, atau 500, lalu sambungkan tombol Cek tagihan di form catat pembayaran agar mengisi data tanpa memuat ulang halaman." */}
      {/*   Tugas 8 · Adelio */}
      {/* role="status" membuat pembaca layar membacakan rincian yang muncul tanpa halaman berpindah. */}
      <div role="status" className={tagihan ? undefined : 'sr-only'}>
        {tagihan && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-lg border p-4 text-sm [&>dd]:text-right [&>dt]:text-muted-foreground">
            <dt>Pelanggan</dt>
            <dd>{tagihan.namaPelanggan}</dd>
            <dt>{tagihan.metodeTerima === 'kirim' ? 'Tanggal kirim' : 'Tanggal ambil'}</dt>
            <dd>{formatTanggal(tagihan.tanggal)}</dd>
            <dt>Total pesanan</dt>
            <dd className="tabular-nums">{formatRupiah(tagihan.total)}</dd>
            <dt>Sudah dibayar</dt>
            <dd className="tabular-nums">{formatRupiah(tagihan.sudahDibayar)}</dd>
            <dt>Tagihan {LABEL_JENIS_PEMBAYARAN[tagihan.tagihan.jenis]}</dt>
            <dd className="font-semibold tabular-nums">{formatRupiah(tagihan.tagihan.nominal)}</dd>
          </dl>
        )}
      </div>

      <KolomForm
        label="Jenis pembayaran"
        htmlFor="jenis"
        wajib
        petunjuk="DP = 50% harga kue. Pelunasan = sisa setelah DP, termasuk ongkir."
        galat={galat?.jenis}
      >
        {/* React 19 mereset form setelah action; key yang berubah memasang ulang <select> dengan pilihan terakhir. */}
        <Pilihan
          key={state.nilai?.jenis}
          id="jenis"
          name="jenis"
          required
          defaultValue={state.nilai?.jenis ?? ''}
          aria-invalid={!!galat?.jenis}
          className="w-56"
        >
          <option value="" disabled>
            Pilih jenis
          </option>
          {NILAI_JENIS_PEMBAYARAN.map((nilai) => (
            <option key={nilai} value={nilai}>
              {LABEL_JENIS_PEMBAYARAN[nilai]}
            </option>
          ))}
        </Pilihan>
      </KolomForm>

      <KolomForm
        label="Nominal (Rp)"
        htmlFor="nominal"
        wajib
        petunjuk="Sesuai bukti transfer, angka saja tanpa titik, misalnya 78000."
        galat={galat?.nominal}
      >
        <Input
          id="nominal"
          name="nominal"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          required
          defaultValue={state.nilai?.nominal}
          aria-invalid={!!galat?.nominal}
          className="w-56"
        />
      </KolomForm>

      <div className="flex gap-2">
        <TombolSimpan teks="Simpan laporan" />
        <Button variant="outline" asChild>
          <Link href="/admin/verifikasi">Batal</Link>
        </Button>
      </div>
    </form>
  );
}
