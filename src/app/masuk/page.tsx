import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ambilBerandaPeran, ambilLanjutAman, ambilPenggunaMasuk } from '@/lib/auth';
import { FormMasuk } from '@/modul/akun-laporan/komponen/form-masuk';

// [AI] prompt: "Buat halaman /masuk dan Server Action masuk yang memeriksa email dan password dengan bcrypt, membuat sesi di tabel sesi dengan token acak di cookie HttpOnly berumur 8 jam, serta aksi keluar yang menghapus sesi dan cookie."
//   Tugas 8 · Willy
export const metadata = { title: 'Masuk' };

// [AI] prompt: "Buat halaman /masuk dan Server Action masuk yang memeriksa email dan password dengan bcrypt, membuat sesi di tabel sesi dengan token acak di cookie HttpOnly berumur 8 jam, serta aksi keluar yang menghapus sesi dan cookie."
//   Tugas 8 · Willy
// W-02: satu pintu masuk untuk semua peran.
// [AI] prompt: "Tambahkan login Google untuk pelanggan dengan alur Authorization Code dan PKCE memakai fetch ke endpoint Google, lalu buat atau hubungkan akun pelanggan berdasarkan google_id dan email, dan simpan sesinya di tabel sesi yang sudah ada."
//   Tugas 9 · Willy
// ?lanjut= (misalnya /checkout) diteruskan ke tombol Google, agar setelah login pelanggan kembali ke halaman itu.
// [AI] prompt: "Gabungkan halaman masuk menjadi satu form tanpa pembagian Pelanggan dan Admin, berisi tombol Masuk dengan Google dan isian email serta password, tanpa mengubah pemeriksaan password di server."
//   Revisi dosen · Willy
// Satu form untuk semua orang: peran ditentukan server dari akunnya, bukan dari bagian halaman yang dipakai.
export default async function HalamanMasuk({ searchParams }: PageProps<'/masuk'>) {
  // Yang sudah masuk tidak perlu mengisi form lagi.
  const penggunaMasuk = await ambilPenggunaMasuk();
  if (penggunaMasuk) redirect(ambilBerandaPeran(penggunaMasuk.peran));

  const { lanjut } = await searchParams;
  const tujuan = ambilLanjutAman(typeof lanjut === 'string' ? lanjut : null);

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-10">
      <div>
        <Link href="/" className="text-lg font-bold text-primary">
          Yourfoodoo
        </Link>
        <h1 className="mt-1 text-2xl font-bold">Masuk</h1>
      </div>

      {/* [AI] prompt: "Gabungkan halaman masuk menjadi satu form tanpa pembagian Pelanggan dan Admin, berisi tombol Masuk dengan Google dan isian email serta password, tanpa mengubah pemeriksaan password di server." */}
      {/*   Revisi dosen · Willy */}
      <div className="grid gap-3">
        {/* <a> biasa, bukan <Link>: tujuannya Route Handler yang mengarahkan ke situs Google, jadi perlu
            navigasi penuh browser, bukan perpindahan halaman di sisi klien. */}
        <Button asChild variant="outline" className="h-11 w-full">
          <a href={`/api/auth/google/mulai?lanjut=${encodeURIComponent(tujuan)}`}>Masuk dengan Google</a>
        </Button>
        <p className="text-sm text-muted-foreground">Belum punya akun? Masuk dengan Google, akun dibuat otomatis.</p>
      </div>

      <div className="flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-sm text-muted-foreground">atau</span>
        <Separator className="flex-1" />
      </div>

      <FormMasuk />
    </main>
  );
}
