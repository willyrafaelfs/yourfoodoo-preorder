// [AI] prompt: "Buat utilitas bersama untuk format rupiah, format angka, tanggal WIB, hasil Server Action, penerjemah galat PostgreSQL, dan pengguna sementara sebelum fitur login dibuat di Tugas 8."
// Menerima string karena kolom NUMERIC dibaca Drizzle sebagai string, misalnya "13000.00".
// Contoh: formatRupiah("13000.00") → "Rp13.000", formatRupiah(-2500) → "-Rp2.500".
export function formatRupiah(nilai: string | number): string {
  const angka = Number(nilai);
  if (Number.isNaN(angka)) return '-';

  // Gaya "currency" bawaan Intl memberi spasi setelah "Rp", jadi "Rp" ditulis sendiri.
  const teksAngka = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(
    Math.abs(angka),
  );
  return (angka < 0 ? '-Rp' : 'Rp') + teksAngka;
}
