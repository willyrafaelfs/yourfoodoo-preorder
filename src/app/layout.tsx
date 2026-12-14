// Dibuat oleh create-next-app (bukan AI); isinya ditulis ulang di Langkah 4 (bertanda [AI]).
import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// Nama variabel --font-sans dipakai oleh tema shadcn di globals.css.
const fontJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
});

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
// Halaman cukup menulis `export const metadata = { title: 'Supplier' }` → "Supplier · Yourfoodoo".
export const metadata: Metadata = {
  title: {
    template: "%s · Yourfoodoo",
    default: "Yourfoodoo",
  },
  description: "Pre-order Premium Soft Cookies Yourfoodoo.",
};

// [AI] prompt: "Siapkan shadcn/ui, tema warna dan font yang dipakai semua modul, komponen umum untuk halaman daftar dan form, serta layout area toko, admin, dan dapur dengan menu navigasi ke seluruh halaman W-01 sampai W-22."
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${fontJakarta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {children}
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
