import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { kue } from '@/lib/db/skema';
import { bacaBerkasFotoKue, POLA_KUNCI_FOTO } from '@/modul/katalog-pesanan/foto';

// [AI] prompt: "Tambahkan unggah foto pada form kue dengan whitelist ekstensi, pengecekan MIME dari isi berkas, batas 2 MB, dan nama acak, simpan path serta metadata di tabel kue, lalu buat Route Handler /api/foto/[kunci] untuk menampilkannya dengan aman."
//   Tugas 8 · Jiyad
// Endpoint publik untuk menampilkan foto kue yang tersimpan di luar folder public/.
// Validasi regex UUID + pengecekan tabel kue mencegah path traversal dan pembacaan berkas liar.
export async function GET(
  _request: Request,
  { params }: RouteContext<'/api/foto/[kunci]'>,
) {
  const { kunci } = await params;

  if (!POLA_KUNCI_FOTO.test(kunci)) {
    return Response.json({ galat: 'Kunci foto tidak valid.' }, { status: 400 });
  }

  const [baris] = await db
    .select({
      foto: kue.foto,
      fotoTipe: kue.fotoTipe,
    })
    .from(kue)
    .where(eq(kue.foto, kunci))
    .limit(1);

  if (!baris || !baris.fotoTipe) {
    return Response.json({ galat: 'Foto tidak ditemukan.' }, { status: 404 });
  }

  const buffer = await bacaBerkasFotoKue(kunci);
  if (!buffer) {
    return Response.json({ galat: 'Foto tidak ditemukan.' }, { status: 404 });
  }

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type': baris.fotoTipe,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
