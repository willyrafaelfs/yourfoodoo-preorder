import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { TombolKeluar } from '@/components/navigasi/tombol-keluar';
import { ambilBerandaPeran, ambilPenggunaMasuk } from '@/lib/auth';

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// [AI] prompt: "Buat halaman /profil untuk melengkapi nama, nomor WhatsApp, alamat, dan patokan pelanggan dengan validasi server, fungsi wajibPelangganLengkap sesuai kontrak, serta perluas proxy dan layout toko untuk halaman pelanggan."
//   Tugas 9 · Willy
// Gaya tautan menu toko, dipakai bersama agar semua tautan terlihat sama.
const GAYA_TAUTAN =
  'rounded-lg px-2 py-1.5 whitespace-nowrap hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none';

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// [AI] prompt: "Buat halaman /profil untuk melengkapi nama, nomor WhatsApp, alamat, dan patokan pelanggan dengan validasi server, fungsi wajibPelangganLengkap sesuai kontrak, serta perluas proxy dan layout toko untuk halaman pelanggan."
//   Tugas 9 · Willy
// Folder (toko) adalah route group: namanya tidak muncul di URL, halaman katalog tetap di "/".
// Menu berbeda menurut status login. Nama di sini hanya tampilan; hak akses tetap dicek di setiap page dan
// Server Action (wajibPeran/wajibPelangganLengkap), karena layout tidak dijalankan ulang saat berpindah halaman.
export default async function LayoutToko({ children }: LayoutProps<'/'>) {
  const penggunaMasuk = await ambilPenggunaMasuk();
  const pelanggan = penggunaMasuk?.peran === 'pelanggan';

  return (
    <>
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
          <Link href="/" className="text-base font-bold text-primary sm:text-lg">
            Yourfoodoo
          </Link>
          <nav aria-label="Menu toko" className="flex flex-wrap items-center gap-0.5 text-sm font-medium sm:gap-1">
            <Link href="/" className={GAYA_TAUTAN}>
              Katalog
            </Link>
            {pelanggan && (
              <>
                <Link href="/pesanan" className={GAYA_TAUTAN}>
                  Pesanan saya
                </Link>
                <Link href="/profil" className={GAYA_TAUTAN}>
                  Profil
                </Link>
              </>
            )}
            {/* Admin atau staf yang membuka katalog diberi jalan pintas kembali ke area kerjanya. */}
            {penggunaMasuk && !pelanggan && (
              <Link href={ambilBerandaPeran(penggunaMasuk.peran)} className={GAYA_TAUTAN}>
                Beranda saya
              </Link>
            )}
            {penggunaMasuk ? (
              <div className="ml-1 flex items-center gap-2">
                {/* Di HP nama disembunyikan agar menu muat satu baris. */}
                <span className="hidden max-w-40 truncate text-xs text-muted-foreground sm:inline">
                  Halo, <span className="font-medium text-foreground">{penggunaMasuk.nama}</span>
                </span>
                <TombolKeluar />
              </div>
            ) : (
              <Button asChild size="sm" className="ml-1">
                <Link href="/masuk">Masuk</Link>
              </Button>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
    </>
  );
}
