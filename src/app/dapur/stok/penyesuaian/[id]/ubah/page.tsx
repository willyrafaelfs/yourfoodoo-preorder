import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { formatAngka } from '@/lib/util/format-angka';
import { formatWaktu } from '@/lib/util/waktu-wib';
import { ubahPenyesuaian } from '@/modul/pembayaran-produksi/actions';
import { FormPenyesuaian } from '@/modul/pembayaran-produksi/komponen/form-penyesuaian';
import { ambilPenyesuaianById } from '@/modul/pembayaran-produksi/queries';
import {
  sudahBarisPembatalan,
  ubahKeIdRiwayat,
} from '@/modul/pembayaran-produksi/validasi';

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
export const metadata = { title: 'Ubah penyesuaian stok' };

// [AI] prompt: "Lanjutkan ke Langkah 4 (Alternatif 1: append-only untuk mutasi angka): perbarui validasi, queries, actions, komponen, dan buat halaman /dapur/stok/penyesuaian/[id]/ubah."
//   Tugas 7 · Adelio
// Halaman ubah/koreksi penyesuaian stok (W-21). Id tidak valid atau tidak ada menghasilkan 404.
export default async function HalamanUbahPenyesuaian({
  params,
}: PageProps<'/dapur/stok/penyesuaian/[id]/ubah'>) {
  const { id } = await params; // Next.js 16: params adalah Promise
  const idRiwayat = ubahKeIdRiwayat(id);
  if (idRiwayat === null) notFound();

  const riwayat = await ambilPenyesuaianById(idRiwayat);
  if (!riwayat) notFound();

  const adalahPembatalan = sudahBarisPembatalan(riwayat.keterangan);
  const angkaJumlah = Number(riwayat.jumlah);
  const arahAwal = angkaJumlah < 0 ? 'kurangi' : 'tambah';
  const jumlahAwal = Number(Math.abs(angkaJumlah).toFixed(3)).toString();

  return (
    <>
      <JudulHalaman
        judul="Ubah penyesuaian"
        deskripsi={`Dicatat oleh ${riwayat.namaPencatat} pada ${formatWaktu(riwayat.waktu)}.`}
      />

      {riwayat.sudahDibatalkan || adalahPembatalan ? (
        <div className="space-y-4">
          <Alert variant="destructive">
            <AlertDescription>
              {adalahPembatalan
                ? 'Baris pembatalan tidak dapat diubah. Silakan catat penyesuaian baru bila diperlukan.'
                : `Penyesuaian ini (${arahAwal === 'kurangi' ? '-' : '+'}${formatAngka(jumlahAwal)} ${riwayat.satuan}) sudah pernah dibatalkan sehingga tidak dapat diubah lagi.`}
            </AlertDescription>
          </Alert>
          <Button variant="outline" asChild>
            <Link href="/dapur/stok">Kembali ke stok bahan</Link>
          </Button>
        </div>
      ) : (
        <FormPenyesuaian
          aksi={ubahPenyesuaian.bind(null, idRiwayat)}
          data={{
            namaBahan: riwayat.namaBahan,
            satuan: riwayat.satuan,
            stokSaatIni: riwayat.stokSaatIni,
            arah: arahAwal,
            jumlah: jumlahAwal,
            keterangan: riwayat.keterangan ?? '',
          }}
          teksTombol="Simpan perubahan"
        />
      )}
    </>
  );
}
