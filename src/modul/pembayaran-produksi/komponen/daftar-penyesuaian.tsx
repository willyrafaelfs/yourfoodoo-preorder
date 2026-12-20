import Link from 'next/link';
import { PencilIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { formatAngka } from '@/lib/util/format-angka';
import { formatWaktu } from '@/lib/util/waktu-wib';
import type { ambilDaftarPenyesuaian } from '../queries';
import {
  ambilIdYangDibatalkan,
  sudahBarisKoreksi,
  sudahBarisPembatalan,
} from '../validasi';
import { TombolBatalkan } from './tombol-batalkan';

// [AI] prompt: "Lanjutkan ke LANGKAH 2 sesuai panduan AGENTS.md dan docs/POLA-CRUD.md: buat query pembaca stok bahan dan riwayat penyesuaian stok di src/modul/pembayaran-produksi/queries.ts serta halaman daftar W-21 di /dapur/stok."
//   Tugas 7 · Adelio
type PropsDaftarPenyesuaian = {
  daftar: Awaited<ReturnType<typeof ambilDaftarPenyesuaian>>;
};

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
// Menampilkan log penyesuaian stok beserta aksi Ubah dan Batalkan (mutasi pembalik).
export function DaftarPenyesuaian({ daftar }: PropsDaftarPenyesuaian) {
  const idSudahDibatalkan = new Set<number>();
  for (const item of daftar) {
    const idTarget = ambilIdYangDibatalkan(item.keterangan);
    if (idTarget !== null) {
      idSudahDibatalkan.add(idTarget);
    }
  }

  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>Riwayat penyesuaian</CardTitle>
        <CardDescription>
          Catatan koreksi stok, bahan rusak, atau hasil hitung ulang terbaru.
        </CardDescription>
      </CardHeader>

      <CardContent className="divide-y">
        {daftar.length === 0 ? (
          <p className="py-6 text-center text-muted-foreground">
            Belum ada riwayat penyesuaian stok.
          </p>
        ) : (
          daftar.map((item) => {
            const angkaJumlah = Number(item.jumlah);
            const sudahBertambah = angkaJumlah > 0;
            const teksJumlah = `${sudahBertambah ? '+' : '-'}${formatAngka(Math.abs(angkaJumlah))} ${item.satuan}`;
            const sudahBatal = idSudahDibatalkan.has(item.idRiwayat);
            const adalahPembatalan = sudahBarisPembatalan(item.keterangan);
            const adalahKoreksi = sudahBarisKoreksi(item.keterangan);

            return (
              <div
                key={item.idRiwayat}
                className="space-y-2 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="font-medium">{item.namaBahan}</p>
                    {sudahBatal && (
                      <Badge variant="outline">Dibatalkan</Badge>
                    )}
                    {adalahPembatalan && (
                      <Badge variant="secondary">Pembatalan</Badge>
                    )}
                    {adalahKoreksi && (
                      <Badge variant="secondary">Koreksi</Badge>
                    )}
                  </div>
                  <Badge
                    variant={sudahBertambah ? 'secondary' : 'destructive'}
                    className={
                      sudahBertambah
                        ? 'bg-sukses-latar text-sukses tabular-nums'
                        : 'tabular-nums'
                    }
                  >
                    {teksJumlah}
                  </Badge>
                </div>

                <p className="text-sm text-foreground">
                  {item.keterangan ?? '—'}
                </p>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                  <span className="tabular-nums">
                    Stok sesudah: {formatAngka(item.stokSesudah)} {item.satuan}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{formatWaktu(item.waktu)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.namaPencatat}</span>
                </div>

                {/* [AI] prompt: "Lanjut" (langkah 1: kunci penyesuaian lama, hanya penyesuaian terakhir tiap bahan yang bisa diubah atau dihapus) */}
                {item.bisaDiubah && !adalahPembatalan ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button variant="outline" size="sm" className="h-9" asChild>
                      <Link
                        href={`/dapur/stok/penyesuaian/${item.idRiwayat}/ubah`}
                      >
                        <PencilIcon aria-hidden="true" />
                        Ubah
                      </Link>
                    </Button>
                    <TombolBatalkan
                      idRiwayat={item.idRiwayat}
                      namaBahan={item.namaBahan}
                      ringkasanJumlah={teksJumlah}
                    />
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">terkunci</p>
                )}
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
