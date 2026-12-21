'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ImageIcon, Minus, Plus, ShoppingBasket } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatRupiah } from '@/lib/util/format-rupiah';
import { JUMLAH_MAKS_PER_RASA, bacaKeranjang, simpanKeranjang, type ItemKeranjang } from '../keranjang';

type KueKatalog = {
  idKue: number;
  namaKue: string;
  deskripsi: string | null;
  beratGram: number;
  harga: string;
  urlFoto: string | null;
};

// [AI] prompt: "Ganti placeholder halaman utama dengan katalog kue aktif dari basis data beserta foto, harga, dan berat sesuai wireframe W-01, serta keranjang di browser yang menyimpan id kue dan jumlah."
//   Tugas 9 · Jiyad
// Daftar kue dikirim dari server; jumlah di keranjang dibaca dari localStorage setelah halaman tampil di browser.
export function KatalogKue({ daftar }: { daftar: KueKatalog[] }) {
  const [keranjang, setKeranjang] = useState<ItemKeranjang[]>([]);

  // localStorage tidak ada di server, jadi keranjang baru dibaca setelah komponen tampil. Kue yang sudah
  // dinonaktifkan admin dibuang agar keranjang lama tidak menyimpan kue yang tidak bisa dipesan.
  useEffect(() => {
    const idAktif = new Set(daftar.map((kue) => kue.idKue));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setKeranjang(bacaKeranjang().filter((item) => idAktif.has(item.idKue)));
  }, [daftar]);

  function ubahJumlah(idKue: number, selisih: number) {
    const lama = keranjang.find((item) => item.idKue === idKue)?.jumlah ?? 0;
    const baru = Math.min(JUMLAH_MAKS_PER_RASA, Math.max(0, lama + selisih));
    const tanpaKue = keranjang.filter((item) => item.idKue !== idKue);
    const isiBaru = baru > 0 ? [...tanpaKue, { idKue, jumlah: baru }] : tanpaKue;
    setKeranjang(isiBaru);
    simpanKeranjang(isiBaru);
  }

  const jumlahItem = keranjang.reduce((total, item) => total + item.jumlah, 0);
  // Hanya perkiraan untuk tampilan; harga yang dipakai tetap dari server saat pesanan disimpan.
  const perkiraan = keranjang.reduce((total, item) => {
    const kue = daftar.find((k) => k.idKue === item.idKue);
    return total + (kue ? Number(kue.harga) * item.jumlah : 0);
  }, 0);

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 pb-24 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {daftar.map((kue) => {
          const jumlah = keranjang.find((item) => item.idKue === kue.idKue)?.jumlah ?? 0;
          return (
            <li key={kue.idKue} className="flex flex-col overflow-hidden rounded-lg border bg-card">
              <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-muted">
                {kue.urlFoto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={kue.urlFoto} alt={kue.namaKue} className="absolute inset-0 size-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center gap-1 px-2 text-center text-muted-foreground">
                    <ImageIcon className="size-6" aria-hidden />
                    <span className="text-sm font-medium">{kue.namaKue}</span>
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col gap-1 p-3">
                <h2 className="text-sm font-semibold sm:text-base">{kue.namaKue}</h2>
                <p className="text-xs text-muted-foreground">{kue.beratGram} gram per kue</p>
                {kue.deskripsi && <p className="line-clamp-2 text-xs text-muted-foreground">{kue.deskripsi}</p>}
                <p className="mt-auto pt-2 text-base font-bold text-primary">{formatRupiah(kue.harga)}</p>
                {jumlah === 0 ? (
                  <Button size="sm" onClick={() => ubahJumlah(kue.idKue, 1)}>
                    Tambah
                  </Button>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <Button
                      size="icon"
                      variant="outline"
                      aria-label={`Kurangi ${kue.namaKue}`}
                      onClick={() => ubahJumlah(kue.idKue, -1)}
                    >
                      <Minus />
                    </Button>
                    <span className="min-w-8 text-center font-semibold" aria-live="polite">
                      {jumlah}
                    </span>
                    <Button
                      size="icon"
                      variant="outline"
                      aria-label={`Tambah ${kue.namaKue}`}
                      disabled={jumlah >= JUMLAH_MAKS_PER_RASA}
                      onClick={() => ubahJumlah(kue.idKue, 1)}
                    >
                      <Plus />
                    </Button>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <p className="flex items-center gap-2 text-sm">
            <ShoppingBasket className="size-5 text-primary" aria-hidden />
            <span>
              Keranjang ({jumlahItem})
              {jumlahItem > 0 && <span className="ml-1 text-muted-foreground">· {formatRupiah(perkiraan)}</span>}
            </span>
          </p>
          {jumlahItem > 0 ? (
            <Button asChild>
              <Link href="/checkout">Pesan sekarang</Link>
            </Button>
          ) : (
            <Button disabled>Pesan sekarang</Button>
          )}
        </div>
      </div>
    </>
  );
}
