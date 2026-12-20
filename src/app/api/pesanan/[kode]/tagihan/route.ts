import { wajibPeranApi } from '@/lib/auth';
import { ambilTagihanPesanan, type DataTagihan } from '@/modul/pembayaran-produksi/queries';
import { skemaKodePesanan } from '@/modul/pembayaran-produksi/validasi';

// [AI] prompt: "Buat Route Handler GET /api/pesanan/[kode]/tagihan yang memakai wajibPeranApi dan ambilTagihanPesanan serta mengembalikan JSON dengan status 200, 400, 401, 403, 404, 422, atau 500, lalu sambungkan tombol Cek tagihan di form catat pembayaran agar mengisi data tanpa memuat ulang halaman."
//   Tugas 8 · Adelio
// Endpoint JSON untuk tombol "Cek tagihan". Aturan tagihannya sama dengan Server Action tambahPembayaran,
// karena keduanya memanggil ambilTagihanPesanan.
export async function GET(_request: Request, { params }: RouteContext<'/api/pesanan/[kode]/tagihan'>) {
  // wajibPeranApi menjawab 401 atau 403 dalam JSON. wajibPeran tidak cocok di sini karena mengarahkan ke halaman.
  const pengguna = await wajibPeranApi('admin');
  if (pengguna instanceof Response) return pengguna;

  const { kode } = await params; // Next.js 16: params adalah Promise
  const hasil = skemaKodePesanan.safeParse(kode);
  if (!hasil.success) {
    return Response.json({ galat: hasil.error.issues[0].message }, { status: 400 });
  }

  try {
    const pesanan = await ambilTagihanPesanan(hasil.data);
    if (!pesanan) {
      return Response.json({ galat: `Pesanan ${hasil.data} tidak ditemukan.` }, { status: 404 });
    }
    // 422: pesanannya ada dan kodenya benar, tetapi keadaannya tidak memungkinkan penagihan.
    if (!pesanan.tagihan) {
      return Response.json({ galat: pesanan.alasan }, { status: 422 });
    }

    // Kolom ditulis satu per satu agar data lain (misalnya id_pesanan) tidak ikut terkirim ke browser.
    const isi: DataTagihan = {
      kodePesanan: pesanan.kodePesanan,
      namaPelanggan: pesanan.namaPelanggan,
      tanggal: pesanan.tanggal,
      metodeTerima: pesanan.metodeTerima,
      skemaBayar: pesanan.skemaBayar,
      statusPesanan: pesanan.statusPesanan,
      statusPembayaran: pesanan.statusPembayaran,
      subtotal: pesanan.subtotal,
      ongkir: pesanan.ongkir,
      total: pesanan.total,
      sudahDibayar: pesanan.sudahDibayar,
      tagihan: pesanan.tagihan,
    };
    return Response.json(isi);
  } catch (e) {
    // Detail galat hanya untuk log server; pengguna tidak perlu tahu isi basis data.
    console.error(e);
    return Response.json({ galat: 'Terjadi kesalahan pada server.' }, { status: 500 });
  }
}
