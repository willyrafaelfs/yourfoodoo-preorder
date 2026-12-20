import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { wajibPeran } from '@/lib/auth';
import { formatWaktu } from '@/lib/util/waktu-wib';
import { ubahPenyesuaian } from '@/modul/pembayaran-produksi/actions';
import { FormPenyesuaian } from '@/modul/pembayaran-produksi/komponen/form-penyesuaian';
import { ambilPenyesuaianById } from '@/modul/pembayaran-produksi/queries';
import {
  PESAN_PENYESUAIAN_TERKUNCI,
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
  // [AI] prompt: "Pasang wajibPeran di setiap halaman dan Server Action modul verifikasi dan stok dapur sesuai hak akses Tugas 5, isi dicatat_oleh dan diverifikasi_oleh dari pengguna yang masuk, jalankan lint dan build, lalu buat template tabel uji kosong di docs/uji/tugas8-adelio.md."
  //   Tugas 8 · Adelio
  await wajibPeran('staf_dapur');
  const { id } = await params; // Next.js 16: params adalah Promise
  const idRiwayat = ubahKeIdRiwayat(id);
  if (idRiwayat === null) notFound();

  const riwayat = await ambilPenyesuaianById(idRiwayat);
  if (!riwayat) notFound();

  const angkaJumlah = Number(riwayat.jumlah);
  const arahAwal = angkaJumlah < 0 ? 'kurangi' : 'tambah';
  // [AI] prompt: "Perbaiki form penyesuaian agar menerima desimal koma, mempertahankan pilihan setelah ditolak server, dan memperingatkan bila pengurangan melebihi stok."
  // "-0.500" dari basis data menjadi "0,5", sama dengan format yang diterima form.
  const jumlahAwal = String(Math.abs(angkaJumlah)).replace('.', ',');

  return (
    <>
      <JudulHalaman
        judul="Ubah penyesuaian"
        deskripsi={`Dicatat oleh ${riwayat.namaPencatat} pada ${formatWaktu(riwayat.waktu)}.`}
      />

      {/* [AI] prompt: "Batasi ubah dan hapus hanya untuk penyesuaian terakhir tiap bahan, baik di daftar riwayat maupun di server." */}
      {!riwayat.bisaDiubah ? (
        <div className="space-y-4">
          <Alert variant="destructive">
            <AlertDescription>{PESAN_PENYESUAIAN_TERKUNCI}</AlertDescription>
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
            jumlahTersimpan: riwayat.jumlah,
            keterangan: riwayat.keterangan ?? '',
          }}
          teksTombol="Simpan perubahan"
        />
      )}
    </>
  );
}
