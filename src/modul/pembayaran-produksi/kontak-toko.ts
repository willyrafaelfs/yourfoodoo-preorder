import 'server-only';

// [AI] prompt: "Buat halaman /pesanan/[kode] untuk pelanggan pemiliknya yang menampilkan rincian, status, tagihan, dan rekening toko, beserta tombol Kirim bukti via WA yang mencatat pembayaran menunggu verifikasi lalu membuka wa.me berisi kode pesanan dan nominal, serta tombol batalkan untuk pesanan yang belum dibayar."
//   Tugas 9 · Adelio
// Nomor WhatsApp dan rekening toko dibaca dari .env.local (bukan ditulis di kode), jadi bisa diganti tanpa mengubah program.
// Null bila belum diisi, supaya halaman memberi tahu pelanggan dan tidak membuat tautan wa.me yang rusak.
export function ambilKontakToko(): { nomorWa: string | null; rekening: string | null } {
  // wa.me hanya menerima angka (format internasional, tanpa + dan spasi), jadi karakter lain dibuang.
  const nomorWa = (process.env.NOMOR_WA_TOKO ?? '').replace(/\D/g, '');
  const rekening = (process.env.REKENING_TOKO ?? '').trim();
  return { nomorWa: nomorWa || null, rekening: rekening || null };
}

// [AI] prompt: "Jadikan bagian pembayaran di halaman detail pesanan pelanggan sebuah kartu di posisi paling atas yang menampilkan kode pesanan, nominal, rekening toko, dan batas bayar dengan tombol salin, lalu ganti tombol kirim bukti via WhatsApp dengan form unggah bukti yang mencatat laporan pembayaran."
//   Revisi dosen · Willy
// REKENING_TOKO berisi satu kalimat ("Bank ... · No. ... · a.n. ..."). Untuk tombol salin hanya nomornya yang
// diambil, supaya bisa langsung ditempel di aplikasi bank. Tanpa deretan angka, seluruh kalimat disalin.
export function ambilNomorRekening(rekening: string): string {
  const nomor = rekening.match(/\d[\d -]{5,}\d/)?.[0];
  return nomor ? nomor.replace(/\D/g, '') : rekening;
}
