'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { startTransition, useActionState, useEffect, useState, type FormEvent } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { GalatKolom } from '@/components/umum/galat-kolom';
import { KolomForm } from '@/components/umum/kolom-form';
import { HASIL_AWAL } from '@/lib/util/hasil-aksi';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { formatTanggal } from '@/lib/util/waktu-wib';
import { cn } from '@/lib/utils';
import { buatPesanan } from '../actions';
import { bacaKeranjang, kosongkanKeranjang, type ItemKeranjang } from '../keranjang';

type Props = {
  daftarKue: { idKue: number; namaKue: string; harga: string }[];
  pilihanTanggal: { tanggal: string; namaHari: string; kapasitas: number; sisa: number }[];
  alamatAwal: string;
};

// [AI] prompt: "Buat halaman /checkout dan Server Action buatPesanan yang memvalidasi keranjang, tanggal H-2, kuota, metode terima, dan skema bayar di server, lalu dalam satu transaksi mengunci baris kuota dengan SELECT FOR UPDATE, menghitung pesanan aktif, dan menyimpan pesanan beserta detailnya hanya bila masih ada slot."
//   Tugas 9 · Jiyad
// Formulir memakai onSubmit (bukan action=) agar React tidak mengosongkan isian setelah Server Action menolak input.
// Harga di ringkasan hanya tampilan: server menghitung ulang dari tabel kue saat pesanan disimpan.
export function FormCheckout({ daftarKue, pilihanTanggal, alamatAwal }: Props) {
  const router = useRouter();
  const [state, aksiForm, sedangProses] = useActionState(buatPesanan, HASIL_AWAL);
  const [keranjang, setKeranjang] = useState<ItemKeranjang[] | null>(null);
  const [metode, setMetode] = useState('ambil');
  const [skema, setSkema] = useState('dp');
  const [tanggal, setTanggal] = useState('');
  const [alamat, setAlamat] = useState(alamatAwal);
  const [catatan, setCatatan] = useState('');

  // localStorage hanya ada di browser; kue yang sudah nonaktif dibuang agar tidak ikut terkirim.
  useEffect(() => {
    const idAktif = new Set(daftarKue.map((kue) => kue.idKue));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setKeranjang(bacaKeranjang().filter((item) => idAktif.has(item.idKue)));
  }, [daftarKue]);

  // Pesanan berhasil: kosongkan keranjang lalu buka halaman pesanan (milik modul Pembayaran).
  useEffect(() => {
    if (state.berhasil && state.nilai?.kode) {
      kosongkanKeranjang();
      router.replace(`/pesanan/${state.nilai.kode}`);
    }
  }, [state, router]);

  const baris = (keranjang ?? []).flatMap((item) => {
    const kue = daftarKue.find((k) => k.idKue === item.idKue);
    return kue ? [{ ...item, namaKue: kue.namaKue, subtotal: Number(kue.harga) * item.jumlah }] : [];
  });
  const subtotal = baris.reduce((total, item) => total + item.subtotal, 0);

  function pilihMetode(nilai: string) {
    setMetode(nilai);
    // AB-03: pesanan dikirim wajib DP, jadi pilihan lunas dikembalikan ke DP.
    if (nilai === 'kirim') setSkema('dp');
  }

  function kirimForm(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    data.set('keranjang', JSON.stringify((keranjang ?? []).map(({ idKue, jumlah }) => ({ idKue, jumlah }))));
    startTransition(() => aksiForm(data));
  }

  if (keranjang === null) return <p className="text-sm text-muted-foreground">Memuat keranjang...</p>;

  if (baris.length === 0) {
    return (
      <div className="rounded-lg border p-6 text-center">
        <p className="mb-3 text-muted-foreground">Keranjangmu masih kosong.</p>
        <Button asChild>
          <Link href="/">Pilih kue di katalog</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={kirimForm} noValidate className="grid max-w-xl gap-6">
      {state.pesan && !state.berhasil && (
        <Alert variant="destructive">
          <AlertDescription>{state.pesan}</AlertDescription>
        </Alert>
      )}

      <section aria-label="Ringkasan pesanan" className="rounded-lg border bg-card p-4">
        <ul className="grid gap-1 text-sm">
          {baris.map((item) => (
            <li key={item.idKue} className="flex justify-between gap-3">
              <span>
                {item.namaKue} × {item.jumlah}
              </span>
              <span>{formatRupiah(item.subtotal)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex justify-between border-t pt-2 font-semibold">
          <span>Subtotal</span>
          <span>{formatRupiah(subtotal)}</span>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Ubah isi keranjang di <Link href="/" className="underline">katalog</Link>.
        </p>
        <GalatKolom pesan={state.galat?.keranjang} />
      </section>

      <KolomForm label="Cara terima" htmlFor="metode-ambil" wajib galat={state.galat?.metodeTerima}>
        <div className="grid grid-cols-2 gap-2" role="radiogroup">
          {[
            ['ambil', 'Ambil sendiri'],
            ['kirim', 'Dikirim'],
          ].map(([nilai, teks]) => (
            <label
              key={nilai}
              className={cn(
                'cursor-pointer rounded-lg border px-3 py-2 text-center text-sm font-medium has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
                metode === nilai && 'border-primary bg-primary/10 text-primary',
              )}
            >
              <input
                id={`metode-${nilai}`}
                type="radio"
                name="metodeTerima"
                value={nilai}
                checked={metode === nilai}
                onChange={() => pilihMetode(nilai)}
                className="sr-only"
              />
              {teks}
            </label>
          ))}
        </div>
      </KolomForm>

      {metode === 'kirim' && (
        <KolomForm
          label="Alamat kirim"
          htmlFor="alamatKirim"
          wajib
          petunjuk="10–500 karakter. Terisi dari profilmu dan boleh diubah untuk pesanan ini."
          galat={state.galat?.alamatKirim}
        >
          <Textarea
            id="alamatKirim"
            name="alamatKirim"
            rows={3}
            value={alamat}
            onChange={(e) => setAlamat(e.target.value)}
            aria-invalid={!!state.galat?.alamatKirim}
          />
        </KolomForm>
      )}

      <fieldset className="grid gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">
          Tanggal {metode === 'kirim' ? 'kirim' : 'ambil'}
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
        </legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {pilihanTanggal.map((item) => {
            const penuh = item.sisa === 0;
            return (
              <label
                key={item.tanggal}
                className={cn(
                  'rounded-lg border px-2 py-1.5 text-center text-xs has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
                  penuh ? 'cursor-not-allowed bg-muted text-muted-foreground' : 'cursor-pointer',
                  tanggal === item.tanggal && 'border-primary bg-primary/10 text-primary',
                )}
              >
                <input
                  type="radio"
                  name="tanggal"
                  value={item.tanggal}
                  disabled={penuh}
                  checked={tanggal === item.tanggal}
                  onChange={() => setTanggal(item.tanggal)}
                  className="sr-only"
                />
                <span className="block font-medium">
                  {item.namaHari}, {formatTanggal(item.tanggal).slice(0, -5)}
                </span>
                <span className="block">
                  {item.kapasitas === 0 ? 'Tutup' : penuh ? 'Penuh' : `Sisa ${item.sisa}`}
                </span>
              </label>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground">
          Tanggal abu-abu sudah penuh atau ditutup. Paling cepat H-2 dari hari ini.
        </p>
        <GalatKolom pesan={state.galat?.tanggal} />
      </fieldset>

      <fieldset className="grid gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">
          Skema bayar
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
        </legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="skemaBayar" value="dp" checked={skema === 'dp'} onChange={() => setSkema('dp')} />
          DP 50% ({formatRupiah(Math.ceil(subtotal / 2))})
        </label>
        <label className={cn('flex items-center gap-2 text-sm', metode === 'kirim' && 'text-muted-foreground')}>
          <input
            type="radio"
            name="skemaBayar"
            value="lunas"
            checked={skema === 'lunas'}
            disabled={metode === 'kirim'}
            onChange={() => setSkema('lunas')}
          />
          Lunas ({formatRupiah(subtotal)})
        </label>
        <p className="text-xs text-muted-foreground">
          Dikirim: wajib DP, ongkir ditambahkan saat pelunasan. Slot ditahan 24 jam setelah memesan.
        </p>
        <GalatKolom pesan={state.galat?.skemaBayar} />
      </fieldset>

      <KolomForm label="Catatan" htmlFor="catatan" petunjuk="Opsional, maksimal 255 karakter." galat={state.galat?.catatan}>
        <Input id="catatan" name="catatan" value={catatan} onChange={(e) => setCatatan(e.target.value)} />
      </KolomForm>

      <Button type="submit" size="lg" disabled={sedangProses || state.berhasil}>
        {sedangProses || state.berhasil ? 'Memproses...' : 'Pesan sekarang'}
      </Button>
    </form>
  );
}
