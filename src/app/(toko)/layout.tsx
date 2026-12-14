import Link from 'next/link';

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// Tautan header toko: W-01 Katalog, W-06 Pesanan saya, W-02 Masuk.
const MENU_TOKO = [
  { label: 'Katalog', href: '/' },
  { label: 'Pesanan saya', href: '/pesanan' },
  { label: 'Masuk', href: '/masuk' },
];

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// Folder (toko) adalah route group: namanya tidak muncul di URL, halaman katalog tetap di "/".
export default function LayoutToko({ children }: LayoutProps<'/'>) {
  return (
    <>
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="text-base font-bold text-primary sm:text-lg">
            Yourfoodoo
          </Link>
          <nav aria-label="Menu toko" className="flex gap-0.5 text-sm font-medium sm:gap-1">
            {MENU_TOKO.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-2 py-1.5 whitespace-nowrap hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
    </>
  );
}
