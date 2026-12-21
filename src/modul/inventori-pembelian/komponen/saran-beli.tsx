import Link from 'next/link';
import { ClipboardListIcon, ShoppingBasketIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatAngka } from '@/lib/util/format-angka';
import { formatRupiah } from '@/lib/util/format-rupiah';
import type { ambilStokDanSaranBahan } from '../queries';

// [AI] prompt: "Hitung kebutuhan bahan dari pesanan terkonfirmasi yang belum diproduksi, lalu tampilkan stok tersedia, peringatan stok minimum, dan saran beli yang dibulatkan ke atas ke kelipatan beli di halaman bahan baku sesuai AB-08 dan AB-09."
//   Tugas 9 · Gerry
type BahanSaran = Awaited<ReturnType<typeof ambilStokDanSaranBahan>>[number];

// [AI] prompt: "Hitung kebutuhan bahan dari pesanan terkonfirmasi yang belum diproduksi, lalu tampilkan stok tersedia, peringatan stok minimum, dan saran beli yang dibulatkan ke atas ke kelipatan beli di halaman bahan baku sesuai AB-08 dan AB-09."
//   Tugas 9 · Gerry
// Satu kelompok = satu supplier langganan (satu PO per supplier, Tugas 5 W-12).
// Bahan tanpa supplier langganan masuk kelompok "beli eceran" (idSupplier null).
type KelompokSaran = {
  idSupplier: number | null;
  namaSupplier: string;
  supplierAktif: boolean;
  daftar: BahanSaran[];
};

// [AI] prompt: "Hitung kebutuhan bahan dari pesanan terkonfirmasi yang belum diproduksi, lalu tampilkan stok tersedia, peringatan stok minimum, dan saran beli yang dibulatkan ke atas ke kelipatan beli di halaman bahan baku sesuai AB-08 dan AB-09."
//   Tugas 9 · Gerry
// Hanya bahan aktif dengan saran > 0. Kelompok supplier diurutkan menurut nama; kelompok eceran paling akhir.
export function kelompokkanSaranBeli(daftar: BahanSaran[]): KelompokSaran[] {
  const peta = new Map<number | null, KelompokSaran>();
  for (const bahan of daftar) {
    if (!bahan.statusAktif || Number(bahan.saranBeli) <= 0) continue;
    const kunci = bahan.idSupplier;
    if (!peta.has(kunci)) {
      peta.set(kunci, {
        idSupplier: kunci,
        namaSupplier: bahan.namaSupplier ?? 'Tanpa supplier langganan (beli eceran)',
        supplierAktif: kunci === null || bahan.supplierAktif === true,
        daftar: [],
      });
    }
    peta.get(kunci)!.daftar.push(bahan);
  }
  return [...peta.values()].sort((a, b) => {
    if (a.idSupplier === null) return 1;
    if (b.idSupplier === null) return -1;
    return a.namaSupplier.localeCompare(b.namaSupplier, 'id');
  });
}

// [AI] prompt: "Hitung kebutuhan bahan dari pesanan terkonfirmasi yang belum diproduksi, lalu tampilkan stok tersedia, peringatan stok minimum, dan saran beli yang dibulatkan ke atas ke kelipatan beli di halaman bahan baku sesuai AB-08 dan AB-09."
//   Tugas 9 · Gerry
// Tombol membuka form PO (atau tab eceran) dengan ?saran=<idSupplier|eceran>. Jumlahnya dihitung ulang di
// halaman form dari basis data, bukan dikirim lewat URL, sehingga selalu sesuai stok terbaru.
export function SaranBeli({ daftar }: { daftar: BahanSaran[] }) {
  const kelompok = kelompokkanSaranBeli(daftar);

  return (
    <section className="mt-8 space-y-4" aria-labelledby="judul-saran-beli">
      <div>
        <h2 id="judul-saran-beli" className="text-lg font-semibold">Saran beli</h2>
        <p className="text-sm text-muted-foreground">
          Dikelompokkan per supplier langganan. Jumlah di form masih bisa diubah sebelum disimpan.
        </p>
      </div>

      {kelompok.length === 0 && (
        <p className="rounded-md border p-4 text-sm text-muted-foreground">
          Belum ada bahan yang perlu dibeli. Stok semua bahan aktif masih di atas minimum setelah dikurangi
          kebutuhan pesanan terkonfirmasi.
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {kelompok.map((grup) => {
          const perkiraan = grup.daftar.reduce(
            (total, bahan) => total + Number(bahan.saranBeli) * Number(bahan.hargaSatuanTerakhir ?? 0),
            0,
          );
          const adaHargaKosong = grup.daftar.some((bahan) => bahan.hargaSatuanTerakhir === null);

          return (
            <Card key={grup.idSupplier ?? 'eceran'}>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b">
                <CardTitle className="text-base">{grup.namaSupplier}</CardTitle>
                {!grup.supplierAktif && <Badge variant="outline">Supplier nonaktif</Badge>}
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                <ul className="divide-y text-sm">
                  {grup.daftar.map((bahan) => (
                    <li key={bahan.idBahan} className="flex items-start justify-between gap-3 py-2">
                      <div>
                        <div className="font-medium">{bahan.namaBahan}</div>
                        <div className="text-xs text-muted-foreground">
                          Tersedia {formatAngka(bahan.tersedia)} · minimum {formatAngka(bahan.stokMinimum)} ·
                          kelipatan {formatAngka(bahan.kelipatanBeli)} {bahan.satuan}
                        </div>
                      </div>
                      <div className="text-right tabular-nums whitespace-nowrap">
                        <div className="font-semibold">{formatAngka(bahan.saranBeli)} {bahan.satuan}</div>
                        <div className="text-xs text-muted-foreground">
                          {bahan.hargaSatuanTerakhir !== null
                            ? formatRupiah(Number(bahan.saranBeli) * Number(bahan.hargaSatuanTerakhir))
                            : 'harga belum ada'}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                  <p className="text-sm text-muted-foreground">
                    Perkiraan{adaHargaKosong ? ' (tanpa bahan yang belum punya harga)' : ''}:{' '}
                    <span className="font-semibold text-foreground">{formatRupiah(perkiraan)}</span>
                  </p>
                  {grup.idSupplier === null ? (
                    <Button variant="outline" asChild>
                      <Link href="/admin/pembelian/baru?jenis=eceran&saran=eceran">
                        <ShoppingBasketIcon />
                        Catat belanja eceran
                      </Link>
                    </Button>
                  ) : grup.supplierAktif ? (
                    <Button asChild>
                      <Link href={`/admin/pembelian/baru?saran=${grup.idSupplier}`}>
                        <ClipboardListIcon />
                        Buat PO dari saran
                      </Link>
                    </Button>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Aktifkan supplier atau ganti supplier langganan bahan untuk membuat PO.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
