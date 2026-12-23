import { eq } from 'drizzle-orm';
import { wajibPeranApi } from '@/lib/auth';
import { db } from '@/lib/db';
import { pembayaran, pesanan } from '@/lib/db/skema';
import { catatGalat } from '@/lib/log';
import { bacaBukti, POLA_KUNCI_BUKTI } from '@/modul/pembayaran-produksi/bukti';

// [AI] prompt: "Tambahkan kolom bukti di tabel pembayaran lewat skrip db/sql/09_bukti_transfer.sql yang aman dijalankan ulang, lalu buat bukti.ts untuk menyimpan, membaca, dan menghapus berkas bukti serta Route Handler /api/bukti/[kunci] yang hanya bisa dibuka admin dan pelanggan pemilik pesanan."
//   Revisi dosen · Willy
// GET /api/bukti/[kunci] — gambar bukti transfer. Berbeda dengan /api/foto, endpoint ini tidak publik:
// 401 belum masuk, 403 staf dapur, 404 tidak ada atau milik pelanggan lain.
export async function GET(_request: Request, { params }: RouteContext<'/api/bukti/[kunci]'>) {
  const peminta = await wajibPeranApi('admin', 'pelanggan');
  if (peminta instanceof Response) return peminta;

  const { kunci } = await params;
  if (!POLA_KUNCI_BUKTI.test(kunci)) {
    return Response.json({ galat: 'Nama berkas bukti tidak sah.' }, { status: 400 });
  }
  // Pelanggan lain dijawab sama persis dengan "tidak ada", agar keberadaan bukti orang lain tidak bocor.
  const tidakAda = () => Response.json({ galat: 'Bukti tidak ditemukan.' }, { status: 404 });

  try {
    // Setara SQL: SELECT ps.id_pelanggan FROM pembayaran b JOIN pesanan ps ON b.id_pesanan = ps.id_pesanan
    //             WHERE b.bukti = $1;
    const [baris] = await db
      .select({ idPelanggan: pesanan.idPelanggan })
      .from(pembayaran)
      .innerJoin(pesanan, eq(pembayaran.idPesanan, pesanan.idPesanan))
      .where(eq(pembayaran.bukti, kunci))
      .limit(1);
    if (!baris) return tidakAda();
    if (peminta.peran === 'pelanggan' && baris.idPelanggan !== peminta.idPengguna) return tidakAda();

    const berkas = await bacaBukti(kunci);
    if (!berkas) return tidakAda();

    return new Response(new Uint8Array(berkas.isi), {
      headers: {
        'Content-Type': berkas.mime,
        'X-Content-Type-Options': 'nosniff',
        // Data pribadi: tidak boleh disimpan cache browser bersama maupun perantara.
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (e) {
    catatGalat('api bukti', e);
    return Response.json({ galat: 'Terjadi kesalahan pada server.' }, { status: 500 });
  }
}
