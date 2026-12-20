import type { ReactNode } from 'react';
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
import { TombolHapus } from '@/components/umum/tombol-hapus';
import { formatAngka } from '@/lib/util/format-angka';
import { formatWaktu } from '@/lib/util/waktu-wib';
import { hapusPenyesuaian } from '../actions';
import { BATAS_RIWAYAT_TAMPIL, type ambilDaftarPenyesuaian } from '../queries';

// [AI] prompt: "Lanjutkan ke LANGKAH 2 sesuai panduan AGENTS.md dan docs/POLA-CRUD.md: buat query pembaca stok bahan dan riwayat penyesuaian stok di src/modul/pembayaran-produksi/queries.ts serta halaman daftar W-21 di /dapur/stok."
//   Tugas 7 · Adelio
type PropsDaftarPenyesuaian = {
  daftar: Awaited<ReturnType<typeof ambilDaftarPenyesuaian>>;
  // [AI] prompt: "Tambahkan filter bahan lewat ?bahan=<id> dan batasi riwayat penyesuaian menjadi 30 baris terbaru di halaman /dapur/stok."
  filter: ReactNode; // form filter, dirakit di halaman
  // [AI] prompt: "Pasang wajibPeran di setiap halaman dan Server Action modul verifikasi dan stok dapur sesuai hak akses Tugas 5, isi dicatat_oleh dan diverifikasi_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-adelio.md."
  //   Tugas 8 · Adelio
  bisaMengubah: boolean; // false untuk admin; pengaman sebenarnya tetap wajibPeran() di Server Action
};

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
// Menampilkan log penyesuaian stok beserta aksi Ubah dan Hapus pada baris yang masih bisa diubah.
export function DaftarPenyesuaian({ daftar, filter, bisaMengubah }: PropsDaftarPenyesuaian) {
  return (
    // scroll-mt: judul tidak tertutup menu dapur yang menempel di atas saat membuka #riwayat.
    <Card id="riwayat" className="scroll-mt-36">
      <CardHeader className="border-b">
        <CardTitle>Riwayat penyesuaian</CardTitle>
        <CardDescription>
          Catatan koreksi stok, bahan rusak, atau hasil hitung ulang. Menampilkan
          paling banyak {BATAS_RIWAYAT_TAMPIL} catatan terbaru.
        </CardDescription>
        {filter}
      </CardHeader>

      <CardContent className="divide-y">
        {daftar.length === 0 ? (
          <p className="py-6 text-center text-muted-foreground">
            Belum ada riwayat penyesuaian untuk ditampilkan.
          </p>
        ) : (
          daftar.map((item) => {
            const angkaJumlah = Number(item.jumlah);
            const sudahBertambah = angkaJumlah > 0;
            const teksJumlah = `${sudahBertambah ? '+' : '-'}${formatAngka(Math.abs(angkaJumlah))} ${item.satuan}`;

            return (
              <div
                key={item.idRiwayat}
                className="space-y-2 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium">{item.namaBahan}</p>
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

                {/* [AI] prompt: "Batasi ubah dan hapus hanya untuk penyesuaian terakhir tiap bahan, baik di daftar riwayat maupun di server." */}
                {!bisaMengubah ? null : item.bisaDiubah ? (
                  // Tinggi tombol Hapus disamakan dengan Ubah agar mudah ditekan di HP.
                  <div className="flex flex-wrap gap-2 pt-1 [&>button]:h-9">
                    <Button variant="outline" size="sm" className="h-9" asChild>
                      <Link
                        href={`/dapur/stok/penyesuaian/${item.idRiwayat}/ubah`}
                      >
                        <PencilIcon aria-hidden="true" />
                        Ubah
                      </Link>
                    </Button>
                    {/* [AI] prompt: "Ganti fitur batalkan menjadi hapusPenyesuaian yang menghapus penyesuaian terakhir dan mengembalikan stok dalam satu transaksi." */}
                    <TombolHapus
                      aksiHapus={hapusPenyesuaian.bind(null, item.idRiwayat)}
                      namaData={`penyesuaian ${item.namaBahan} (${teksJumlah})`}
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
