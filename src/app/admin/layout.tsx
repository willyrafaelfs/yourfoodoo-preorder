import Link from 'next/link';
import { MenuAdmin } from '@/components/navigasi/menu-admin';
import { TombolKeluar } from '@/components/navigasi/tombol-keluar';
import { ambilPenggunaSementara } from '@/lib/auth';

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// Semua halaman admin membaca data terbaru dari basis data pada setiap permintaan (tidak di-cache saat build).
export const dynamic = 'force-dynamic';

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// [AI] prompt: "Buat halaman /masuk dan Server Action masuk yang memeriksa email dan password dengan bcrypt, membuat sesi di tabel sesi dengan token acak di cookie HttpOnly berumur 8 jam, serta aksi keluar yang menghapus sesi dan cookie."
//   Tugas 8 · Willy
// Tombol Keluar ditambahkan; nama pengguna menyusul di Langkah 3.
// Desktop: sidebar krem di kiri, area kerja di kanan. HP: menu jadi satu baris geser di atas.
export default async function LayoutAdmin({ children }: LayoutProps<'/admin'>) {
  // SEMENTARA sampai login dibuat di Tugas 8.
  const admin = await ambilPenggunaSementara('admin');

  return (
    <div className="flex-1 md:grid md:grid-cols-[15rem_1fr]">
      <aside className="border-b border-sidebar-border bg-sidebar md:sticky md:top-0 md:h-screen md:overflow-y-auto md:border-r md:border-b-0">
        <div className="flex items-center justify-between gap-3 px-6 pt-4 pb-3 md:block md:pt-6 md:pb-6">
          <Link href="/admin" className="text-lg font-bold text-primary">
            Yourfoodoo
          </Link>
          <p className="text-xs text-muted-foreground md:mt-1">
            Masuk sebagai: <span className="font-medium text-foreground">{admin.nama}</span> (sementara)
          </p>
          <div className="md:mt-3">
            <TombolKeluar />
          </div>
        </div>
        <MenuAdmin />
      </aside>
      <main className="mx-auto w-full max-w-5xl px-4 py-6 md:px-8 md:py-8">{children}</main>
    </div>
  );
}
