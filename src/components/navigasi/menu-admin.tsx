'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BadgeCheckIcon,
  CalendarDaysIcon,
  ChartColumnIcon,
  ClipboardListIcon,
  CookieIcon,
  LayoutDashboardIcon,
  PackageIcon,
  ReceiptIcon,
  ShoppingBasketIcon,
  TrendingUpIcon,
  TruckIcon,
  UsersIcon,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
type ItemMenu = { label: string; href: string; ikon: LucideIcon };

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// Menu admin dikelompokkan per modul (rute sesuai daftar halaman W-07 s.d. W-19 di Tugas 5).
// Tautan boleh 404 sampai pemilik modul membangun halamannya.
const GRUP_MENU_ADMIN: { judul: string; item: ItemMenu[] }[] = [
  {
    judul: 'Ringkasan',
    item: [{ label: 'Dashboard', href: '/admin', ikon: LayoutDashboardIcon }],
  },
  {
    judul: 'Pesanan & Pembayaran',
    item: [
      { label: 'Pesanan', href: '/admin/pesanan', ikon: ClipboardListIcon },
      { label: 'Verifikasi pembayaran', href: '/admin/verifikasi', ikon: BadgeCheckIcon },
    ],
  },
  {
    judul: 'Katalog',
    item: [
      { label: 'Kue & resep', href: '/admin/kue', ikon: CookieIcon },
      { label: 'Kuota harian', href: '/admin/kuota', ikon: CalendarDaysIcon },
    ],
  },
  {
    judul: 'Inventori',
    item: [
      { label: 'Bahan baku', href: '/admin/bahan', ikon: PackageIcon },
      { label: 'Supplier', href: '/admin/supplier', ikon: TruckIcon },
      { label: 'Pembelian bahan', href: '/admin/pembelian', ikon: ShoppingBasketIcon },
    ],
  },
  {
    judul: 'Keuangan & Akun',
    item: [
      { label: 'Pengeluaran', href: '/admin/pengeluaran', ikon: ReceiptIcon },
      { label: 'Laporan penjualan', href: '/admin/laporan/penjualan', ikon: ChartColumnIcon },
      { label: 'Laba bersih', href: '/admin/laporan/laba-bersih', ikon: TrendingUpIcon },
      { label: 'Akun staf', href: '/admin/staf', ikon: UsersIcon },
    ],
  },
];

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// "/admin" hanya aktif bila tepat sama; menu lain juga aktif di sub-halamannya
// (misalnya /admin/supplier/baru tetap menyorot "Supplier").
function cekMenuAktif(pathname: string, href: string): boolean {
  if (href === '/admin') return pathname === '/admin';
  return pathname === href || pathname.startsWith(href + '/');
}

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// Layar kecil: satu baris menu yang bisa digeser ke samping (judul grup disembunyikan).
// Layar md ke atas: daftar menurun di sidebar, lengkap dengan judul grup.
export function MenuAdmin() {
  const pathname = usePathname();

  return (
    <nav aria-label="Menu admin" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:gap-5 md:overflow-visible md:pb-6">
      {GRUP_MENU_ADMIN.map((grup) => (
        <div key={grup.judul} className="flex shrink-0 gap-1 md:flex-col">
          <p className="hidden px-3 pb-1 text-xs font-semibold text-muted-foreground md:block">{grup.judul}</p>
          {grup.item.map((item) => {
            const sudahAktif = cekMenuAktif(pathname, item.href);
            const Ikon = item.ikon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={sudahAktif ? 'page' : undefined}
                className={cn(
                  'flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors',
                  'focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
                  sudahAktif
                    ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                    : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                )}
              >
                <Ikon className="size-4 shrink-0" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
