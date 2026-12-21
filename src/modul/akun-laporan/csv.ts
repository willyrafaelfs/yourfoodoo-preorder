// [AI] prompt: "Tambahkan ekspor CSV untuk laporan penjualan dan laba bersih lewat Route Handler yang memakai wajibPeranApi admin dan filter yang sama dengan halaman, dengan pemisah titik koma dan BOM UTF-8 agar terbaca rapi di Excel, lalu jalankan lint dan build."
//   Tugas 9 · Willy
// Penulis berkas CSV untuk ekspor laporan (W-17, W-18). Formatnya dipilih agar langsung rapi di Excel
// berbahasa Indonesia saat berkasnya dibuka dengan klik dua kali:
//   - pemisah kolom titik koma (;), karena Excel Indonesia memakai koma sebagai tanda desimal;
//   - BOM UTF-8 di awal berkas, supaya Excel membaca huruf dan simbol (misalnya "−") sebagai UTF-8;
//   - angka tanpa pemisah ribuan, dan desimal memakai koma, agar Excel mengenalinya sebagai angka.
import { ZONA_WAKTU } from '@/lib/util/waktu-wib';

// [AI] prompt: "Tambahkan ekspor CSV untuk laporan penjualan dan laba bersih lewat Route Handler yang memakai wajibPeranApi admin dan filter yang sama dengan halaman, dengan pemisah titik koma dan BOM UTF-8 agar terbaca rapi di Excel, lalu jalankan lint dan build."
//   Tugas 9 · Willy
// Isi satu sel: teks, angka, atau kosong (null).
export type SelCsv = string | number | null;

// [AI] prompt: "Tambahkan ekspor CSV untuk laporan penjualan dan laba bersih lewat Route Handler yang memakai wajibPeranApi admin dan filter yang sama dengan halaman, dengan pemisah titik koma dan BOM UTF-8 agar terbaca rapi di Excel, lalu jalankan lint dan build."
//   Tugas 9 · Willy
// Teks yang diawali = + - @ (atau tab/carriage return) dianggap rumus oleh Excel. Teks seperti itu bisa berasal
// dari isian pengguna (deskripsi pengeluaran, nama pelanggan dari Google), jadi diberi awalan ' agar tampil
// sebagai teks biasa dan tidak dijalankan (CSV/formula injection).
const AWALAN_RUMUS = /^[=+\-@\t\r]/;

// [AI] prompt: "Tambahkan ekspor CSV untuk laporan penjualan dan laba bersih lewat Route Handler yang memakai wajibPeranApi admin dan filter yang sama dengan halaman, dengan pemisah titik koma dan BOM UTF-8 agar terbaca rapi di Excel, lalu jalankan lint dan build."
//   Tugas 9 · Willy
// Mengubah satu nilai menjadi teks sel CSV.
// Angka (tipe number) ditulis apa adanya, sehingga laba minus tetap angka -370700, bukan teks '-370700.
// Teks yang memuat ; " atau baris baru dibungkus tanda kutip, dan kutip di dalamnya digandakan (aturan RFC 4180).
// Contoh: tulisSel('Gas; listrik') → "Gas; listrik", tulisSel('=1+1') → '=1+1, tulisSel(1278000) → 1278000.
export function tulisSel(nilai: SelCsv): string {
  if (nilai === null) return '';
  if (typeof nilai === 'number') return String(nilai).replace('.', ',');

  let teks = nilai;
  if (AWALAN_RUMUS.test(teks)) teks = `'${teks}`;
  if (/[;"\r\n]/.test(teks)) teks = `"${teks.replaceAll('"', '""')}"`;
  return teks;
}

// [AI] prompt: "Tambahkan ekspor CSV untuk laporan penjualan dan laba bersih lewat Route Handler yang memakai wajibPeranApi admin dan filter yang sama dengan halaman, dengan pemisah titik koma dan BOM UTF-8 agar terbaca rapi di Excel, lalu jalankan lint dan build."
//   Tugas 9 · Willy
// Kolom NUMERIC dibaca Drizzle sebagai string ("1278000.00"). Diubah ke number hanya untuk DITULIS ke CSV;
// penjumlahannya sudah dikerjakan PostgreSQL, jadi tidak ada hitungan desimal di JavaScript.
export function angkaCsv(nilai: string | number): number {
  return Number(nilai);
}

// [AI] prompt: "Tambahkan ekspor CSV untuk laporan penjualan dan laba bersih lewat Route Handler yang memakai wajibPeranApi admin dan filter yang sama dengan halaman, dengan pemisah titik koma dan BOM UTF-8 agar terbaca rapi di Excel, lalu jalankan lint dan build."
//   Tugas 9 · Willy
// Waktu (TIMESTAMPTZ) dalam jam WIB, bentuk "2026-10-21 20:05", yang dikenali Excel sebagai tanggal dan jam.
// Locale sv-SE dipakai hanya karena bentuk keluarannya YYYY-MM-DD HH:mm.
const formatWaktuCsv = new Intl.DateTimeFormat('sv-SE', {
  timeZone: ZONA_WAKTU,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

// [AI] prompt: "Tambahkan ekspor CSV untuk laporan penjualan dan laba bersih lewat Route Handler yang memakai wajibPeranApi admin dan filter yang sama dengan halaman, dengan pemisah titik koma dan BOM UTF-8 agar terbaca rapi di Excel, lalu jalankan lint dan build."
//   Tugas 9 · Willy
export function waktuCsv(waktu: Date | null): string | null {
  return waktu ? formatWaktuCsv.format(waktu) : null;
}

// [AI] prompt: "Tambahkan ekspor CSV untuk laporan penjualan dan laba bersih lewat Route Handler yang memakai wajibPeranApi admin dan filter yang sama dengan halaman, dengan pemisah titik koma dan BOM UTF-8 agar terbaca rapi di Excel, lalu jalankan lint dan build."
//   Tugas 9 · Willy
// Menyusun berkas CSV dan membungkusnya sebagai Response unduhan.
// Baris dipisah CRLF (\r\n) sesuai RFC 4180. namaBerkas hanya disusun dari filter yang sudah divalidasi
// (tanggal atau bulan), jadi aman ditaruh di header Content-Disposition.
export function buatResponsCsv(namaBerkas: string, daftarBaris: SelCsv[][]): Response {
  const isi = daftarBaris.map((baris) => baris.map(tulisSel).join(';')).join('\r\n') + '\r\n';
  return new Response('\uFEFF' + isi, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${namaBerkas}"`,
      // Laporan selalu dihitung ulang dari basis data; jangan disimpan di cache browser atau proxy.
      'Cache-Control': 'no-store',
    },
  });
}
