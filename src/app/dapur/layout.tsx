import { MenuDapur } from '@/components/navigasi/menu-dapur';
import { TombolKeluar } from '@/components/navigasi/tombol-keluar';

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// Jadwal dan stok harus selalu terbaru, jadi halaman dapur dirender setiap permintaan.
export const dynamic = 'force-dynamic';

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// [AI] prompt: "Buat halaman /masuk dan Server Action masuk yang memeriksa email dan password dengan bcrypt, membuat sesi di tabel sesi dengan token acak di cookie HttpOnly berumur 8 jam, serta aksi keluar yang menghapus sesi dan cookie."
//   Tugas 8 · Willy
// Tombol Keluar ditambahkan; nama pengguna menyusul di Langkah 3.
// Mobile-first: staf dapur membuka di HP, jadi isi dibatasi satu kolom selebar max-w-md.
export default function LayoutDapur({ children }: LayoutProps<'/dapur'>) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-4">
      <header className="sticky top-0 z-10 space-y-3 bg-background pt-4 pb-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-lg font-bold text-primary">Dapur Yourfoodoo</p>
          <TombolKeluar />
        </div>
        <MenuDapur />
      </header>
      <main className="flex-1 py-4">{children}</main>
    </div>
  );
}
