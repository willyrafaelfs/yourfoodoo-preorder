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

      <section aria-labelledby="judul-pelanggan" className="grid gap-3">
        <h2 id="judul-pelanggan" className="font-semibold">
          Pelanggan
        </h2>
        {/* <a> biasa, bukan <Link>: tujuannya Route Handler yang mengarahkan ke situs Google, jadi perlu
            navigasi penuh browser, bukan perpindahan halaman di sisi klien. */}
        <Button asChild variant="outline" className="h-11 w-full">
          <a href={`/api/auth/google/mulai?lanjut=${encodeURIComponent(tujuan)}`}>Masuk dengan Google</a>
        </Button>
        <p className="text-sm text-muted-foreground">Belum punya akun? Akun pelanggan dibuat otomatis saat pertama masuk.</p>
      </section>

      <Separator />

      <section aria-labelledby="judul-staf" className="grid gap-3">
        <h2 id="judul-staf" className="font-semibold">
          Admin dan staf dapur
        </h2>
        <FormMasuk />
        <p className="text-sm text-muted-foreground">Akun staf dibuat oleh admin.</p>
      </section>
    </main>
  );
}
