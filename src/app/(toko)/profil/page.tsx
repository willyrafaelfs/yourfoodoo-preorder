import { notFound } from 'next/navigation';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { JudulHalaman } from '@/components/umum/judul-halaman';
import { PesanHalaman } from '@/components/umum/pesan-halaman';
import { ambilLanjutAman, cekProfilLengkap, wajibPeran } from '@/lib/auth';
import { FormProfil } from '@/modul/akun-laporan/komponen/form-profil';
import { ambilProfilPelanggan } from '@/modul/akun-laporan/queries';

// [AI] prompt: "Buat halaman /profil untuk melengkapi nama, nomor WhatsApp, alamat, dan patokan pelanggan dengan validasi server, fungsi wajibPelangganLengkap sesuai kontrak, serta perluas proxy dan layout toko untuk halaman pelanggan."
//   Tugas 9 · Willy
export const metadata = { title: 'Profil saya' };

// [AI] prompt: "Buat halaman /profil untuk melengkapi nama, nomor WhatsApp, alamat, dan patokan pelanggan dengan validasi server, fungsi wajibPelangganLengkap sesuai kontrak, serta perluas proxy dan layout toko untuk halaman pelanggan."
//   Tugas 9 · Willy
// W-03: pelanggan baru (login Google pertama kali) diarahkan ke sini sebelum bisa memesan.
// Memakai wajibPeran, bukan wajibPelangganLengkap: halaman inilah tempat melengkapi profil.
export default async function HalamanProfil({ searchParams }: PageProps<'/profil'>) {
  const penggunaMasuk = await wajibPeran('pelanggan');

  const { lanjut, pesan } = await searchParams;
  // '' berarti dibuka dari menu (tidak ada tujuan lanjutan).
  const tujuan = typeof lanjut === 'string' && lanjut !== '' ? ambilLanjutAman(lanjut) : '';

  const profil = await ambilProfilPelanggan(penggunaMasuk.idPengguna);
  if (!profil) notFound();
  const sudahLengkap = cekProfilLengkap(profil.noHp, profil.alamat);

  return (
    <>
      <JudulHalaman judul="Profil saya" deskripsi="Data ini dipakai untuk konfirmasi dan pengantaran pesanan." />
      <PesanHalaman pesan={pesan} />
      {!sudahLengkap && (
        <Alert className="mb-4">
          <AlertDescription>
            Lengkapi nomor WhatsApp dan alamat terlebih dahulu sebelum memesan.
          </AlertDescription>
        </Alert>
      )}
      <FormProfil data={profil} lanjut={tujuan} />
    </>
  );
}
