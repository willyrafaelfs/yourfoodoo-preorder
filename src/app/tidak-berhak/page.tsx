import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ambilBerandaPeran, ambilPenggunaMasuk } from '@/lib/auth';

// [AI] prompt: "Buat wajibPeran dan wajibPeranApi sesuai kontrak, proxy.ts yang menyaring /admin dan /dapur tanpa cookie sesi, halaman /tidak-berhak, tombol keluar dan nama pengguna di layout, lalu pasang wajibPeran di setiap halaman dan aksi modul Pengeluaran."
//   Tugas 8 · Willy
export const metadata = { title: 'Tidak berhak' };

// [AI] prompt: "Buat wajibPeran dan wajibPeranApi sesuai kontrak, proxy.ts yang menyaring /admin dan /dapur tanpa cookie sesi, halaman /tidak-berhak, tombol keluar dan nama pengguna di layout, lalu pasang wajibPeran di setiap halaman dan aksi modul Pengeluaran."
//   Tugas 8 · Willy
// Tujuan wajibPeran() bila pengguna sudah masuk tetapi perannya tidak sesuai, misalnya staf dapur membuka /admin.
export default async function HalamanTidakBerhak() {
  const penggunaMasuk = await ambilPenggunaMasuk();

  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">Anda tidak berhak membuka halaman ini</h1>
      <p className="text-muted-foreground">
        {penggunaMasuk
          ? `Akun ${penggunaMasuk.nama} tidak memiliki akses ke halaman tersebut. Bila seharusnya bisa, hubungi admin.`
          : 'Silakan masuk dengan akun yang memiliki akses.'}
      </p>
      <Button asChild>
        {penggunaMasuk ? (
          <Link href={ambilBerandaPeran(penggunaMasuk.peran)}>Ke beranda saya</Link>
        ) : (
          <Link href="/masuk">Masuk</Link>
        )}
      </Button>
    </main>
  );
}
