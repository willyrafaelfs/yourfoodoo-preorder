'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CalendarClockIcon, PackageIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// W-20 Jadwal produksi dan W-21 Stok & penyesuaian.
const MENU_DAPUR = [
  { label: 'Jadwal produksi', href: '/dapur', ikon: CalendarClockIcon },
  { label: 'Stok', href: '/dapur/stok', ikon: PackageIcon },
];

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// Dua tab besar (tinggi 56px) agar mudah ditekan ibu jari saat satu tangan memegang adonan.
export function MenuDapur() {
  const pathname = usePathname();

  return (
    <nav aria-label="Menu dapur" className="grid grid-cols-2 gap-2">
      {MENU_DAPUR.map((item) => {
        const sudahAktif =
          item.href === '/dapur' ? pathname === '/dapur' : pathname.startsWith(item.href);
        const Ikon = item.ikon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={sudahAktif ? 'page' : undefined}
            className={cn(
              'flex h-14 items-center justify-center gap-2 rounded-xl text-base font-semibold transition-colors',
              'focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
              sudahAktif
                ? 'bg-primary text-primary-foreground'
                : 'bg-secondary text-secondary-foreground hover:bg-accent',
            )}
          >
            <Ikon className="size-5" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
