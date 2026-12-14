// Dibuat oleh create-next-app (bukan AI).
import type { NextConfig } from "next";

// [AI] prompt: "Inisialisasi aplikasi Next.js 16 App Router dengan TypeScript, Tailwind CSS 4, ESLint, folder src, dan alias @/* di root repositori tanpa menghapus folder db/ dan docs/."
// cacheComponents dan partialPrefetching (bawaan create-next-app 16.5) sengaja dimatikan:
// layout admin/dapur memakai `export const dynamic = 'force-dynamic'` (Langkah 4),
// dan opsi itu tidak berlaku bila Cache Components aktif.
const nextConfig: NextConfig = {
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
