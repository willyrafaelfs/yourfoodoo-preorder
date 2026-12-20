import { NextResponse, type NextRequest } from 'next/server';

// [AI] prompt: "Buat wajibPeran dan wajibPeranApi sesuai kontrak, proxy.ts yang menyaring /admin dan /dapur tanpa cookie sesi, halaman /tidak-berhak, tombol keluar dan nama pengguna di layout, lalu pasang wajibPeran di setiap halaman dan aksi modul Pengeluaran."
//   Tugas 8 · Willy
// Sama dengan NAMA_COOKIE_SESI di src/lib/auth.ts. Ditulis ulang karena proxy berjalan terpisah dari halaman,
// dan mengimpor auth.ts akan ikut membawa koneksi basis data ke sini.
const NAMA_COOKIE_SESI = 'yf_sesi';

// [AI] prompt: "Buat wajibPeran dan wajibPeranApi sesuai kontrak, proxy.ts yang menyaring /admin dan /dapur tanpa cookie sesi, halaman /tidak-berhak, tombol keluar dan nama pengguna di layout, lalu pasang wajibPeran di setiap halaman dan aksi modul Pengeluaran."
//   Tugas 8 · Willy
// Penyaring cepat saat membuka halaman: tanpa cookie sesi, langsung ke /masuk sebelum halaman dirender.
// Ini BUKAN pengaman utama: proxy hanya tahu cookie ADA, bukan apakah sesinya sah atau perannya cocok
// (cookie palsu pun lolos dari sini). Pengecekan sebenarnya ada di wajibPeran().
//
// Pengecekan di layout juga tidak cukup: layout tidak dijalankan ulang saat berpindah antarhalaman, dan
// Server Action bisa dipanggil langsung tanpa membuka halamannya. Karena itu SETIAP page.tsx dan SETIAP
// Server Action di /admin dan /dapur wajib memanggil wajibPeran() di baris paling atas.
export function proxy(request: NextRequest) {
  // Server Action dikirim sebagai POST dan menunggu jawaban khusus Next.js. Bila diarahkan dari sini, halamannya
  // rusak (misalnya form dikirim setelah cookie habis 8 jam). Jadi POST diteruskan, dan wajibPeran() di dalam
  // aksi yang mengarahkan ke /masuk.
  if (request.method !== 'POST' && !request.cookies.has(NAMA_COOKIE_SESI)) {
    return NextResponse.redirect(new URL('/masuk', request.url));
  }
  return NextResponse.next();
}

// [AI] prompt: "Buat wajibPeran dan wajibPeranApi sesuai kontrak, proxy.ts yang menyaring /admin dan /dapur tanpa cookie sesi, halaman /tidak-berhak, tombol keluar dan nama pengguna di layout, lalu pasang wajibPeran di setiap halaman dan aksi modul Pengeluaran."
//   Tugas 8 · Willy
// Hanya area admin dan dapur; katalog, /masuk, dan file statis tidak lewat proxy. ":path*" mencakup juga "/admin" sendiri.
export const config = {
  matcher: ['/admin/:path*', '/dapur/:path*'],
};
