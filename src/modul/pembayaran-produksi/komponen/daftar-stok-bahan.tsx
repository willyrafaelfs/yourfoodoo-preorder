import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { formatAngka } from '@/lib/util/format-angka';
import type { ambilDaftarStokBahan } from '../queries';

// [AI] prompt: "Lanjutkan ke LANGKAH 2 sesuai panduan AGENTS.md dan docs/POLA-CRUD.md: buat query pembaca stok bahan dan riwayat penyesuaian stok di src/modul/pembayaran-produksi/queries.ts serta halaman daftar W-21 di /dapur/stok."
//   Tugas 7 · Adelio
type PropsDaftarStokBahan = {
  daftar: Awaited<ReturnType<typeof ambilDaftarStokBahan>>;
};

// [AI] prompt: "Lanjutkan ke LANGKAH 2 sesuai panduan AGENTS.md dan docs/POLA-CRUD.md: buat query pembaca stok bahan dan riwayat penyesuaian stok di src/modul/pembayaran-produksi/queries.ts serta halaman daftar W-21 di /dapur/stok."
//   Tugas 7 · Adelio
// Menampilkan daftar stok bahan dapur (W-21) dalam satu kolom agar mudah dibaca di layar HP.
export function DaftarStokBahan({ daftar }: PropsDaftarStokBahan) {
  const jumlahMenipis = daftar.filter(
    (item) => Number(item.stokSaatIni) <= Number(item.stokMinimum),
  ).length;

  return (
    <Card>
      <CardHeader className="border-b">
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Stok bahan saat ini</CardTitle>
          {jumlahMenipis > 0 && (
            <Badge variant="destructive">{jumlahMenipis} di bawah minimum</Badge>
          )}
        </div>
        <CardDescription>
          Menampilkan {daftar.length} bahan aktif yang dipakai di dapur.
        </CardDescription>
      </CardHeader>

      <CardContent className="divide-y">
        {daftar.length === 0 ? (
          <p className="py-6 text-center text-muted-foreground">
            Belum ada data bahan baku aktif.
          </p>
        ) : (
          daftar.map((item) => {
            const diBawahMinimum =
              Number(item.stokSaatIni) <= Number(item.stokMinimum);

            return (
              <div
                key={item.idBahan}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={
                      diBawahMinimum
                        ? 'size-2.5 shrink-0 rounded-full bg-chart-2'
                        : 'size-2.5 shrink-0 rounded-full bg-transparent'
                    }
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{item.namaBahan}</p>
                    {diBawahMinimum && (
                      <p className="text-xs text-destructive">
                        Minimum {formatAngka(item.stokMinimum)} {item.satuan}
                      </p>
                    )}
                  </div>
                </div>
                <span className="shrink-0 font-semibold tabular-nums">
                  {formatAngka(item.stokSaatIni)} {item.satuan}
                </span>
              </div>
            );
          })
        )}
      </CardContent>

      <CardFooter className="flex-col items-start gap-1 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <span
            className="size-2.5 shrink-0 rounded-full bg-chart-2"
            aria-hidden="true"
          />
          <span>Titik oranye = stok di bawah atau sama dengan minimum</span>
        </div>
        <p>Penambahan stok dari pembelian hanya dicatat lewat panel admin.</p>
      </CardFooter>
    </Card>
  );
}
