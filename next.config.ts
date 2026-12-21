// Dibuat oleh create-next-app (bukan AI).
import type { NextConfig } from "next";

// [AI] prompt: "Inisialisasi aplikasi Next.js 16 App Router dengan TypeScript, Tailwind CSS 4, ESLint, folder src, dan alias @/* di root repositori tanpa menghapus folder db/ dan docs/."
// cacheComponents dan partialPrefetching (bawaan create-next-app 16.5) sengaja dimatikan:
// layout admin/dapur memakai `export const dynamic = 'force-dynamic'` (Langkah 4),
// dan opsi itu tidak berlaku bila Cache Components aktif.
const nextConfig: NextConfig = {
  // [AI] prompt: "Iya, boleh ketiganya, PR #27 dan #28 sudah aku merge" (persetujuan usulan: batas kiriman form di next.config.ts menjadi 4 MB)
  //   Tugas 8 · Willy
  // Bawaan Next.js 1 MB, sehingga foto kue 1-2 MB gagal sebelum sampai ke Server Action.
  // Batas foto yang sebenarnya (2 MB) diperiksa di modul katalog-pesanan.
  experimental: {
    serverActions: {
      bodySizeLimit: "4mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
