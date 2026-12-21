// [AI] prompt: "Buat halaman /pesanan yang menampilkan pesanan milik pelanggan yang sedang masuk saja, dengan kode, tanggal, isi, total, status pesanan, status pembayaran, dan sisa waktu bayar untuk pesanan yang belum dibayar."
//   Tugas 9 · Jiyad
// Teks status untuk pelanggan. Tanpa 'server-only' agar bisa dipakai halaman pesanan mana pun (daftar dan detail).
export const LABEL_STATUS_PESANAN: Record<string, string> = {
  menunggu_pembayaran: 'Menunggu pembayaran',
  menunggu_verifikasi: 'Menunggu verifikasi',
  terkonfirmasi: 'Terkonfirmasi',
  diproduksi: 'Sedang diproduksi',
  siap: 'Siap diambil atau dikirim',
  selesai: 'Selesai',
  dibatalkan: 'Dibatalkan',
};

// [AI] prompt: "Buat halaman /pesanan yang menampilkan pesanan milik pelanggan yang sedang masuk saja, dengan kode, tanggal, isi, total, status pesanan, status pembayaran, dan sisa waktu bayar untuk pesanan yang belum dibayar."
//   Tugas 9 · Jiyad
export const LABEL_STATUS_PEMBAYARAN: Record<string, string> = {
  belum_bayar: 'Belum dibayar',
  dp: 'DP sudah dibayar',
  lunas: 'Lunas',
};

// [AI] prompt: "Buat halaman /pesanan yang menampilkan pesanan milik pelanggan yang sedang masuk saja, dengan kode, tanggal, isi, total, status pesanan, status pembayaran, dan sisa waktu bayar untuk pesanan yang belum dibayar."
//   Tugas 9 · Jiyad
// Pesanan yang belum dibayar dan sudah lewat batas bayar tidak lagi memakai slot kuota (AB-02),
// jadi ditampilkan sebagai "Kedaluwarsa", bukan "Menunggu pembayaran".
export function pesananKedaluwarsa(statusPesanan: string, batasBayar: Date, sekarang = new Date()): boolean {
  return statusPesanan === 'menunggu_pembayaran' && batasBayar.getTime() <= sekarang.getTime();
}

// [AI] prompt: "Buat halaman /pesanan yang menampilkan pesanan milik pelanggan yang sedang masuk saja, dengan kode, tanggal, isi, total, status pesanan, status pembayaran, dan sisa waktu bayar untuk pesanan yang belum dibayar."
//   Tugas 9 · Jiyad
// "23 jam 10 menit" untuk sisa waktu bayar; dibulatkan ke atas ke menit agar tidak tampil "0 menit" saat masih berlaku.
export function formatSisaWaktu(batasBayar: Date, sekarang = new Date()): string {
  const totalMenit = Math.max(1, Math.ceil((batasBayar.getTime() - sekarang.getTime()) / 60000));
  const jam = Math.floor(totalMenit / 60);
  const menit = totalMenit % 60;
  return jam > 0 ? `${jam} jam ${menit} menit` : `${menit} menit`;
}
